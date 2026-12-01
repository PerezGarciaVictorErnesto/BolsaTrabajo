package com.bolsatrabajo.jobs;

import com.bolsatrabajo.common.Db;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Marca como vencidas las vacantes cuya fecha límite pasó (RF-016). Corre cada hora, hora de CDMX. */
@Component
public class VencimientoJob {
    private static final Logger log = LoggerFactory.getLogger(VencimientoJob.class);
    private final Db db;

    public VencimientoJob(Db db) {
        this.db = db;
    }

    @Scheduled(cron = "0 5 * * * *", zone = "America/Mexico_City")
    public void marcarVencidas() {
        try {
            db.update("EXEC dbo.sp_marcar_vacantes_vencidas");
        } catch (RuntimeException e) {
            log.warn("No se pudo marcar vacantes vencidas: {}", e.getMessage());
        }
    }
}
