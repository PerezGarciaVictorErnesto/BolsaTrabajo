package com.bolsatrabajo.security;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        http
                .csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers("/api/auth/login", "/api/auth/logout", "/api/auth/register/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/catalogos", "/api/habilidades").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/vacantes", "/api/vacantes/*").permitAll()
                        .requestMatchers("/api/auth/**").authenticated()
                        .requestMatchers("/api/empleado/**").hasRole("EMPLEADO")
                        .requestMatchers("/api/empleador/**").hasRole("EMPLEADOR")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().denyAll())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> json(res, 401, "NO_AUTENTICADO", "Inicia sesión para continuar."))
                        .accessDeniedHandler((req, res, ex) -> json(res, 403, "SIN_PERMISO", "No tienes permiso para esta acción.")))
                .headers(h -> h.frameOptions(f -> f.sameOrigin()));
        return http.build();
    }

    private static void json(HttpServletResponse res, int status, String codigo, String mensaje) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"codigo\":\"" + codigo + "\",\"mensaje\":\"" + mensaje + "\"}");
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
