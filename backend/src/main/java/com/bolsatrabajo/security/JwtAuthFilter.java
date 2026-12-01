package com.bolsatrabajo.security;

import com.bolsatrabajo.common.Db;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    public static final String COOKIE = "bt_session";
    private final JwtService jwt;
    private final Db db;

    public JwtAuthFilter(JwtService jwt, Db db) {
        this.jwt = jwt;
        this.db = db;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String token = leerCookie(req);
        if (token != null) {
            try {
                Claims c = jwt.leer(token);
                int id = Integer.parseInt(c.getSubject());
                Map<String, Object> u = db.one(
                        "SELECT correo, id_rol, activo, debe_cambiar_contrasena FROM dbo.usuario WHERE id_usuario = :id",
                        "id", id);
                if (u != null && Db.b(u.get("activo"))) {
                    String ruta = req.getRequestURI();
                    boolean privada = ruta.startsWith("/api/empleado") || ruta.startsWith("/api/empleador")
                            || ruta.startsWith("/api/admin");
                    if (Db.b(u.get("debe_cambiar_contrasena")) && privada) {
                        res.setStatus(403);
                        res.setContentType("application/json;charset=UTF-8");
                        res.getWriter().write("{\"codigo\":\"CAMBIAR_CONTRASENA\",\"mensaje\":\"Debes cambiar tu contraseña para continuar.\"}");
                        return;
                    }
                    int rol = Db.i(u.get("id_rol"));
                    AuthUser au = new AuthUser(id, rol, (String) u.get("correo"));
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            au, null, List.of(new SimpleGrantedAuthority(AuthUser.authority(rol))));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (JwtException | IllegalArgumentException e) {
                // Token inválido o vencido: se trata como visitante.
            }
        }
        chain.doFilter(req, res);
    }

    private static String leerCookie(HttpServletRequest req) {
        if (req.getCookies() == null) return null;
        for (Cookie c : req.getCookies()) {
            if (COOKIE.equals(c.getName())) return c.getValue();
        }
        return null;
    }
}
