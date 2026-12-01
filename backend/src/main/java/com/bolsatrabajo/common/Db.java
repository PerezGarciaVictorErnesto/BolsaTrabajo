package com.bolsatrabajo.common;

import java.math.BigDecimal;
import java.sql.Types;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.SqlParameterValue;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

/** Acceso sencillo a SQL Server con parámetros con nombre. Los pares son: nombre, valor, nombre, valor... */
@Component
public class Db {
    private final NamedParameterJdbcTemplate jdbc;

    public Db(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static MapSqlParameterSource params(Object... kv) {
        MapSqlParameterSource p = new MapSqlParameterSource();
        for (int i = 0; i + 1 < kv.length; i += 2) {
            p.addValue((String) kv[i], kv[i + 1]);
        }
        return p;
    }

    public List<Map<String, Object>> list(String sql, Object... kv) {
        return jdbc.queryForList(sql, params(kv));
    }

    public List<Map<String, Object>> listMap(String sql, Map<String, Object> m) {
        return jdbc.queryForList(sql, new MapSqlParameterSource(m));
    }

    public Map<String, Object> one(String sql, Object... kv) {
        List<Map<String, Object>> l = list(sql, kv);
        return l.isEmpty() ? null : l.get(0);
    }

    public <T> T scalar(String sql, Class<T> type, Object... kv) {
        List<T> l = jdbc.queryForList(sql, params(kv), type);
        return l.isEmpty() ? null : l.get(0);
    }

    public <T> T scalarMap(String sql, Class<T> type, Map<String, Object> m) {
        List<T> l = jdbc.queryForList(sql, new MapSqlParameterSource(m), type);
        return l.isEmpty() ? null : l.get(0);
    }

    public int update(String sql, Object... kv) {
        return jdbc.update(sql, params(kv));
    }

    /** Ejecuta un INSERT sobre una tabla con IDENTITY y devuelve el identificador generado. */
    public int insertId(String sql, Object... kv) {
        Integer id = jdbc.queryForObject("SET NOCOUNT ON; " + sql + "; SELECT CAST(SCOPE_IDENTITY() AS INT);",
                params(kv), Integer.class);
        return id == null ? 0 : id;
    }

    public static int i(Object o) {
        return o == null ? 0 : ((Number) o).intValue();
    }

    public static boolean b(Object o) {
        return Boolean.TRUE.equals(o);
    }

    // Parámetros que pueden ser nulos: llevan su tipo explícito para que SQL Server los acepte.
    public static Object nInt(Integer v) { return new SqlParameterValue(Types.INTEGER, v); }
    public static Object nStr(String v) { return new SqlParameterValue(Types.NVARCHAR, v == null || v.isBlank() ? null : v.trim()); }
    public static Object nDec(BigDecimal v) { return new SqlParameterValue(Types.DECIMAL, v); }
    public static Object nDate(LocalDate v) { return new SqlParameterValue(Types.DATE, v); }
    public static Object nBytes(byte[] v) { return new SqlParameterValue(Types.VARBINARY, v); }
}
