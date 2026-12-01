package com.bolsatrabajo.common;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final String codigo;

    public ApiException(HttpStatus status, String codigo, String mensaje) {
        super(mensaje);
        this.status = status;
        this.codigo = codigo;
    }

    public HttpStatus status() { return status; }
    public String codigo() { return codigo; }

    public static ApiException badRequest(String m) { return new ApiException(HttpStatus.BAD_REQUEST, "SOLICITUD_INVALIDA", m); }
    public static ApiException notFound(String m) { return new ApiException(HttpStatus.NOT_FOUND, "NO_ENCONTRADO", m); }
    public static ApiException conflict(String m) { return new ApiException(HttpStatus.CONFLICT, "CONFLICTO", m); }
    public static ApiException forbidden(String m) { return new ApiException(HttpStatus.FORBIDDEN, "SIN_PERMISO", m); }
}
