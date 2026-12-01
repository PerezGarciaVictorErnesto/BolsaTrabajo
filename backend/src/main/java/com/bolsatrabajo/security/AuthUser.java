package com.bolsatrabajo.security;

public record AuthUser(int id, int rol, String correo) {
    public static final int EMPLEADO = 1;
    public static final int EMPLEADOR = 2;
    public static final int ADMIN = 3;

    public static String authority(int rol) {
        return switch (rol) {
            case EMPLEADO -> "ROLE_EMPLEADO";
            case EMPLEADOR -> "ROLE_EMPLEADOR";
            default -> "ROLE_ADMIN";
        };
    }
}
