package com.bolsatrabajo.vacante;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.bolsatrabajo.common.ApiException;
import java.util.Map;
import org.junit.jupiter.api.Test;

class BuscadorTest {
    @Test
    void sinFiltrosSoloExigeVigencia() {
        Buscador.Consulta c = Buscador.construir(Map.of(), false);
        assertTrue(c.sqlItems().contains("v.id_estado_vacante = 1"));
        assertEquals(1, c.pagina());
        assertEquals(10, c.tamano());
    }

    @Test
    void laBusquedaPorPalabraUsaParametros() {
        Buscador.Consulta c = Buscador.construir(Map.of("q", "java'; DROP TABLE x"), false);
        assertFalse(c.sqlItems().contains("DROP"));
        assertTrue(c.params().containsKey("q0"));
    }

    @Test
    void textoCompletoUsaContains() {
        Buscador.Consulta c = Buscador.construir(Map.of("q", "analista datos"), true);
        assertTrue(c.sqlItems().contains("CONTAINS"));
        assertEquals("\"analista*\" AND \"datos*\"", c.params().get("ft"));
    }

    @Test
    void elTamanoDePaginaTieneTope() {
        assertEquals(50, Buscador.construir(Map.of("tamano", "500"), false).tamano());
    }

    @Test
    void unFiltroNumericoInvalidoSeRechaza() {
        assertThrows(ApiException.class, () -> Buscador.construir(Map.of("modalidad", "abc"), false));
    }
}
