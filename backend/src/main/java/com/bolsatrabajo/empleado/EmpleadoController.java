package com.bolsatrabajo.empleado;

import com.bolsatrabajo.common.Actor;
import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import com.bolsatrabajo.config.AppProps;
import com.bolsatrabajo.files.CloudinaryService;
import com.bolsatrabajo.files.FileUtil;
import com.bolsatrabajo.pdf.CvPdf;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/empleado")
public class EmpleadoController {
    private final Db db;
    private final Actor actor;
    private final CvService cvs;
    private final CvPdf cvPdf;
    private final CloudinaryService cloudinary;
    private final AppProps props;

    public EmpleadoController(Db db, Actor actor, CvService cvs, CvPdf cvPdf, CloudinaryService cloudinary, AppProps props) {
        this.db = db;
        this.actor = actor;
        this.cvs = cvs;
        this.cvPdf = cvPdf;
        this.cloudinary = cloudinary;
        this.props = props;
    }

    // ---------------- Perfil ----------------
    @GetMapping("/perfil")
    public Map<String, Object> perfil() {
        return db.one("SELECT e.id_empleado, u.correo, e.nombre, e.apellido, e.telefono, e.codigo_postal, e.ubicacion, "
                + "e.cuenta_verificada FROM dbo.empleado e JOIN dbo.usuario u ON u.id_usuario = e.id_usuario "
                + "WHERE e.id_empleado = :e", "e", actor.empleadoId());
    }

    @PutMapping("/perfil")
    public Map<String, Object> actualizarPerfil(@Valid @RequestBody Dtos.PerfilReq r) {
        db.update("UPDATE dbo.empleado SET nombre = :n, apellido = :a, telefono = :t, codigo_postal = :cp, ubicacion = :u "
                        + "WHERE id_empleado = :e",
                "n", r.nombre().trim(), "a", r.apellido().trim(), "t", r.telefono().trim(),
                "cp", r.codigoPostal().trim(), "u", r.ubicacion().trim(), "e", actor.empleadoId());
        return perfil();
    }

    // ---------------- CVs ----------------
    @GetMapping("/cvs")
    public List<Map<String, Object>> listarCvs() {
        return db.list("SELECT id_cv, nombre_cv, es_principal, puesto_buscado, actualizado_en FROM dbo.cv "
                + "WHERE id_empleado = :e ORDER BY es_principal DESC, nombre_cv", "e", actor.empleadoId());
    }

    @PostMapping("/cvs")
    public Map<String, Object> crearCv(@Valid @RequestBody Dtos.CvReq r) {
        int id = cvs.crear(actor.empleadoId(), r);
        return cvs.cargar(id);
    }

    @GetMapping("/cvs/{id}")
    public Map<String, Object> verCv(@PathVariable int id) {
        cvs.verificarDueno(id, actor.empleadoId());
        return cvs.cargar(id);
    }

    @PutMapping("/cvs/{id}")
    public Map<String, Object> editarCv(@PathVariable int id, @Valid @RequestBody Dtos.CvReq r) {
        cvs.verificarDueno(id, actor.empleadoId());
        cvs.actualizar(id, r);
        return cvs.cargar(id);
    }

    @DeleteMapping("/cvs/{id}")
    public Map<String, Object> borrarCv(@PathVariable int id) {
        cvs.verificarDueno(id, actor.empleadoId());
        Integer usos = db.scalar("SELECT COUNT(*) FROM dbo.postulacion WHERE id_cv = :c", Integer.class, "c", id);
        if (usos != null && usos > 0) {
            throw ApiException.conflict("Este CV ya se usó en una postulación y no puede eliminarse.");
        }
        db.update("DELETE FROM dbo.cv WHERE id_cv = :c", "c", id);
        return Map.of("ok", true);
    }

    /** Cambia el CV principal: es la configuración previa a postularse (RF-045). */
    @PostMapping("/cvs/{id}/principal")
    @Transactional
    public Map<String, Object> hacerPrincipal(@PathVariable int id) {
        int e = actor.empleadoId();
        cvs.verificarDueno(id, e);
        db.update("UPDATE dbo.cv SET es_principal = 0 WHERE id_empleado = :e AND es_principal = 1 AND id_cv <> :c", "e", e, "c", id);
        db.update("UPDATE dbo.cv SET es_principal = 1 WHERE id_cv = :c", "c", id);
        return Map.of("ok", true);
    }

    @PostMapping("/cvs/{id}/imagen")
    public Map<String, Object> subirImagen(@PathVariable int id, @RequestParam("archivo") MultipartFile archivo) throws IOException {
        cvs.verificarDueno(id, actor.empleadoId());
        byte[] datos = archivo.getBytes();
        if (datos.length == 0 || datos.length > props.maxImageBytes()) {
            throw ApiException.badRequest("La imagen debe pesar menos de " + props.maxImageBytes() / 1048576 + " MB.");
        }
        String tipo = FileUtil.tipoImagen(datos);
        if (tipo == null) throw ApiException.badRequest("La imagen debe ser JPG o PNG.");
        String url = cloudinary.subirImagen(datos, FileUtil.limpiarNombre(archivo.getOriginalFilename()), tipo);
        db.update("UPDATE dbo.cv SET imagen_url = :u, actualizado_en = dbo.fn_ahora_cdmx() WHERE id_cv = :c", "u", url, "c", id);
        return Map.of("imagen_url", url);
    }

    @DeleteMapping("/cvs/{id}/imagen")
    public Map<String, Object> quitarImagen(@PathVariable int id) {
        cvs.verificarDueno(id, actor.empleadoId());
        db.update("UPDATE dbo.cv SET imagen_url = NULL WHERE id_cv = :c", "c", id);
        return Map.of("ok", true);
    }

    @GetMapping("/cvs/{id}/pdf")
    public ResponseEntity<byte[]> vistaPreviaPdf(@PathVariable int id) {
        cvs.verificarDueno(id, actor.empleadoId());
        return pdf(generarPdf(id), "cv.pdf", false);
    }

    // ---------------- Adjuntos ----------------
    @PostMapping("/cvs/{id}/adjuntos")
    public Map<String, Object> subirAdjunto(@PathVariable int id, @RequestParam("archivo") MultipartFile archivo) throws IOException {
        cvs.verificarDueno(id, actor.empleadoId());
        byte[] datos = archivo.getBytes();
        if (datos.length == 0 || datos.length > props.maxFileBytes()) {
            throw ApiException.badRequest("El archivo debe pesar menos de " + props.maxFileBytes() / 1048576 + " MB.");
        }
        String tipo = FileUtil.tipoAdjunto(datos);
        if (tipo == null) throw ApiException.badRequest("Solo se permiten archivos PDF, JPG o PNG.");
        int idAdj = db.insertId("INSERT dbo.adjunto (id_cv, nombre_archivo, contenido, tipo_mime, tamano_bytes) "
                        + "VALUES (:c, :n, :d, :t, :s)",
                "c", id, "n", FileUtil.limpiarNombre(archivo.getOriginalFilename()), "d", Db.nBytes(datos),
                "t", tipo, "s", datos.length);
        return Map.of("id_adjunto", idAdj);
    }

    @GetMapping("/adjuntos/{id}")
    public ResponseEntity<byte[]> bajarAdjunto(@PathVariable int id) {
        Map<String, Object> a = db.one("SELECT a.nombre_archivo, a.contenido, a.tipo_mime FROM dbo.adjunto a "
                + "JOIN dbo.cv c ON c.id_cv = a.id_cv WHERE a.id_adjunto = :a AND c.id_empleado = :e", "a", id, "e", actor.empleadoId());
        if (a == null) throw ApiException.notFound("No encontramos ese archivo.");
        return archivo((byte[]) a.get("contenido"), (String) a.get("tipo_mime"), (String) a.get("nombre_archivo"));
    }

    @DeleteMapping("/adjuntos/{id}")
    public Map<String, Object> borrarAdjunto(@PathVariable int id) {
        int n = db.update("DELETE a FROM dbo.adjunto a JOIN dbo.cv c ON c.id_cv = a.id_cv "
                + "WHERE a.id_adjunto = :a AND c.id_empleado = :e", "a", id, "e", actor.empleadoId());
        if (n == 0) throw ApiException.notFound("No encontramos ese archivo.");
        return Map.of("ok", true);
    }

    // ---------------- Postulaciones ----------------
    @PostMapping("/postulaciones/{idVacante}")
    @Transactional
    public Map<String, Object> postular(@PathVariable int idVacante, @Valid @RequestBody(required = false) Dtos.PostularReq req) {
        int e = actor.empleadoId();
        Integer ya = db.scalar("SELECT COUNT(*) FROM dbo.postulacion WHERE id_vacante = :v AND id_empleado = :e", Integer.class, "v", idVacante, "e", e);
        if (ya != null && ya > 0) throw ApiException.conflict("Ya te postulaste a esta vacante.");
        Integer vigente = db.scalar("SELECT COUNT(*) FROM dbo.vacante v WHERE v.id_vacante = :v AND "
                + "v.id_estado_vacante = 1 AND v.fecha_limite >= dbo.fn_hoy_cdmx()", Integer.class, "v", idVacante);
        if (vigente == null || vigente == 0) throw ApiException.notFound("Esta vacante ya no está disponible.");
        Integer cvPrincipal = db.scalar("SELECT id_cv FROM dbo.cv WHERE id_empleado = :e AND es_principal = 1", Integer.class, "e", e);
        if (cvPrincipal == null) throw ApiException.badRequest("Crea un CV y márcalo como principal antes de postularte.");

        List<Dtos.RespuestaReq> respuestas = req == null || req.respuestas() == null ? List.of() : req.respuestas();
        validarRespuestas(idVacante, respuestas);

        byte[] pdf = generarPdf(cvPrincipal);
        int idPost = db.insertId("INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (:v, :e, :c, :p)",
                "v", idVacante, "e", e, "c", cvPrincipal, "p", Db.nBytes(pdf));
        for (Dtos.RespuestaReq r : respuestas) {
            if (r.idOpciones() != null && !r.idOpciones().isEmpty()) {
                for (Integer op : r.idOpciones()) {
                    db.update("INSERT dbo.postulacion_respuesta (id_postulacion, id_pregunta, id_opcion) VALUES (:p, :q, :o)",
                            "p", idPost, "q", r.idPregunta(), "o", op);
                }
            } else if (r.valor() != null && !r.valor().isBlank()) {
                db.update("INSERT dbo.postulacion_respuesta (id_postulacion, id_pregunta, valor_texto) VALUES (:p, :q, :v)",
                        "p", idPost, "q", r.idPregunta(), "v", r.valor().trim());
            }
        }
        return Map.of("id_postulacion", idPost);
    }

    @GetMapping("/postulaciones")
    public List<Map<String, Object>> misPostulaciones() {
        return db.list("SELECT p.id_postulacion, p.id_vacante, v.puesto, "
                        + "CASE WHEN v.ocultar_nombre_empresa = 1 THEN NULL ELSE em.nombre_comercial END AS empresa, "
                        + "p.id_estado_postulacion, ep.nombre AS estado, p.fecha_postulacion, p.fecha_cambio_estado, "
                        + "ev.nombre AS estado_vacante "
                        + "FROM dbo.postulacion p JOIN dbo.vacante v ON v.id_vacante = p.id_vacante "
                        + "JOIN dbo.empleador ed ON ed.id_empleador = v.id_empleador "
                        + "JOIN dbo.empresa em ON em.id_empresa = ed.id_empresa "
                        + "JOIN dbo.cat_estado_postulacion ep ON ep.id_estado_postulacion = p.id_estado_postulacion "
                        + "JOIN dbo.cat_estado_vacante ev ON ev.id_estado_vacante = v.id_estado_vacante "
                        + "WHERE p.id_empleado = :e ORDER BY p.fecha_postulacion DESC", "e", actor.empleadoId());
    }

    @GetMapping("/postulaciones/{id}/cv")
    public ResponseEntity<byte[]> miCvEnviado(@PathVariable int id) {
        byte[] pdf = db.scalar("SELECT cv_pdf FROM dbo.postulacion WHERE id_postulacion = :p AND id_empleado = :e",
                byte[].class, "p", id, "e", actor.empleadoId());
        if (pdf == null) throw ApiException.notFound("No encontramos esa postulación.");
        return pdf(pdf, "cv-enviado.pdf", false);
    }

    /** El empleado puede darse de baja de un proceso; la baja es definitiva (RN-016). */
    @PostMapping("/postulaciones/{id}/baja")
    public Map<String, Object> baja(@PathVariable int id) {
        int e = actor.empleadoId();
        Integer estado = db.scalar("SELECT id_estado_postulacion FROM dbo.postulacion WHERE id_postulacion = :p AND id_empleado = :e",
                Integer.class, "p", id, "e", e);
        if (estado == null) throw ApiException.notFound("No encontramos esa postulación.");
        if (estado != 1 && estado != 2) throw ApiException.conflict("Esta postulación ya no puede cambiarse.");
        db.update("UPDATE dbo.postulacion SET id_estado_postulacion = 4 WHERE id_postulacion = :p", "p", id);
        return Map.of("ok", true);
    }

    // ---------------- Auxiliares ----------------
    private byte[] generarPdf(int idCv) {
        Map<String, Object> cv = cvs.cargar(idCv);
        Map<String, Object> emp = db.one("SELECT e.nombre, e.apellido, e.telefono, e.codigo_postal, e.ubicacion, u.correo "
                + "FROM dbo.empleado e JOIN dbo.usuario u ON u.id_usuario = e.id_usuario WHERE e.id_empleado = :e", "e", cv.get("id_empleado"));
        return cvPdf.generar(emp, cv);
    }

    private void validarRespuestas(int idVacante, List<Dtos.RespuestaReq> respuestas) {
        List<Map<String, Object>> preguntas = db.list("SELECT id_pregunta, id_tipo_pregunta, obligatoria FROM dbo.vacante_pregunta WHERE id_vacante = :v", "v", idVacante);
        Map<Integer, Dtos.RespuestaReq> porPregunta = new java.util.HashMap<>();
        for (Dtos.RespuestaReq r : respuestas) porPregunta.put(r.idPregunta(), r);
        List<Integer> conocidas = new ArrayList<>();
        for (Map<String, Object> q : preguntas) {
            int id = Db.i(q.get("id_pregunta"));
            int tipo = Db.i(q.get("id_tipo_pregunta"));
            conocidas.add(id);
            Dtos.RespuestaReq r = porPregunta.get(id);
            boolean vacia = r == null || ((r.idOpciones() == null || r.idOpciones().isEmpty()) && (r.valor() == null || r.valor().isBlank()));
            if (vacia) {
                if (Db.b(q.get("obligatoria"))) throw ApiException.badRequest("Responde todas las preguntas obligatorias.");
                continue;
            }
            boolean conOpciones = tipo == 2 || tipo == 3;
            if (conOpciones) {
                List<Integer> ops = r.idOpciones() == null ? List.of() : r.idOpciones();
                if (ops.isEmpty() || (tipo == 2 && ops.size() > 1)) throw ApiException.badRequest("Respuesta no válida en una pregunta de opciones.");
                for (Integer op : ops) {
                    Integer ok = db.scalar("SELECT COUNT(*) FROM dbo.pregunta_opcion WHERE id_opcion = :o AND id_pregunta = :q", Integer.class, "o", op, "q", id);
                    if (ok == null || ok == 0) throw ApiException.badRequest("Una de las opciones elegidas no es válida.");
                }
            } else {
                String v = r.valor() == null ? "" : r.valor().trim();
                if (v.length() > 500) throw ApiException.badRequest("Una respuesta es demasiado larga.");
                if (tipo == 4 && !v.matches("-?\\d+(\\.\\d+)?")) throw ApiException.badRequest("Una respuesta numérica no es válida.");
                if (tipo == 5) {
                    try { java.time.LocalDate.parse(v); } catch (RuntimeException ex) { throw ApiException.badRequest("Una fecha no es válida."); }
                }
                if (tipo == 1 && !v.equals("Sí") && !v.equals("No")) throw ApiException.badRequest("Responde Sí o No.");
            }
        }
        for (Dtos.RespuestaReq r : respuestas) {
            if (!conocidas.contains(r.idPregunta())) throw ApiException.badRequest("Una respuesta no corresponde a esta vacante.");
        }
    }

    public static ResponseEntity<byte[]> pdf(byte[] datos, String nombre, boolean descargar) {
        return archivo(datos, "application/pdf", nombre, descargar);
    }

    public static ResponseEntity<byte[]> archivo(byte[] datos, String tipo, String nombre) {
        return archivo(datos, tipo, nombre, true);
    }

    public static ResponseEntity<byte[]> archivo(byte[] datos, String tipo, String nombre, boolean descargar) {
        ContentDisposition cd = (descargar ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(nombre, java.nio.charset.StandardCharsets.UTF_8).build();
        return ResponseEntity.status(HttpStatus.OK)
                .header(HttpHeaders.CONTENT_DISPOSITION, cd.toString())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(tipo))
                .body(datos);
    }
}
