package com.bolsatrabajo.common;

import com.bolsatrabajo.security.AuthUser;
import com.bolsatrabajo.security.CurrentUser;
import org.springframework.stereotype.Component;

/** Resuelve el perfil (empleado o empleador) de la persona que hace la solicitud. */
@Component
public class Actor {
    private final Db db;

    public Actor(Db db) {
        this.db = db;
    }

    public AuthUser usuario() {
        return CurrentUser.require();
    }

    public int empleadoId() {
        Integer id = db.scalar("SELECT id_empleado FROM dbo.empleado WHERE id_usuario = :u", Integer.class,
                "u", CurrentUser.require().id());
        if (id == null) throw ApiException.forbidden("No existe el perfil de empleado.");
        return id;
    }

    public int empleadorId() {
        Integer id = db.scalar("SELECT id_empleador FROM dbo.empleador WHERE id_usuario = :u", Integer.class,
                "u", CurrentUser.require().id());
        if (id == null) throw ApiException.forbidden("No existe el perfil de empleador.");
        return id;
    }
}
