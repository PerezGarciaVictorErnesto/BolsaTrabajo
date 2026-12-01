package com.bolsatrabajo.security;

import com.bolsatrabajo.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {
    private CurrentUser() {}

    public static AuthUser optional() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a != null && a.getPrincipal() instanceof AuthUser u) {
            return u;
        }
        return null;
    }

    public static AuthUser require() {
        AuthUser u = optional();
        if (u == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "NO_AUTENTICADO", "Inicia sesión para continuar.");
        }
        return u;
    }
}
