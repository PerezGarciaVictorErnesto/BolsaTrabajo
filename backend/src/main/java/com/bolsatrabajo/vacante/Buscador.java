package com.bolsatrabajo.vacante;

import com.bolsatrabajo.common.ApiException;
import java.sql.Time;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Arma la consulta de búsqueda de vacantes con sus filtros (RF-030, RF-031, RF-050). */
public final class Buscador {
    private Buscador() {}

    public record Consulta(String sqlItems, String sqlTotal, Map<String, Object> params, int pagina, int tamano) {}

    public static Consulta construir(Map<String, String> p, boolean textoCompleto) {
        StringBuilder where = new StringBuilder(" WHERE " + VacanteSql.VIGENTE);
        Map<String, Object> params = new HashMap<>();

        // Palabra clave (puesto, descripción, actividades y requisitos)
        String q = texto(p, "q");
        if (q != null) {
            List<String> palabras = palabras(q);
            if (!palabras.isEmpty()) {
                if (textoCompleto) {
                    List<String> terminos = new ArrayList<>();
                    for (String w : palabras) terminos.add("\"" + w + "*\"");
                    where.append(" AND CONTAINS((v.puesto, v.descripcion_puesto, v.actividades, v.requisitos), :ft)");
                    params.put("ft", String.join(" AND ", terminos));
                } else {
                    for (int i = 0; i < palabras.size(); i++) {
                        where.append(" AND (v.puesto LIKE :q").append(i).append(" OR v.descripcion_puesto LIKE :q").append(i)
                                .append(" OR v.actividades LIKE :q").append(i).append(" OR v.requisitos LIKE :q").append(i).append(")");
                        params.put("q" + i, "%" + palabras.get(i) + "%");
                    }
                }
            }
        }

        // Salario: solo se consideran las vacantes que muestran su sueldo.
        Integer smin = entero(p, "salario_min");
        if (smin != null) {
            where.append(" AND v.ocultar_salario = 0 AND v.salario_max >= :smin");
            params.put("smin", smin);
        }
        Integer smax = entero(p, "salario_max");
        if (smax != null) {
            where.append(" AND v.ocultar_salario = 0 AND v.salario_min <= :smax");
            params.put("smax", smax);
        }
        simple(p, "modalidad", "v.id_modalidad = :modalidad", where, params);
        simple(p, "nivel_estudios", "v.id_nivel_estudios_min <= :nivel_estudios", where, params);
        simple(p, "tiempo_contratacion", "v.id_tiempo_contratacion = :tiempo_contratacion", where, params);
        simple(p, "area", "v.id_area = :area", where, params);
        simple(p, "experiencia", "v.experiencia_min_anios <= :experiencia", where, params);

        String hd = texto(p, "hora_desde");
        if (hd != null) {
            where.append(" AND v.hora_entrada >= :hd");
            params.put("hd", hora(hd));
        }
        String hh = texto(p, "hora_hasta");
        if (hh != null) {
            where.append(" AND v.hora_salida <= :hh");
            params.put("hh", hora(hh));
        }

        String ub = texto(p, "ubicacion");
        if (ub != null) {
            String limpio = ub.replaceAll("[%_\\[\\]]", "");
            where.append(" AND (v.ubicacion LIKE :ub OR v.codigo_postal = :ubcp)");
            params.put("ub", "%" + limpio + "%");
            params.put("ubcp", limpio);
        }

        String habs = texto(p, "habilidades");
        if (habs != null) {
            List<Integer> ids = enteros(habs);
            if (!ids.isEmpty()) {
                where.append(" AND EXISTS (SELECT 1 FROM dbo.vacante_habilidad vh WHERE vh.id_vacante = v.id_vacante "
                        + "AND vh.id_habilidad IN (:habilidades))");
                params.put("habilidades", ids);
            }
        }
        Integer idioma = entero(p, "idioma");
        if (idioma != null) {
            where.append(" AND EXISTS (SELECT 1 FROM dbo.vacante_idioma vi WHERE vi.id_vacante = v.id_vacante AND vi.id_idioma = :idioma)");
            params.put("idioma", idioma);
        }
        String pd = texto(p, "publicada_desde");
        if (pd != null) {
            where.append(" AND v.fecha_publicacion >= :pd");
            params.put("pd", fecha(pd).atStartOfDay());
        }
        Integer pv = entero(p, "por_vencer");
        if (pv != null) {
            where.append(" AND v.fecha_limite <= DATEADD(DAY, :pv, dbo.fn_hoy_cdmx())");
            params.put("pv", pv);
        }
        if ("true".equalsIgnoreCase(p.get("con_beneficios"))) {
            where.append(" AND v.beneficios IS NOT NULL AND LEN(v.beneficios) > 0");
        }
        if ("true".equalsIgnoreCase(p.get("con_comisiones"))) {
            where.append(" AND v.comisiones IS NOT NULL AND LEN(v.comisiones) > 0");
        }
        String emp = texto(p, "empresa");
        if (emp != null) {
            where.append(" AND v.ocultar_nombre_empresa = 0 AND em.nombre_comercial LIKE :emp");
            params.put("emp", "%" + emp.replaceAll("[%_\\[\\]]", "") + "%");
        }

        String orden = "vencimiento".equals(p.get("orden"))
                ? " ORDER BY v.fecha_limite ASC, v.id_vacante ASC"
                : " ORDER BY v.fecha_publicacion DESC, v.id_vacante DESC";

        int tamano = Math.min(Math.max(valorEntero(p.get("tamano"), 10), 1), 50);
        int pagina = Math.max(valorEntero(p.get("pagina"), 1), 1);
        Map<String, Object> paramsItems = new LinkedHashMap<>(params);
        paramsItems.put("off", (pagina - 1) * tamano);
        paramsItems.put("tam", tamano);

        String sqlItems = "SELECT " + VacanteSql.COLUMNAS_PUBLICAS + VacanteSql.DESDE + where + orden
                + " OFFSET :off ROWS FETCH NEXT :tam ROWS ONLY";
        String sqlTotal = "SELECT COUNT(*) " + VacanteSql.DESDE + where;
        return new Consulta(sqlItems, sqlTotal, paramsItems, pagina, tamano);
    }

    /** Los parámetros del listado son los mismos que los del conteo, sin la paginación. */
    public static Map<String, Object> sinPaginacion(Map<String, Object> params) {
        Map<String, Object> m = new HashMap<>(params);
        m.remove("off");
        m.remove("tam");
        return m;
    }

    static List<String> palabras(String q) {
        List<String> r = new ArrayList<>();
        for (String w : q.trim().split("\\s+")) {
            String limpio = w.replaceAll("[^\\p{L}\\p{N}]", "");
            if (!limpio.isEmpty() && r.size() < 6) r.add(limpio);
        }
        return r;
    }

    private static void simple(Map<String, String> p, String nombre, String condicion, StringBuilder where, Map<String, Object> params) {
        Integer v = entero(p, nombre);
        if (v != null) {
            where.append(" AND ").append(condicion);
            params.put(nombre, v);
        }
    }

    private static String texto(Map<String, String> p, String k) {
        String v = p.get(k);
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static Integer entero(Map<String, String> p, String k) {
        String v = texto(p, k);
        if (v == null) return null;
        try {
            return Integer.parseInt(v);
        } catch (NumberFormatException e) {
            throw ApiException.badRequest("El filtro " + k + " no es válido.");
        }
    }

    private static int valorEntero(String v, int porDefecto) {
        try {
            return v == null ? porDefecto : Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            return porDefecto;
        }
    }

    private static List<Integer> enteros(String csv) {
        List<Integer> r = new ArrayList<>();
        for (String s : csv.split(",")) {
            try {
                r.add(Integer.parseInt(s.trim()));
            } catch (NumberFormatException e) {
                // se ignora el valor no numérico
            }
        }
        return r;
    }

    private static LocalDate fecha(String v) {
        try {
            return LocalDate.parse(v);
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("La fecha " + v + " no es válida (use AAAA-MM-DD).");
        }
    }

    private static Time hora(String v) {
        try {
            return Time.valueOf(LocalTime.parse(v).withNano(0));
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("La hora " + v + " no es válida (use HH:mm).");
        }
    }
}
