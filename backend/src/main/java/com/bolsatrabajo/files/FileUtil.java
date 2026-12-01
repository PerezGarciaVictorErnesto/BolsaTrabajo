package com.bolsatrabajo.files;

public final class FileUtil {
    private FileUtil() {}

    private static boolean empieza(byte[] b, int... firma) {
        if (b == null || b.length < firma.length) return false;
        for (int i = 0; i < firma.length; i++) {
            if ((b[i] & 0xFF) != firma[i]) return false;
        }
        return true;
    }

    public static boolean esJpeg(byte[] b) { return empieza(b, 0xFF, 0xD8, 0xFF); }
    public static boolean esPng(byte[] b) { return empieza(b, 0x89, 0x50, 0x4E, 0x47); }
    public static boolean esPdf(byte[] b) { return empieza(b, 0x25, 0x50, 0x44, 0x46); }

    /** Devuelve el tipo real de una imagen permitida (JPG o PNG), o null si no lo es. */
    public static String tipoImagen(byte[] b) {
        if (esJpeg(b)) return "image/jpeg";
        if (esPng(b)) return "image/png";
        return null;
    }

    /** Devuelve el tipo real de un adjunto permitido (PDF, JPG o PNG), o null si no lo es. */
    public static String tipoAdjunto(byte[] b) {
        if (esPdf(b)) return "application/pdf";
        return tipoImagen(b);
    }

    public static String limpiarNombre(String nombre) {
        if (nombre == null || nombre.isBlank()) return "archivo";
        String n = nombre.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1);
        n = n.replaceAll("[^\\p{L}\\p{N}._ -]", "_");
        if (n.length() > 200) n = n.substring(n.length() - 200);
        return n.isBlank() ? "archivo" : n;
    }
}
