package com.bolsatrabajo.vacante;

import com.bolsatrabajo.common.Db;
import org.springframework.stereotype.Component;

/** Detecta si la tabla de vacantes tiene índice de texto completo; si no, la búsqueda usa LIKE. */
@Component
public class FullTextDetector {
    private final Db db;
    private volatile Boolean disponible;

    public FullTextDetector(Db db) {
        this.db = db;
    }

    public boolean disponible() {
        Boolean d = disponible;
        if (d != null) return d;
        try {
            Integer n = db.scalar("SELECT COUNT(*) FROM sys.fulltext_indexes WHERE object_id = OBJECT_ID(N'dbo.vacante')", Integer.class);
            d = n != null && n > 0;
            disponible = d;
            return d;
        } catch (RuntimeException e) {
            return false;
        }
    }
}
