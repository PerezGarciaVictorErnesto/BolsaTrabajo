package com.bolsatrabajo.catalog;

import com.bolsatrabajo.common.Db;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CatalogoController {
    private final Db db;

    public CatalogoController(Db db) {
        this.db = db;
    }

    /** Todos los catálogos en una sola llamada; cada elemento trae id y nombre. */
    @GetMapping("/catalogos")
    public Map<String, Object> catalogos() {
        Map<String, Object> c = new LinkedHashMap<>();
        c.put("paises", db.list("SELECT id_pais AS id, nombre FROM dbo.cat_pais ORDER BY nombre"));
        c.put("regimenes_fiscales", db.list(
                "SELECT id_regimen_fiscal AS id, clave + N' - ' + descripcion AS nombre FROM dbo.cat_regimen_fiscal ORDER BY clave"));
        c.put("niveles_estudios", db.list("SELECT id_nivel_estudios AS id, nombre FROM dbo.cat_nivel_estudios ORDER BY id_nivel_estudios"));
        c.put("modalidades", db.list("SELECT id_modalidad AS id, nombre FROM dbo.cat_modalidad ORDER BY id_modalidad"));
        c.put("tiempos_contratacion", db.list("SELECT id_tiempo_contratacion AS id, nombre FROM dbo.cat_tiempo_contratacion ORDER BY id_tiempo_contratacion"));
        c.put("areas", db.list("SELECT id_area AS id, nombre FROM dbo.cat_area ORDER BY nombre"));
        c.put("estados_vacante", db.list("SELECT id_estado_vacante AS id, nombre FROM dbo.cat_estado_vacante ORDER BY id_estado_vacante"));
        c.put("estados_postulacion", db.list("SELECT id_estado_postulacion AS id, nombre FROM dbo.cat_estado_postulacion ORDER BY id_estado_postulacion"));
        c.put("tipos_habilidad", db.list("SELECT id_tipo_habilidad AS id, nombre FROM dbo.cat_tipo_habilidad ORDER BY id_tipo_habilidad"));
        c.put("idiomas", db.list("SELECT id_idioma AS id, nombre FROM dbo.cat_idioma ORDER BY nombre"));
        c.put("niveles_idioma", db.list("SELECT id_nivel_idioma AS id, nombre FROM dbo.cat_nivel_idioma ORDER BY id_nivel_idioma"));
        c.put("tipos_pregunta", db.list("SELECT id_tipo_pregunta AS id, nombre FROM dbo.cat_tipo_pregunta ORDER BY id_tipo_pregunta"));
        return c;
    }

    @GetMapping("/habilidades")
    public List<Map<String, Object>> habilidades(@RequestParam(required = false) Integer tipo,
                                                 @RequestParam(required = false) String q) {
        String texto = q == null || q.isBlank() ? null : "%" + q.trim().replaceAll("[%_\\[]", "") + "%";
        return db.list("SELECT id_habilidad, nombre, id_tipo_habilidad FROM dbo.habilidad "
                        + "WHERE (:tipo IS NULL OR id_tipo_habilidad = :tipo) AND (:q IS NULL OR nombre LIKE :q) "
                        + "ORDER BY nombre",
                "tipo", Db.nInt(tipo), "q", Db.nStr(texto));
    }
}
