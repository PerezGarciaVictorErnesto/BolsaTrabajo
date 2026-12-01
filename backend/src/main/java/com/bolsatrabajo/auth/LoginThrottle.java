package com.bolsatrabajo.auth;

import com.bolsatrabajo.common.ApiException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Bloquea temporalmente un correo tras varios intentos fallidos de acceso (RNF-008). */
@Component
public class LoginThrottle {
    private static final int MAX_FALLOS = 5;
    private static final Duration BLOQUEO = Duration.ofMinutes(15);

    private record Estado(int fallos, Instant hasta) {}

    private final Map<String, Estado> estados = new ConcurrentHashMap<>();

    public void revisar(String clave) {
        Estado e = estados.get(clave);
        if (e == null || e.hasta() == null) return;
        if (Instant.now().isBefore(e.hasta())) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "BLOQUEADO",
                    "Demasiados intentos fallidos. Intenta de nuevo en unos minutos.");
        }
        estados.remove(clave);
    }

    public void fallo(String clave) {
        estados.merge(clave, new Estado(1, null), (viejo, nuevo) -> {
            int f = viejo.fallos() + 1;
            return new Estado(f, f >= MAX_FALLOS ? Instant.now().plus(BLOQUEO) : null);
        });
    }

    public void exito(String clave) {
        estados.remove(clave);
    }
}
