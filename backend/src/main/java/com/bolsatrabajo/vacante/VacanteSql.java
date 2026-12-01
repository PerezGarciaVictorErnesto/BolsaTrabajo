package com.bolsatrabajo.vacante;

/** Fragmentos de SQL compartidos por el listado y el detalle públicos de vacantes. */
public final class VacanteSql {
    private VacanteSql() {}

    /** Columnas públicas: respetan los campos que el empleador decidió ocultar. */
    public static final String COLUMNAS_PUBLICAS = """
            v.id_vacante, v.puesto, a.nombre AS area, v.experiencia_min_anios, ne.nombre AS nivel_estudios_min,
            CASE WHEN v.ocultar_nombre_empresa = 1 THEN NULL ELSE em.nombre_comercial END AS empresa,
            CASE WHEN v.ocultar_salario = 1 THEN NULL ELSE v.salario_min END AS salario_min,
            CASE WHEN v.ocultar_salario = 1 THEN NULL ELSE v.salario_max END AS salario_max,
            v.moneda, tc.nombre AS tiempo_contratacion, v.hora_entrada, v.hora_salida, v.dias_laborales,
            m.nombre AS modalidad, v.ubicacion, v.codigo_postal, v.fecha_publicacion, v.fecha_limite,
            DATEDIFF(DAY, dbo.fn_hoy_cdmx(), v.fecha_limite) AS dias_restantes
            """;

    public static final String DESDE = """
            FROM dbo.vacante v
            JOIN dbo.empleador e ON e.id_empleador = v.id_empleador
            JOIN dbo.empresa em ON em.id_empresa = e.id_empresa
            JOIN dbo.cat_area a ON a.id_area = v.id_area
            JOIN dbo.cat_nivel_estudios ne ON ne.id_nivel_estudios = v.id_nivel_estudios_min
            JOIN dbo.cat_tiempo_contratacion tc ON tc.id_tiempo_contratacion = v.id_tiempo_contratacion
            JOIN dbo.cat_modalidad m ON m.id_modalidad = v.id_modalidad
            """;

    /** Una vacante es visible solo si está activa y su fecha límite no ha pasado (hora de la Ciudad de México). */
    public static final String VIGENTE = "v.id_estado_vacante = 1 AND v.fecha_limite >= dbo.fn_hoy_cdmx()";
}
