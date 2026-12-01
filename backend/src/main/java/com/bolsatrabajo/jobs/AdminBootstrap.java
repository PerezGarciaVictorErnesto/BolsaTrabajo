package com.bolsatrabajo.jobs;

import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.config.AppProps;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crea el administrador general la primera vez, con las variables APP_ADMIN_EMAIL y APP_ADMIN_PASSWORD. */
@Component
public class AdminBootstrap {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private final Db db;
    private final AppProps props;
    private final PasswordEncoder encoder;

    public AdminBootstrap(Db db, AppProps props, PasswordEncoder encoder) {
        this.db = db;
        this.props = props;
        this.encoder = encoder;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void crearAdmin() {
        if (props.adminEmail() == null || props.adminEmail().isBlank()
                || props.adminPassword() == null || props.adminPassword().length() < 8) {
            log.info("Administrador inicial no configurado (APP_ADMIN_EMAIL / APP_ADMIN_PASSWORD).");
            return;
        }
        try {
            Integer admins = db.scalar("SELECT COUNT(*) FROM dbo.usuario WHERE id_rol = 3", Integer.class);
            if (admins != null && admins > 0) return;
            db.update("INSERT dbo.usuario (correo, contrasena_hash, id_rol, debe_cambiar_contrasena) VALUES (:c, :h, 3, 1)",
                    "c", props.adminEmail().trim().toLowerCase(), "h", encoder.encode(props.adminPassword()));
            log.info("Administrador general creado; deberá cambiar su contraseña en el primer acceso.");
        } catch (RuntimeException e) {
            log.warn("No se pudo crear el administrador inicial: {}", e.getMessage());
        }
    }
}
