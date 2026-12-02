package com.bolsatrabajo.files;

import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.config.AppProps;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** Sube la imagen profesional a Cloudinary con una carga firmada. CLOUDINARY_URL: cloudinary://clave:secreto@nube */
@Service
public class CloudinaryService {
    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private static final String CARPETA = "bolsatrabajo/cv";

    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private String nube;
    private String clave;
    private String secreto;

    public CloudinaryService(AppProps props, ObjectMapper mapper) {
        this.mapper = mapper;
        String url = limpiar(props.cloudinaryUrl());
        if (url.isEmpty()) url = limpiar(System.getenv("CLOUDINARY_URL"));
        if (url.isEmpty()) {
            log.warn("Cloudinary NO configurado: la variable CLOUDINARY_URL llegó vacía al contenedor de la API.");
            return;
        }
        try {
            if (!url.startsWith("cloudinary://")) throw new IllegalArgumentException("debe empezar con cloudinary://");
            String resto = url.substring("cloudinary://".length());
            int arroba = resto.lastIndexOf('@');
            String[] cred = resto.substring(0, arroba).split(":", 2);
            this.nube = resto.substring(arroba + 1).trim();
            this.clave = cred[0].trim();
            this.secreto = cred[1].trim();
            if (nube.isEmpty() || clave.isEmpty() || secreto.isEmpty()) throw new IllegalArgumentException("faltan datos");
            log.info("Cloudinary habilitado para la nube '{}'.", nube);
        } catch (RuntimeException e) {
            this.nube = null;
            log.warn("CLOUDINARY_URL no tiene el formato cloudinary://API_KEY:API_SECRET@CLOUD_NAME ({}).", e.getMessage());
        }
    }

    /** Quita espacios, comillas, el prefijo "CLOUDINARY_URL=" y los signos <> que suelen colarse al copiar. */
    private static String limpiar(String v) {
        if (v == null) return "";
        String t = v.trim();
        if (t.startsWith("CLOUDINARY_URL=")) t = t.substring("CLOUDINARY_URL=".length()).trim();
        if (t.length() >= 2 && ((t.startsWith("\"") && t.endsWith("\"")) || (t.startsWith("'") && t.endsWith("'")))) {
            t = t.substring(1, t.length() - 1).trim();
        }
        return t.replace("<", "").replace(">", "");
    }

    public boolean habilitado() {
        return nube != null && !nube.isBlank();
    }

    public String subirImagen(byte[] datos, String nombreArchivo, String tipo) {
        if (!habilitado()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "CLOUDINARY_NO_CONFIGURADO",
                    "El almacenamiento de imágenes no está configurado.");
        }
        try {
            long ts = Instant.now().getEpochSecond();
            String firma = sha1("folder=" + CARPETA + "&timestamp=" + ts + secreto);
            String limite = "----bt" + UUID.randomUUID();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            campo(out, limite, "api_key", clave);
            campo(out, limite, "timestamp", String.valueOf(ts));
            campo(out, limite, "folder", CARPETA);
            campo(out, limite, "signature", firma);
            out.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\""
                    + nombreArchivo + "\"\r\nContent-Type: " + tipo + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(datos);
            out.write(("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.UTF_8));

            HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.cloudinary.com/v1_1/" + nube + "/image/upload"))
                    .header("Content-Type", "multipart/form-data; boundary=" + limite)
                    .timeout(Duration.ofSeconds(30))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(out.toByteArray()))
                    .build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) {
                log.warn("Cloudinary respondió {}: {}", res.statusCode(), res.body());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "CLOUDINARY_ERROR", "No se pudo guardar la imagen. Intenta de nuevo.");
            }
            JsonNode n = mapper.readTree(res.body());
            return n.get("secure_url").asText();
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "CLOUDINARY_ERROR", "No se pudo guardar la imagen. Intenta de nuevo.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "CLOUDINARY_ERROR", "No se pudo guardar la imagen. Intenta de nuevo.");
        }
    }

    /** Descarga una imagen ya subida (solo de Cloudinary) para incluirla en el PDF del CV. */
    public byte[] descargar(String url) {
        if (url == null || !url.startsWith("https://res.cloudinary.com/")) return null;
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(15)).GET().build();
            HttpResponse<byte[]> res = http.send(req, HttpResponse.BodyHandlers.ofByteArray());
            return res.statusCode() == 200 ? res.body() : null;
        } catch (IOException e) {
            return null;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        }
    }

    private static void campo(ByteArrayOutputStream out, String limite, String nombre, String valor) throws IOException {
        out.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"" + nombre + "\"\r\n\r\n" + valor + "\r\n")
                .getBytes(StandardCharsets.UTF_8));
    }

    private static String sha1(String texto) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(md.digest(texto.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
