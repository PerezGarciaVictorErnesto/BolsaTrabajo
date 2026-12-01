package com.bolsatrabajo.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProps(
        String jwtSecret,
        boolean cookieSecure,
        String verificationMode,
        String adminEmail,
        String adminPassword,
        String cloudinaryUrl,
        long maxImageBytes,
        long maxFileBytes) {

    public boolean verificacionAutomatica() {
        return "AUTO".equalsIgnoreCase(verificationMode);
    }
}
