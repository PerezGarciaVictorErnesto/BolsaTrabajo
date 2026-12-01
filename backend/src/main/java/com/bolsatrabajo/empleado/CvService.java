package com.bolsatrabajo.empleado;

import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lectura y escritura de un CV completo con todas sus secciones (RF-043 a RF-047). */
@Service
public class CvService {
    private final Db db;

    public CvService(Db db) {
        this.db = db;
    }

    /** Confirma que el CV pertenece al empleado; si no, responde como si no existiera. */
    public void verificarDueno(int idCv, int idEmpleado) {
        Integer n = db.scalar("SELECT COUNT(*) FROM dbo.cv WHERE id_cv = :c AND id_empleado = :e", Integer.class,
                "c", idCv, "e", idEmpleado);
        if (n == null || n == 0) throw ApiException.notFound("No encontramos ese CV.");
    }

    public Map<String, Object> cargar(int idCv) {
        Map<String, Object> cv = db.one(
                "SELECT c.id_cv, c.id_empleado, c.nombre_cv, c.es_principal, c.puesto_buscado, c.sueldo_buscado, "
                        + "c.id_area_buscada, a.nombre AS area_buscada, c.imagen_url, c.actualizado_en "
                        + "FROM dbo.cv c LEFT JOIN dbo.cat_area a ON a.id_area = c.id_area_buscada WHERE c.id_cv = :c", "c", idCv);
        if (cv == null) throw ApiException.notFound("No encontramos ese CV.");
        Map<String, Object> r = new LinkedHashMap<>(cv);
        r.put("formaciones", db.list(
                "SELECT f.id_formacion, f.id_nivel_estudios, n.nombre AS nivel, f.carrera, f.lugar_estudio, f.fecha_inicio, f.fecha_fin "
                        + "FROM dbo.formacion_academica f JOIN dbo.cat_nivel_estudios n ON n.id_nivel_estudios = f.id_nivel_estudios "
                        + "WHERE f.id_cv = :c ORDER BY ISNULL(f.fecha_fin, '9999-12-31') DESC", "c", idCv));
        r.put("experiencias", db.list(
                "SELECT id_experiencia, puesto, empresa, fecha_inicio, fecha_fin, logros, actividades "
                        + "FROM dbo.experiencia_laboral WHERE id_cv = :c ORDER BY ISNULL(fecha_fin, '9999-12-31') DESC, fecha_inicio DESC", "c", idCv));
        r.put("certificados", db.list(
                "SELECT id_certificado, tipo, nombre, institucion, fecha_obtencion FROM dbo.certificado WHERE id_cv = :c "
                        + "ORDER BY fecha_obtencion DESC", "c", idCv));
        r.put("idiomas", db.list(
                "SELECT i.id_idioma, i.nombre, ci.id_nivel_idioma, n.nombre AS nivel FROM dbo.cv_idioma ci "
                        + "JOIN dbo.cat_idioma i ON i.id_idioma = ci.id_idioma "
                        + "JOIN dbo.cat_nivel_idioma n ON n.id_nivel_idioma = ci.id_nivel_idioma WHERE ci.id_cv = :c ORDER BY i.nombre", "c", idCv));
        r.put("habilidades", db.list(
                "SELECT h.id_habilidad, h.nombre, h.id_tipo_habilidad, ch.nivel FROM dbo.cv_habilidad ch "
                        + "JOIN dbo.habilidad h ON h.id_habilidad = ch.id_habilidad WHERE ch.id_cv = :c "
                        + "ORDER BY h.id_tipo_habilidad DESC, h.nombre", "c", idCv));
        r.put("adjuntos", db.list(
                "SELECT id_adjunto, nombre_archivo, tipo_mime, tamano_bytes, creado_en FROM dbo.adjunto WHERE id_cv = :c ORDER BY id_adjunto", "c", idCv));
        return r;
    }

    @Transactional
    public int crear(int idEmpleado, Dtos.CvReq r) {
        int id = db.insertId(
                "INSERT dbo.cv (id_empleado, nombre_cv, puesto_buscado, sueldo_buscado, id_area_buscada, es_principal) "
                        + "VALUES (:e, :n, :p, :s, :a, CASE WHEN EXISTS (SELECT 1 FROM dbo.cv WHERE id_empleado = :e) THEN 0 ELSE 1 END)",
                "e", idEmpleado, "n", r.nombreCv().trim(), "p", Db.nStr(r.puestoBuscado()),
                "s", Db.nDec(r.sueldoBuscado()), "a", Db.nInt(r.idAreaBuscada()));
        secciones(id, r);
        return id;
    }

    @Transactional
    public void actualizar(int idCv, Dtos.CvReq r) {
        db.update("UPDATE dbo.cv SET nombre_cv = :n, puesto_buscado = :p, sueldo_buscado = :s, id_area_buscada = :a, "
                        + "actualizado_en = dbo.fn_ahora_cdmx() WHERE id_cv = :c",
                "n", r.nombreCv().trim(), "p", Db.nStr(r.puestoBuscado()), "s", Db.nDec(r.sueldoBuscado()),
                "a", Db.nInt(r.idAreaBuscada()), "c", idCv);
        for (String t : List.of("formacion_academica", "experiencia_laboral", "certificado", "cv_idioma", "cv_habilidad")) {
            db.update("DELETE FROM dbo." + t + " WHERE id_cv = :c", "c", idCv);
        }
        secciones(idCv, r);
    }

    private void secciones(int idCv, Dtos.CvReq r) {
        if (r.formaciones() != null) for (Dtos.FormacionReq f : r.formaciones()) {
            db.update("INSERT dbo.formacion_academica (id_cv, id_nivel_estudios, carrera, lugar_estudio, fecha_inicio, fecha_fin) "
                            + "VALUES (:c, :n, :ca, :l, :fi, :ff)",
                    "c", idCv, "n", f.idNivelEstudios(), "ca", Db.nStr(f.carrera()), "l", f.lugarEstudio().trim(),
                    "fi", Db.nDate(f.fechaInicio()), "ff", Db.nDate(f.fechaFin()));
        }
        if (r.experiencias() != null) for (Dtos.ExperienciaReq x : r.experiencias()) {
            db.update("INSERT dbo.experiencia_laboral (id_cv, puesto, empresa, fecha_inicio, fecha_fin, logros, actividades) "
                            + "VALUES (:c, :p, :e, :fi, :ff, :lo, :ac)",
                    "c", idCv, "p", x.puesto().trim(), "e", x.empresa().trim(), "fi", Db.nDate(x.fechaInicio()),
                    "ff", Db.nDate(x.fechaFin()), "lo", Db.nStr(x.logros()), "ac", Db.nStr(x.actividades()));
        }
        if (r.certificados() != null) for (Dtos.CertificadoReq x : r.certificados()) {
            if (!x.tipo().equals("Certificado") && !x.tipo().equals("Diplomado")) {
                throw ApiException.badRequest("El tipo debe ser Certificado o Diplomado.");
            }
            db.update("INSERT dbo.certificado (id_cv, tipo, nombre, institucion, fecha_obtencion) VALUES (:c, :t, :n, :i, :f)",
                    "c", idCv, "t", x.tipo(), "n", x.nombre().trim(), "i", Db.nStr(x.institucion()), "f", Db.nDate(x.fechaObtencion()));
        }
        if (r.idiomas() != null) for (Dtos.IdiomaReq x : r.idiomas()) {
            db.update("INSERT dbo.cv_idioma (id_cv, id_idioma, id_nivel_idioma) VALUES (:c, :i, :n)",
                    "c", idCv, "i", x.idIdioma(), "n", x.idNivelIdioma());
        }
        if (r.habilidades() != null) for (Dtos.HabilidadReq x : r.habilidades()) {
            db.update("INSERT dbo.cv_habilidad (id_cv, id_habilidad, nivel) VALUES (:c, :h, :n)",
                    "c", idCv, "h", x.idHabilidad(), "n", Db.nStr(x.nivel()));
        }
    }
}
