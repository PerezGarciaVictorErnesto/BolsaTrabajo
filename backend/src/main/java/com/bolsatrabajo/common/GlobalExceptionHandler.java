package com.bolsatrabajo.common;

import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ResponseEntity<Map<String, Object>> resp(HttpStatus s, String codigo, String mensaje) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("codigo", codigo);
        body.put("mensaje", mensaje);
        return ResponseEntity.status(s).body(body);
    }

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> api(ApiException e) {
        return resp(e.status(), e.codigo(), e.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validacion(MethodArgumentNotValidException e) {
        String detalle = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return resp(HttpStatus.BAD_REQUEST, "VALIDACION", "Revisa los datos: " + detalle);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> ilegible(HttpMessageNotReadableException e) {
        return resp(HttpStatus.BAD_REQUEST, "SOLICITUD_INVALIDA", "El contenido enviado no tiene el formato esperado.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> tamano(MaxUploadSizeExceededException e) {
        return resp(HttpStatus.PAYLOAD_TOO_LARGE, "ARCHIVO_GRANDE", "El archivo es demasiado grande.");
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, Object>> baseDeDatos(DataAccessException e) {
        Throwable t = e;
        while (t != null) {
            if (t instanceof SQLException s) {
                int code = s.getErrorCode();
                // Errores lanzados por los triggers y procedimientos (THROW 50xxx).
                if (code >= 50000 && code < 51000) {
                    return resp(HttpStatus.CONFLICT, "REGLA_DE_NEGOCIO", s.getMessage());
                }
                if (code == 2627 || code == 2601) {
                    return resp(HttpStatus.CONFLICT, "DUPLICADO", "Ya existe un registro con esos datos.");
                }
                if (code == 547) {
                    return resp(HttpStatus.CONFLICT, "RESTRICCION",
                            "La operación no cumple las restricciones de los datos o el registro está en uso.");
                }
            }
            t = t.getCause();
        }
        log.error("Error de base de datos", e);
        return resp(HttpStatus.INTERNAL_SERVER_ERROR, "ERROR", "Ocurrió un error inesperado.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> otro(Exception e) throws Exception {
        if (e instanceof org.springframework.security.access.AccessDeniedException
                || e instanceof org.springframework.security.core.AuthenticationException) {
            throw e;
        }
        log.error("Error no controlado", e);
        return resp(HttpStatus.INTERNAL_SERVER_ERROR, "ERROR", "Ocurrió un error inesperado.");
    }
}
