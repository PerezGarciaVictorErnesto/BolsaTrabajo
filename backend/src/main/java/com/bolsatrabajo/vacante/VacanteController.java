package com.bolsatrabajo.vacante;

import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.security.AuthUser;
import com.bolsatrabajo.security.CurrentUser;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Consulta pública de vacantes: cualquier persona puede verlas, con o sin cuenta (RF-019). */
@RestController
@RequestMapping("/api/vacantes")
public class VacanteController {
    private final Db db;
    private final FullTextDetector fullText;

    public VacanteController(Db db, FullTextDetector fullText) {
        this.db = db;
        this.fullText = fullText;
    }

    @GetMapping
    public Map<String, Object> buscar(@RequestParam Map<String, String> p) {
        Buscador.Consulta c = Buscador.construir(p, fullText.disponible());
        List<Map<String, Object>> items = db.listMap(c.sqlItems(), c.params());
        Integer total = db.scalarMap(c.sqlTotal(), Integer.class, Buscador.sinPaginacion(c.params()));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("items", items);
        r.put("total", total == null ? 0 : total);
        r.put("pagina", c.pagina());
        r.put("tamano", c.tamano());
        return r;
    }

    @GetMapping("/{id}")
    public Map<String, Object> detalle(@PathVariable int id) {
        Map<String, Object> v = db.one("SELECT " + VacanteSql.COLUMNAS_PUBLICAS
                        + ", v.beneficios, v.comisiones, v.descripcion_puesto, v.actividades, v.requisitos, "
                        + "v.contacto_correo, v.contacto_telefono, v.duracion_proceso_dias "
                        + VacanteSql.DESDE + " WHERE v.id_vacante = :id AND " + VacanteSql.VIGENTE,
                "id", id);
        if (v == null) {
            throw ApiException.notFound("Esta vacante ya no está disponible.");
        }
        Map<String, Object> r = new LinkedHashMap<>(v);
        r.put("habilidades", db.list(
                "SELECT h.id_habilidad, h.nombre, h.id_tipo_habilidad, vh.nivel FROM dbo.vacante_habilidad vh "
                        + "JOIN dbo.habilidad h ON h.id_habilidad = vh.id_habilidad WHERE vh.id_vacante = :id "
                        + "ORDER BY h.id_tipo_habilidad DESC, h.nombre", "id", id));
        r.put("idiomas", db.list(
                "SELECT i.id_idioma, i.nombre, vi.id_nivel_idioma, ni.nombre AS nivel FROM dbo.vacante_idioma vi "
                        + "JOIN dbo.cat_idioma i ON i.id_idioma = vi.id_idioma "
                        + "JOIN dbo.cat_nivel_idioma ni ON ni.id_nivel_idioma = vi.id_nivel_idioma "
                        + "WHERE vi.id_vacante = :id ORDER BY i.nombre", "id", id));
        r.put("fases", db.list("SELECT orden, nombre, descripcion FROM dbo.vacante_fase WHERE id_vacante = :id ORDER BY orden", "id", id));
        r.put("preguntas", preguntasConOpciones(id));
        r.put("similares", db.list(
                "SELECT s.id_vacante, s.puesto, s.criterios_cumplidos, m.nombre AS modalidad, "
                        + "CASE WHEN v.ocultar_nombre_empresa = 1 THEN NULL ELSE em.nombre_comercial END AS empresa, v.fecha_limite "
                        + "FROM dbo.fn_vacantes_similares(:id) s "
                        + "JOIN dbo.vacante v ON v.id_vacante = s.id_vacante "
                        + "JOIN dbo.empleador e ON e.id_empleador = v.id_empleador "
                        + "JOIN dbo.empresa em ON em.id_empresa = e.id_empresa "
                        + "JOIN dbo.cat_modalidad m ON m.id_modalidad = v.id_modalidad "
                        + "ORDER BY s.criterios_cumplidos DESC, s.id_vacante", "id", id));

        AuthUser u = CurrentUser.optional();
        if (u != null && u.rol() == AuthUser.EMPLEADO) {
            Map<String, Object> mi = db.one(
                    "SELECT p.id_postulacion, ep.nombre AS estado FROM dbo.postulacion p "
                            + "JOIN dbo.cat_estado_postulacion ep ON ep.id_estado_postulacion = p.id_estado_postulacion "
                            + "JOIN dbo.empleado em ON em.id_empleado = p.id_empleado "
                            + "WHERE p.id_vacante = :v AND em.id_usuario = :u", "v", id, "u", u.id());
            r.put("mi_postulacion", mi);
        }
        return r;
    }

    List<Map<String, Object>> preguntasConOpciones(int idVacante) {
        List<Map<String, Object>> preguntas = new ArrayList<>(db.list(
                "SELECT id_pregunta, orden, enunciado, id_tipo_pregunta, obligatoria FROM dbo.vacante_pregunta "
                        + "WHERE id_vacante = :v ORDER BY orden", "v", idVacante));
        if (preguntas.isEmpty()) return preguntas;
        List<Integer> ids = new ArrayList<>();
        for (Map<String, Object> q : preguntas) ids.add(Db.i(q.get("id_pregunta")));
        Map<String, Object> pm = new HashMap<>();
        pm.put("ids", ids);
        Map<Integer, List<Map<String, Object>>> porPregunta = new HashMap<>();
        for (Map<String, Object> o : db.listMap(
                "SELECT id_opcion, id_pregunta, orden, texto FROM dbo.pregunta_opcion WHERE id_pregunta IN (:ids) ORDER BY orden", pm)) {
            porPregunta.computeIfAbsent(Db.i(o.get("id_pregunta")), k -> new ArrayList<>()).add(o);
        }
        for (Map<String, Object> q : preguntas) {
            q.put("opciones", porPregunta.getOrDefault(Db.i(q.get("id_pregunta")), List.of()));
        }
        return preguntas;
    }
}
