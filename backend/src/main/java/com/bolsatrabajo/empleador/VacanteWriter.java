package com.bolsatrabajo.empleador;

import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import java.sql.Time;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Guarda una vacante con sus habilidades, idiomas, fases y cuestionario (RF-010 a RF-015). */
@Component
public class VacanteWriter {
    private static final int MAX_PREGUNTAS = 8;
    private final Db db;

    public VacanteWriter(Db db) {
        this.db = db;
    }

    public int insertar(int idEmpleador, Dtos.VacanteReq r) {
        validar(r);
        int id = db.insertId("INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min, "
                        + "salario_min, salario_max, moneda, beneficios, comisiones, id_tiempo_contratacion, hora_entrada, hora_salida, "
                        + "dias_laborales, id_modalidad, ubicacion, codigo_postal, descripcion_puesto, actividades, requisitos, "
                        + "contacto_correo, contacto_telefono, duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite) "
                        + "VALUES (:emp, :pu, :ar, :ex, :ne, :smin, :smax, :mon, :be, :co, :tc, :he, :hs, :dl, :mo, :ub, :cp, :de, :ac, :re, "
                        + ":cc, :ct, :dp, :on, :os, :fl)",
                datos(idEmpleador, r));
        hijos(id, r, true);
        return id;
    }

    public void actualizar(int idVacante, Dtos.VacanteReq r) {
        validar(r);
        Object[] kv = datos(0, r);
        // La actualización no cambia el empleador: se reemplaza el parámetro por el id de la vacante.
        kv[1] = idVacante;
        db.update("UPDATE dbo.vacante SET puesto = :pu, id_area = :ar, experiencia_min_anios = :ex, id_nivel_estudios_min = :ne, "
                        + "salario_min = :smin, salario_max = :smax, moneda = :mon, beneficios = :be, comisiones = :co, "
                        + "id_tiempo_contratacion = :tc, hora_entrada = :he, hora_salida = :hs, dias_laborales = :dl, "
                        + "id_modalidad = :mo, ubicacion = :ub, codigo_postal = :cp, descripcion_puesto = :de, actividades = :ac, "
                        + "requisitos = :re, contacto_correo = :cc, contacto_telefono = :ct, duracion_proceso_dias = :dp, "
                        + "ocultar_nombre_empresa = :on, ocultar_salario = :os, fecha_limite = :fl, "
                        + "actualizado_en = dbo.fn_ahora_cdmx() WHERE id_vacante = :emp",
                kv);
        Integer posts = db.scalar("SELECT COUNT(*) FROM dbo.postulacion WHERE id_vacante = :v", Integer.class, "v", idVacante);
        // Con postulaciones recibidas el cuestionario queda fijo, para no invalidar respuestas ya dadas.
        hijos(idVacante, r, posts == null || posts == 0);
    }

    private Object[] datos(int idEmpleador, Dtos.VacanteReq r) {
        return new Object[]{
                "emp", idEmpleador, "pu", r.puesto().trim(), "ar", r.idArea(), "ex", r.experienciaMinAnios(),
                "ne", r.idNivelEstudiosMin(), "smin", r.salarioMin(), "smax", r.salarioMax(),
                "mon", r.moneda() == null ? "MXN" : r.moneda().toUpperCase(),
                "be", Db.nStr(r.beneficios()), "co", Db.nStr(r.comisiones()), "tc", r.idTiempoContratacion(),
                "he", hora(r.horaEntrada()), "hs", hora(r.horaSalida()), "dl", r.diasLaborales().trim(),
                "mo", r.idModalidad(), "ub", Db.nStr(r.ubicacion()), "cp", Db.nStr(r.codigoPostal()),
                "de", r.descripcionPuesto().trim(), "ac", r.actividades().trim(), "re", r.requisitos().trim(),
                "cc", r.contactoCorreo().trim(), "ct", r.contactoTelefono().trim(), "dp", r.duracionProcesoDias(),
                "on", r.ocultarNombreEmpresa() ? 1 : 0, "os", r.ocultarSalario() ? 1 : 0, "fl", r.fechaLimite()};
    }

    private void hijos(int id, Dtos.VacanteReq r, boolean conCuestionario) {
        db.update("DELETE FROM dbo.vacante_habilidad WHERE id_vacante = :v", "v", id);
        db.update("DELETE FROM dbo.vacante_idioma WHERE id_vacante = :v", "v", id);
        db.update("DELETE FROM dbo.vacante_fase WHERE id_vacante = :v", "v", id);
        if (r.habilidades() != null) for (Dtos.HabilidadReq h : r.habilidades()) {
            db.update("INSERT dbo.vacante_habilidad (id_vacante, id_habilidad, nivel) VALUES (:v, :h, :n)",
                    "v", id, "h", h.idHabilidad(), "n", Db.nStr(h.nivel()));
        }
        if (r.idiomas() != null) for (Dtos.IdiomaReq i : r.idiomas()) {
            db.update("INSERT dbo.vacante_idioma (id_vacante, id_idioma, id_nivel_idioma) VALUES (:v, :i, :n)",
                    "v", id, "i", i.idIdioma(), "n", i.idNivelIdioma());
        }
        if (r.fases() != null) for (Dtos.FaseReq f : r.fases()) {
            db.update("INSERT dbo.vacante_fase (id_vacante, orden, nombre, descripcion) VALUES (:v, :o, :n, :d)",
                    "v", id, "o", f.orden(), "n", f.nombre().trim(), "d", Db.nStr(f.descripcion()));
        }
        if (!conCuestionario) return;
        db.update("DELETE FROM dbo.vacante_pregunta WHERE id_vacante = :v", "v", id);
        if (r.preguntas() != null) for (Dtos.PreguntaReq p : r.preguntas()) {
            int idP = db.insertId("INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria) "
                            + "VALUES (:v, :o, :e, :t, :ob)",
                    "v", id, "o", p.orden(), "e", p.enunciado().trim(), "t", p.idTipoPregunta(), "ob", p.obligatoria() ? 1 : 0);
            if (p.opciones() != null) {
                int orden = 1;
                for (String o : p.opciones()) {
                    db.update("INSERT dbo.pregunta_opcion (id_pregunta, orden, texto) VALUES (:p, :o, :t)",
                            "p", idP, "o", orden++, "t", o.trim());
                }
            }
        }
    }

    private void validar(Dtos.VacanteReq r) {
        if (r.salarioMax().compareTo(r.salarioMin()) < 0) {
            throw ApiException.badRequest("El salario máximo no puede ser menor que el mínimo.");
        }
        if (!hora(r.horaEntrada()).before(hora(r.horaSalida())) && !hora(r.horaEntrada()).equals(hora(r.horaSalida()))) {
            // Se permiten turnos nocturnos; solo se valida el formato de las horas.
        }
        if (r.idModalidad() != null && r.idModalidad() != 2 && (r.ubicacion() == null || r.ubicacion().isBlank())) {
            throw ApiException.badRequest("Indica la ubicación de la vacante.");
        }
        List<Dtos.PreguntaReq> ps = r.preguntas() == null ? List.of() : r.preguntas();
        if (ps.size() > MAX_PREGUNTAS) throw ApiException.badRequest("El cuestionario admite máximo " + MAX_PREGUNTAS + " preguntas.");
        Set<Integer> ordenes = new HashSet<>();
        for (Dtos.PreguntaReq p : ps) {
            if (p.orden() < 1 || p.orden() > MAX_PREGUNTAS || !ordenes.add(p.orden())) {
                throw ApiException.badRequest("El orden de las preguntas debe ser único, de 1 a " + MAX_PREGUNTAS + ".");
            }
            boolean conOpciones = p.idTipoPregunta() == 2 || p.idTipoPregunta() == 3;
            int n = p.opciones() == null ? 0 : p.opciones().size();
            if (conOpciones && (n < 2 || n > 10)) throw ApiException.badRequest("Las preguntas de opciones llevan de 2 a 10 opciones.");
            if (!conOpciones && n > 0) throw ApiException.badRequest("Solo las preguntas de opciones llevan opciones.");
        }
        Set<Integer> fases = new HashSet<>();
        if (r.fases() != null) for (Dtos.FaseReq f : r.fases()) {
            if (f.orden() < 1 || !fases.add(f.orden())) throw ApiException.badRequest("El orden de las fases debe ser único.");
        }
    }

    private static Time hora(String v) {
        try {
            return Time.valueOf(LocalTime.parse(v.trim()).withNano(0));
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("La hora " + v + " no es válida (use HH:mm).");
        }
    }
}
