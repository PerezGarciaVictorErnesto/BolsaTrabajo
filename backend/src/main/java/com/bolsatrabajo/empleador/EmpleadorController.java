package com.bolsatrabajo.empleador;

import com.bolsatrabajo.common.Actor;
import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import com.bolsatrabajo.empleado.EmpleadoController;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/empleador")
public class EmpleadorController {
    private final Db db;
    private final Actor actor;
    private final VacanteWriter writer;

    public EmpleadorController(Db db, Actor actor, VacanteWriter writer) {
        this.db = db;
        this.actor = actor;
        this.writer = writer;
    }

    // ---------------- Perfil y empresa ----------------
    @GetMapping("/perfil")
    public Map<String, Object> perfil() {
        return db.one("SELECT e.id_empleador, e.nombre, e.telefono, u.correo, ev.nombre AS estado_validacion, e.motivo_rechazo, "
                + "em.id_empresa, em.rfc, em.nombre_comercial, em.razon_social, em.codigo_postal, em.correo_contacto, em.telefono_contacto, "
                + "p.nombre AS pais, rf.clave AS regimen_clave, rf.descripcion AS regimen "
                + "FROM dbo.empleador e JOIN dbo.usuario u ON u.id_usuario = e.id_usuario "
                + "JOIN dbo.cat_estado_validacion ev ON ev.id_estado_validacion = e.id_estado_validacion "
                + "JOIN dbo.empresa em ON em.id_empresa = e.id_empresa "
                + "JOIN dbo.cat_pais p ON p.id_pais = em.id_pais "
                + "JOIN dbo.cat_regimen_fiscal rf ON rf.id_regimen_fiscal = em.id_regimen_fiscal "
                + "WHERE e.id_empleador = :e", "e", actor.empleadorId());
    }

    /** El RFC, el país, el régimen y la razón social no se editan: identifican a la empresa. */
    @PutMapping("/empresa")
    public Map<String, Object> editarEmpresa(@Valid @RequestBody Dtos.EmpresaEdicionReq r) {
        db.update("UPDATE em SET nombre_comercial = :n, codigo_postal = :cp, correo_contacto = :c, telefono_contacto = :t "
                        + "FROM dbo.empresa em JOIN dbo.empleador e ON e.id_empresa = em.id_empresa WHERE e.id_empleador = :e",
                "n", r.nombreComercial().trim(), "cp", r.codigoPostal().trim(), "c", r.correoContacto().trim(),
                "t", r.telefonoContacto().trim(), "e", actor.empleadorId());
        return perfil();
    }

    // ---------------- Vacantes ----------------
    @GetMapping("/vacantes")
    public List<Map<String, Object>> misVacantes() {
        return db.list("SELECT v.id_vacante, v.puesto, v.id_estado_vacante, ev.nombre AS estado, v.fecha_publicacion, v.fecha_limite, "
                        + "(SELECT COUNT(*) FROM dbo.postulacion p WHERE p.id_vacante = v.id_vacante) AS total_postulaciones, "
                        + "(SELECT COUNT(*) FROM dbo.postulacion p WHERE p.id_vacante = v.id_vacante AND p.id_estado_postulacion = 1) AS nuevas "
                        + "FROM dbo.vacante v JOIN dbo.cat_estado_vacante ev ON ev.id_estado_vacante = v.id_estado_vacante "
                        + "WHERE v.id_empleador = :e ORDER BY v.fecha_publicacion DESC", "e", actor.empleadorId());
    }

    @PostMapping("/vacantes")
    @Transactional
    public Map<String, Object> crearVacante(@Valid @RequestBody Dtos.VacanteReq r) {
        int id = writer.insertar(actor.empleadorId(), r);
        return Map.of("id_vacante", id);
    }

    @GetMapping("/vacantes/{id}")
    public Map<String, Object> verVacante(@PathVariable int id) {
        propia(id);
        Map<String, Object> v = new LinkedHashMap<>(db.one("SELECT * FROM dbo.vacante WHERE id_vacante = :v", "v", id));
        v.put("habilidades", db.list("SELECT id_habilidad, nivel FROM dbo.vacante_habilidad WHERE id_vacante = :v", "v", id));
        v.put("idiomas", db.list("SELECT id_idioma, id_nivel_idioma FROM dbo.vacante_idioma WHERE id_vacante = :v", "v", id));
        v.put("fases", db.list("SELECT orden, nombre, descripcion FROM dbo.vacante_fase WHERE id_vacante = :v ORDER BY orden", "v", id));
        List<Map<String, Object>> preguntas = db.list("SELECT id_pregunta, orden, enunciado, id_tipo_pregunta, obligatoria "
                + "FROM dbo.vacante_pregunta WHERE id_vacante = :v ORDER BY orden", "v", id);
        for (Map<String, Object> p : preguntas) {
            p.put("opciones", db.list("SELECT texto FROM dbo.pregunta_opcion WHERE id_pregunta = :p ORDER BY orden", "p", p.get("id_pregunta")));
        }
        v.put("preguntas", preguntas);
        return v;
    }

    /** Solo una vacante activa puede editarse; las vencidas o finalizadas no se reintegran (RN-019). */
    @PutMapping("/vacantes/{id}")
    @Transactional
    public Map<String, Object> editarVacante(@PathVariable int id, @Valid @RequestBody Dtos.VacanteReq r) {
        propia(id);
        Integer estado = db.scalar("SELECT id_estado_vacante FROM dbo.vacante WHERE id_vacante = :v", Integer.class, "v", id);
        if (estado == null || estado != 1) throw ApiException.conflict("Solo las vacantes activas pueden editarse.");
        writer.actualizar(id, r);
        return Map.of("ok", true);
    }

    @PostMapping("/vacantes/{id}/finalizar")
    public Map<String, Object> finalizar(@PathVariable int id) {
        propia(id);
        db.update("EXEC dbo.sp_finalizar_vacante :v", "v", id);
        return Map.of("ok", true);
    }

    // ---------------- Candidatos ----------------
    @GetMapping("/vacantes/{id}/postulaciones")
    public List<Map<String, Object>> candidatos(@PathVariable int id) {
        propia(id);
        return db.list("SELECT id_postulacion, candidato, puesto_postulado, habilidades_tecnicas, habilidades_blandas, "
                + "cv_pdf_generado_en, estado, fecha_postulacion FROM dbo.vw_candidatos_vacante "
                + "WHERE id_vacante = :v ORDER BY fecha_postulacion DESC", "v", id);
    }

    @GetMapping("/postulaciones/{id}")
    public Map<String, Object> candidato(@PathVariable int id) {
        Map<String, Object> p = postulacionPropia(id);
        Map<String, Object> r = new LinkedHashMap<>(db.one(
                "SELECT p.id_postulacion, p.id_vacante, v.puesto, p.id_estado_postulacion, ep.nombre AS estado, p.fecha_postulacion, "
                        + "p.fecha_cambio_estado, e.nombre, e.apellido, e.telefono, u.correo, e.ubicacion, e.codigo_postal, p.id_cv "
                        + "FROM dbo.postulacion p JOIN dbo.vacante v ON v.id_vacante = p.id_vacante "
                        + "JOIN dbo.empleado e ON e.id_empleado = p.id_empleado JOIN dbo.usuario u ON u.id_usuario = e.id_usuario "
                        + "JOIN dbo.cat_estado_postulacion ep ON ep.id_estado_postulacion = p.id_estado_postulacion "
                        + "WHERE p.id_postulacion = :p", "p", id));
        r.put("habilidades", db.list("SELECT h.nombre, h.id_tipo_habilidad, ph.nivel FROM dbo.postulacion_habilidad ph "
                + "JOIN dbo.habilidad h ON h.id_habilidad = ph.id_habilidad WHERE ph.id_postulacion = :p "
                + "ORDER BY h.id_tipo_habilidad DESC, h.nombre", "p", id));
        r.put("respuestas", db.list("SELECT q.orden, q.enunciado, "
                + "STRING_AGG(CAST(COALESCE(o.texto, pr.valor_texto) AS NVARCHAR(MAX)), N', ') AS respuesta "
                + "FROM dbo.postulacion_respuesta pr JOIN dbo.vacante_pregunta q ON q.id_pregunta = pr.id_pregunta "
                + "LEFT JOIN dbo.pregunta_opcion o ON o.id_opcion = pr.id_opcion "
                + "WHERE pr.id_postulacion = :p GROUP BY q.orden, q.enunciado ORDER BY q.orden", "p", id));
        r.put("adjuntos", db.list("SELECT id_adjunto, nombre_archivo, tipo_mime, tamano_bytes FROM dbo.adjunto "
                + "WHERE id_cv = :c ORDER BY id_adjunto", "c", p.get("id_cv")));
        return r;
    }

    @GetMapping("/postulaciones/{id}/cv")
    public ResponseEntity<byte[]> cvPdf(@PathVariable int id) {
        postulacionPropia(id);
        byte[] pdf = db.scalar("SELECT cv_pdf FROM dbo.postulacion WHERE id_postulacion = :p", byte[].class, "p", id);
        return EmpleadoController.pdf(pdf, "cv-candidato-" + id + ".pdf", false);
    }

    @GetMapping("/postulaciones/{id}/adjuntos/{idAdjunto}")
    public ResponseEntity<byte[]> adjunto(@PathVariable int id, @PathVariable int idAdjunto) {
        Map<String, Object> p = postulacionPropia(id);
        Map<String, Object> a = db.one("SELECT nombre_archivo, contenido, tipo_mime FROM dbo.adjunto WHERE id_adjunto = :a AND id_cv = :c",
                "a", idAdjunto, "c", p.get("id_cv"));
        if (a == null) throw ApiException.notFound("No encontramos ese archivo.");
        return EmpleadoController.archivo((byte[]) a.get("contenido"), (String) a.get("tipo_mime"), (String) a.get("nombre_archivo"));
    }

    /** Estados que puede fijar el empleador: En proceso, Rechazado o Contratado (RF-035, RF-053). */
    @PostMapping("/postulaciones/{id}/estado")
    public Map<String, Object> cambiarEstado(@PathVariable int id, @Valid @RequestBody Dtos.EstadoReq r) {
        postulacionPropia(id);
        int nuevo = switch (r.estado()) {
            case "EN_PROCESO" -> 2;
            case "RECHAZADO" -> 3;
            case "CONTRATADO" -> 5;
            default -> throw ApiException.badRequest("Estado no válido.");
        };
        db.update("UPDATE dbo.postulacion SET id_estado_postulacion = :n WHERE id_postulacion = :p", "n", nuevo, "p", id);
        return Map.of("ok", true);
    }

    // ---------------- Contrataciones ----------------
    @GetMapping("/contrataciones")
    public List<Map<String, Object>> contrataciones() {
        return db.list("SELECT id_contratacion, empresa, puesto, empleado, fecha_contratacion FROM dbo.vw_contrataciones_empleador "
                + "WHERE id_empleador = :e ORDER BY fecha_contratacion DESC", "e", actor.empleadorId());
    }

    // ---------------- Auxiliares ----------------
    private void propia(int idVacante) {
        Integer n = db.scalar("SELECT COUNT(*) FROM dbo.vacante WHERE id_vacante = :v AND id_empleador = :e", Integer.class,
                "v", idVacante, "e", actor.empleadorId());
        if (n == null || n == 0) throw ApiException.notFound("No encontramos esa vacante.");
    }

    private Map<String, Object> postulacionPropia(int idPostulacion) {
        Map<String, Object> p = db.one("SELECT p.id_postulacion, p.id_cv FROM dbo.postulacion p "
                + "JOIN dbo.vacante v ON v.id_vacante = p.id_vacante WHERE p.id_postulacion = :p AND v.id_empleador = :e",
                "p", idPostulacion, "e", actor.empleadorId());
        if (p == null) throw ApiException.notFound("No encontramos esa postulación.");
        return p;
    }
}
