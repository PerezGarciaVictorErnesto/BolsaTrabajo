package com.bolsatrabajo.admin;

import com.bolsatrabajo.common.Actor;
import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final Db db;
    private final Actor actor;

    public AdminController(Db db, Actor actor) {
        this.db = db;
        this.actor = actor;
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        return db.one("SELECT "
                + "(SELECT COUNT(*) FROM dbo.empleador WHERE id_estado_validacion = 1) AS empleadores_pendientes, "
                + "(SELECT COUNT(*) FROM dbo.empleado WHERE cuenta_verificada = 0) AS empleados_sin_verificar, "
                + "(SELECT COUNT(*) FROM dbo.vacante WHERE id_estado_vacante = 1) AS vacantes_activas, "
                + "(SELECT COUNT(*) FROM dbo.postulacion) AS postulaciones, "
                + "(SELECT COUNT(*) FROM dbo.contratacion) AS contrataciones");
    }

    // ---- Validación de empleadores (RF-040) ----
    @GetMapping("/empleadores")
    public List<Map<String, Object>> empleadores(@RequestParam(required = false) Integer estado) {
        return db.list("SELECT e.id_empleador, e.nombre, e.telefono, u.correo, u.activo, e.id_estado_validacion, ev.nombre AS estado, "
                        + "e.motivo_rechazo, em.rfc, em.nombre_comercial, em.razon_social, em.codigo_postal, em.correo_contacto, "
                        + "em.telefono_contacto, p.nombre AS pais, rf.clave + N' - ' + rf.descripcion AS regimen_fiscal, u.creado_en "
                        + "FROM dbo.empleador e JOIN dbo.usuario u ON u.id_usuario = e.id_usuario "
                        + "JOIN dbo.cat_estado_validacion ev ON ev.id_estado_validacion = e.id_estado_validacion "
                        + "JOIN dbo.empresa em ON em.id_empresa = e.id_empresa JOIN dbo.cat_pais p ON p.id_pais = em.id_pais "
                        + "JOIN dbo.cat_regimen_fiscal rf ON rf.id_regimen_fiscal = em.id_regimen_fiscal "
                        + "WHERE (:estado IS NULL OR e.id_estado_validacion = :estado) ORDER BY u.creado_en DESC",
                "estado", Db.nInt(estado));
    }

    @PostMapping("/empleadores/{id}/validacion")
    public Map<String, Object> validar(@PathVariable int id, @Valid @RequestBody Dtos.ValidacionReq r) {
        Integer n = db.scalar("SELECT COUNT(*) FROM dbo.empleador WHERE id_empleador = :e", Integer.class, "e", id);
        if (n == null || n == 0) throw ApiException.notFound("No encontramos ese empleador.");
        String motivo = r.motivoRechazo() == null || r.motivoRechazo().isBlank() ? null : r.motivoRechazo().trim();
        db.update("EXEC dbo.sp_validar_empleador @id_empleador = :e, @id_usuario_admin = :a, @aprobar = :ap, @motivo_rechazo = :m",
                "e", id, "a", actor.usuario().id(), "ap", r.aprobar() ? 1 : 0, "m", Db.nStr(motivo));
        return Map.of("ok", true);
    }

    // ---- Verificación manual de empleados (RF-006, modo ADMIN) ----
    @GetMapping("/empleados")
    public List<Map<String, Object>> empleados(@RequestParam(required = false) Boolean verificados) {
        return db.list("SELECT e.id_empleado, e.nombre, e.apellido, e.telefono, u.correo, u.activo, e.cuenta_verificada, u.creado_en "
                        + "FROM dbo.empleado e JOIN dbo.usuario u ON u.id_usuario = e.id_usuario "
                        + "WHERE (:v IS NULL OR e.cuenta_verificada = :v) ORDER BY u.creado_en DESC",
                "v", Db.nInt(verificados == null ? null : (verificados ? 1 : 0)));
    }

    @PostMapping("/empleados/{id}/verificar")
    public Map<String, Object> verificar(@PathVariable int id) {
        int n = db.update("UPDATE dbo.empleado SET cuenta_verificada = 1, fecha_verificacion = dbo.fn_ahora_cdmx() "
                + "WHERE id_empleado = :e AND cuenta_verificada = 0", "e", id);
        if (n == 0) throw ApiException.notFound("No encontramos una cuenta pendiente con ese identificador.");
        return Map.of("ok", true);
    }

    // ---- Usuarios ----
    @PostMapping("/usuarios/{id}/activo")
    public Map<String, Object> activar(@PathVariable int id, @Valid @RequestBody Dtos.ActivoReq r) {
        if (id == actor.usuario().id()) throw ApiException.badRequest("No puedes desactivar tu propia cuenta.");
        int n = db.update("UPDATE dbo.usuario SET activo = :a, actualizado_en = dbo.fn_ahora_cdmx() WHERE id_usuario = :u",
                "a", r.activo() ? 1 : 0, "u", id);
        if (n == 0) throw ApiException.notFound("No encontramos ese usuario.");
        return Map.of("ok", true);
    }

    // ---- Catálogo de habilidades ----
    @PostMapping("/habilidades")
    public Map<String, Object> nuevaHabilidad(@Valid @RequestBody Dtos.HabilidadNuevaReq r) {
        int id = db.insertId("INSERT dbo.habilidad (nombre, id_tipo_habilidad) VALUES (:n, :t)",
                "n", r.nombre().trim(), "t", r.idTipoHabilidad());
        return Map.of("id_habilidad", id);
    }

    @DeleteMapping("/habilidades/{id}")
    public Map<String, Object> borrarHabilidad(@PathVariable int id) {
        Integer usos = db.scalar("SELECT (SELECT COUNT(*) FROM dbo.cv_habilidad WHERE id_habilidad = :h) "
                + "+ (SELECT COUNT(*) FROM dbo.vacante_habilidad WHERE id_habilidad = :h) "
                + "+ (SELECT COUNT(*) FROM dbo.postulacion_habilidad WHERE id_habilidad = :h)", Integer.class, "h", id);
        if (usos != null && usos > 0) throw ApiException.conflict("La habilidad está en uso y no puede eliminarse.");
        db.update("DELETE FROM dbo.habilidad WHERE id_habilidad = :h", "h", id);
        return Map.of("ok", true);
    }
}
