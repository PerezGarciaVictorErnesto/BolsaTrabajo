package com.bolsatrabajo.auth;

import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.common.Dtos;
import com.bolsatrabajo.config.AppProps;
import com.bolsatrabajo.security.AuthUser;
import com.bolsatrabajo.security.CurrentUser;
import com.bolsatrabajo.security.JwtAuthFilter;
import com.bolsatrabajo.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final Db db;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AppProps props;
    private final LoginThrottle throttle;

    public AuthController(Db db, PasswordEncoder encoder, JwtService jwt, AppProps props, LoginThrottle throttle) {
        this.db = db;
        this.encoder = encoder;
        this.jwt = jwt;
        this.props = props;
        this.throttle = throttle;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody Dtos.LoginReq req, HttpServletResponse res) {
        String correo = req.correo().trim().toLowerCase();
        throttle.revisar(correo);
        Map<String, Object> u = db.one(
                "SELECT id_usuario, contrasena_hash, id_rol, activo FROM dbo.usuario WHERE correo = :c", "c", correo);
        if (u == null || !encoder.matches(req.contrasena(), (String) u.get("contrasena_hash"))) {
            throttle.fallo(correo);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "CREDENCIALES", "Correo o contraseña incorrectos.");
        }
        if (!Db.b(u.get("activo"))) {
            throw ApiException.forbidden("Tu cuenta está desactivada. Contacta a un administrador.");
        }
        throttle.exito(correo);
        int id = Db.i(u.get("id_usuario"));
        sesion(res, id, Db.i(u.get("id_rol")));
        return perfil(id);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(HttpServletResponse res) {
        ResponseCookie c = ResponseCookie.from(JwtAuthFilter.COOKIE, "")
                .httpOnly(true).secure(props.cookieSecure()).sameSite("Lax").path("/").maxAge(Duration.ZERO).build();
        res.addHeader(HttpHeaders.SET_COOKIE, c.toString());
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return perfil(CurrentUser.require().id());
    }

    @PostMapping("/register/empleado")
    @Transactional
    public Map<String, Object> registrarEmpleado(@Valid @RequestBody Dtos.RegistroEmpleadoReq r, HttpServletResponse res) {
        String correo = r.correo().trim().toLowerCase();
        int idUsuario = db.insertId(
                "INSERT dbo.usuario (correo, contrasena_hash, id_rol) VALUES (:c, :h, 1)",
                "c", correo, "h", encoder.encode(r.contrasena()));
        int verificada = props.verificacionAutomatica() ? 1 : 0;
        db.update("INSERT dbo.empleado (id_usuario, nombre, apellido, telefono, codigo_postal, ubicacion, "
                        + "cuenta_verificada, fecha_verificacion) "
                        + "VALUES (:u, :n, :a, :t, :cp, :ub, :v, CASE WHEN :v = 1 THEN dbo.fn_ahora_cdmx() ELSE NULL END)",
                "u", idUsuario, "n", r.nombre().trim(), "a", r.apellido().trim(), "t", r.telefono().trim(),
                "cp", r.codigoPostal().trim(), "ub", r.ubicacion().trim(), "v", verificada);
        sesion(res, idUsuario, AuthUser.EMPLEADO);
        return perfil(idUsuario);
    }

    @PostMapping("/register/empleador")
    @Transactional
    public Map<String, Object> registrarEmpleador(@Valid @RequestBody Dtos.RegistroEmpleadorReq r, HttpServletResponse res) {
        Dtos.EmpresaReq e = r.empresa();
        String correo = r.correo().trim().toLowerCase();
        int idEmpresa = db.insertId("INSERT dbo.empresa (rfc, id_pais, nombre_comercial, id_regimen_fiscal, razon_social, "
                        + "codigo_postal, correo_contacto, telefono_contacto) "
                        + "VALUES (:rfc, :pais, :nc, :rf, :rs, :cp, :cc, :tc)",
                "rfc", e.rfc().trim().toUpperCase(), "pais", e.idPais(), "nc", e.nombreComercial().trim(),
                "rf", e.idRegimenFiscal(), "rs", e.razonSocial().trim(), "cp", e.codigoPostal().trim(),
                "cc", e.correoContacto().trim(), "tc", e.telefonoContacto().trim());
        int idUsuario = db.insertId(
                "INSERT dbo.usuario (correo, contrasena_hash, id_rol) VALUES (:c, :h, 2)",
                "c", correo, "h", encoder.encode(r.contrasena()));
        db.update("INSERT dbo.empleador (id_usuario, id_empresa, nombre, telefono) VALUES (:u, :e, :n, :t)",
                "u", idUsuario, "e", idEmpresa, "n", r.nombre().trim(), "t", r.telefono().trim());
        sesion(res, idUsuario, AuthUser.EMPLEADOR);
        return perfil(idUsuario);
    }

    @PostMapping("/change-password")
    @Transactional
    public Map<String, Object> cambiarContrasena(@Valid @RequestBody Dtos.CambioContrasenaReq req, HttpServletResponse res) {
        AuthUser u = CurrentUser.require();
        String hash = db.scalar("SELECT contrasena_hash FROM dbo.usuario WHERE id_usuario = :i", String.class, "i", u.id());
        if (hash == null || !encoder.matches(req.actual(), hash)) {
            throw ApiException.badRequest("La contraseña actual no es correcta.");
        }
        if (req.actual().equals(req.nueva())) {
            throw ApiException.badRequest("La nueva contraseña debe ser distinta de la actual.");
        }
        db.update("UPDATE dbo.usuario SET contrasena_hash = :h, debe_cambiar_contrasena = 0, "
                        + "actualizado_en = dbo.fn_ahora_cdmx() WHERE id_usuario = :i",
                "h", encoder.encode(req.nueva()), "i", u.id());
        sesion(res, u.id(), u.rol());
        return perfil(u.id());
    }

    private void sesion(HttpServletResponse res, int idUsuario, int rol) {
        ResponseCookie c = ResponseCookie.from(JwtAuthFilter.COOKIE, jwt.crear(idUsuario, rol))
                .httpOnly(true).secure(props.cookieSecure()).sameSite("Lax").path("/")
                .maxAge(JwtService.DURACION).build();
        res.addHeader(HttpHeaders.SET_COOKIE, c.toString());
    }

    private Map<String, Object> perfil(int id) {
        Map<String, Object> u = db.one(
                "SELECT id_usuario, correo, id_rol, debe_cambiar_contrasena FROM dbo.usuario WHERE id_usuario = :i", "i", id);
        if (u == null) throw ApiException.notFound("No encontramos la cuenta.");
        int rol = Db.i(u.get("id_rol"));
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("id_usuario", id);
        p.put("correo", u.get("correo"));
        p.put("rol", rol == AuthUser.EMPLEADO ? "EMPLEADO" : rol == AuthUser.EMPLEADOR ? "EMPLEADOR" : "ADMIN");
        p.put("debe_cambiar_contrasena", Db.b(u.get("debe_cambiar_contrasena")));
        if (rol == AuthUser.EMPLEADO) {
            Map<String, Object> e = db.one(
                    "SELECT e.id_empleado, e.nombre, e.apellido, e.cuenta_verificada, "
                            + "CASE WHEN EXISTS (SELECT 1 FROM dbo.cv c WHERE c.id_empleado = e.id_empleado AND c.es_principal = 1) "
                            + "THEN 1 ELSE 0 END AS tiene_cv_principal "
                            + "FROM dbo.empleado e WHERE e.id_usuario = :i", "i", id);
            if (e != null) {
                p.put("id_empleado", e.get("id_empleado"));
                p.put("nombre", e.get("nombre"));
                p.put("apellido", e.get("apellido"));
                p.put("cuenta_verificada", Db.b(e.get("cuenta_verificada")));
                p.put("tiene_cv_principal", Db.i(e.get("tiene_cv_principal")) == 1);
            }
        } else if (rol == AuthUser.EMPLEADOR) {
            Map<String, Object> e = db.one(
                    "SELECT e.id_empleador, e.nombre, e.id_estado_validacion, ev.nombre AS estado_validacion, "
                            + "e.motivo_rechazo, em.nombre_comercial AS empresa "
                            + "FROM dbo.empleador e "
                            + "JOIN dbo.cat_estado_validacion ev ON ev.id_estado_validacion = e.id_estado_validacion "
                            + "JOIN dbo.empresa em ON em.id_empresa = e.id_empresa WHERE e.id_usuario = :i", "i", id);
            if (e != null) {
                p.putAll(e);
            }
        } else {
            p.put("nombre", "Administrador");
        }
        return p;
    }
}
