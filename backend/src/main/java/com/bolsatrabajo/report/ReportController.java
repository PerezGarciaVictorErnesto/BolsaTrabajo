package com.bolsatrabajo.report;

import com.bolsatrabajo.common.Actor;
import com.bolsatrabajo.common.ApiException;
import com.bolsatrabajo.common.Db;
import com.bolsatrabajo.empleado.EmpleadoController;
import com.bolsatrabajo.security.AuthUser;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Reportes REP-001 a REP-006, en pantalla (JSON) o exportados a PDF (RF-054). */
@RestController
@RequestMapping({"/api/empleado/reportes", "/api/empleador/reportes", "/api/admin/reportes"})
public class ReportController {
    private final Db db;
    private final Actor actor;

    public ReportController(Db db, Actor actor) {
        this.db = db;
        this.actor = actor;
    }

    private record Def(String titulo, int rol, String sql) {}

    private static final Map<String, Def> DEFS = Map.of(
            "REP-001", new Def("Vacantes del empleador", AuthUser.EMPLEADOR,
                    "SELECT v.puesto AS Puesto, ev.nombre AS Estado, CONVERT(varchar(10), v.fecha_publicacion, 23) AS Publicada, "
                            + "CONVERT(varchar(10), v.fecha_limite, 23) AS [Fecha límite] FROM dbo.vacante v "
                            + "JOIN dbo.cat_estado_vacante ev ON ev.id_estado_vacante = v.id_estado_vacante "
                            + "WHERE v.id_empleador = :emp ORDER BY v.fecha_publicacion DESC"),
            "REP-002", new Def("Postulaciones por vacante", AuthUser.EMPLEADOR,
                    "SELECT v.puesto AS Vacante, COUNT(*) AS Total, "
                            + "SUM(CASE WHEN p.id_estado_postulacion = 1 THEN 1 ELSE 0 END) AS Postulados, "
                            + "SUM(CASE WHEN p.id_estado_postulacion = 2 THEN 1 ELSE 0 END) AS [En proceso], "
                            + "SUM(CASE WHEN p.id_estado_postulacion = 3 THEN 1 ELSE 0 END) AS Rechazados, "
                            + "SUM(CASE WHEN p.id_estado_postulacion = 4 THEN 1 ELSE 0 END) AS [Dados de baja] "
                            + "FROM dbo.postulacion p JOIN dbo.vacante v ON v.id_vacante = p.id_vacante "
                            + "WHERE v.id_empleador = :emp GROUP BY v.id_vacante, v.puesto ORDER BY v.puesto"),
            "REP-003", new Def("Candidatos en proceso", AuthUser.EMPLEADOR,
                    "SELECT c.puesto_postulado AS Vacante, c.candidato AS Candidato, "
                            + "ISNULL(c.habilidades_tecnicas, N'') AS [Habilidades técnicas], "
                            + "ISNULL(c.habilidades_blandas, N'') AS [Habilidades blandas] "
                            + "FROM dbo.vw_candidatos_vacante c JOIN dbo.vacante v ON v.id_vacante = c.id_vacante "
                            + "WHERE v.id_empleador = :emp AND c.estado = N'En proceso' ORDER BY c.puesto_postulado, c.candidato"),
            "REP-004", new Def("Mis postulaciones", AuthUser.EMPLEADO,
                    "SELECT v.puesto AS Vacante, CASE WHEN v.ocultar_nombre_empresa = 1 THEN N'(oculta)' ELSE em.nombre_comercial END AS Empresa, "
                            + "ep.nombre AS Estado, CONVERT(varchar(10), p.fecha_postulacion, 23) AS Fecha "
                            + "FROM dbo.postulacion p JOIN dbo.vacante v ON v.id_vacante = p.id_vacante "
                            + "JOIN dbo.empleador ed ON ed.id_empleador = v.id_empleador JOIN dbo.empresa em ON em.id_empresa = ed.id_empresa "
                            + "JOIN dbo.cat_estado_postulacion ep ON ep.id_estado_postulacion = p.id_estado_postulacion "
                            + "WHERE p.id_empleado = :emp ORDER BY p.fecha_postulacion DESC"),
            "REP-005", new Def("Empleadores pendientes de validación", AuthUser.ADMIN,
                    "SELECT e.nombre AS Empleador, em.nombre_comercial AS Empresa, em.rfc AS RFC, u.correo AS Correo, "
                            + "CONVERT(varchar(10), u.creado_en, 23) AS Registro FROM dbo.empleador e "
                            + "JOIN dbo.usuario u ON u.id_usuario = e.id_usuario JOIN dbo.empresa em ON em.id_empresa = e.id_empresa "
                            + "WHERE e.id_estado_validacion = 1 ORDER BY u.creado_en"),
            "REP-006", new Def("Actividad general", AuthUser.ADMIN,
                    "SELECT 'Vacantes publicadas' AS Concepto, COUNT(*) AS Total FROM dbo.vacante "
                            + "WHERE CAST(fecha_publicacion AS DATE) BETWEEN :desde AND :hasta "
                            + "UNION ALL SELECT 'Postulaciones', COUNT(*) FROM dbo.postulacion "
                            + "WHERE CAST(fecha_postulacion AS DATE) BETWEEN :desde AND :hasta "
                            + "UNION ALL SELECT 'Empleadores validados', COUNT(*) FROM dbo.empleador "
                            + "WHERE id_estado_validacion = 2 AND CAST(fecha_validacion AS DATE) BETWEEN :desde AND :hasta "
                            + "UNION ALL SELECT 'Contrataciones', COUNT(*) FROM dbo.contratacion "
                            + "WHERE CAST(fecha_contratacion AS DATE) BETWEEN :desde AND :hasta"));

    @GetMapping("/{codigo}")
    public ResponseEntity<?> reporte(@PathVariable String codigo,
                                     @RequestParam(defaultValue = "json") String formato,
                                     @RequestParam(required = false) String desde,
                                     @RequestParam(required = false) String hasta) {
        Def d = DEFS.get(codigo);
        if (d == null) throw ApiException.notFound("No existe ese reporte.");
        AuthUser u = actor.usuario();
        if (u.rol() != d.rol()) throw ApiException.forbidden("Este reporte no está disponible para tu cuenta.");

        Map<String, Object> p = new LinkedHashMap<>();
        if (d.rol() == AuthUser.EMPLEADOR) p.put("emp", actor.empleadorId());
        if (d.rol() == AuthUser.EMPLEADO) p.put("emp", actor.empleadoId());
        if (codigo.equals("REP-006")) {
            try {
                p.put("desde", desde == null || desde.isBlank() ? LocalDate.now().minusDays(30) : LocalDate.parse(desde));
                p.put("hasta", hasta == null || hasta.isBlank() ? LocalDate.now().plusDays(1) : LocalDate.parse(hasta));
            } catch (RuntimeException e) {
                throw ApiException.badRequest("Las fechas deben tener el formato AAAA-MM-DD.");
            }
        }
        List<Map<String, Object>> filas = db.listMap(d.sql(), p);
        if (!"pdf".equalsIgnoreCase(formato)) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("codigo", codigo);
            r.put("titulo", d.titulo());
            r.put("filas", filas);
            return ResponseEntity.ok(r);
        }
        return EmpleadoController.pdf(pdf(codigo + " - " + d.titulo(), filas), codigo + ".pdf", true);
    }

    private static byte[] pdf(String titulo, List<Map<String, Object>> filas) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A4.rotate(), 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();
            doc.add(new Paragraph(titulo, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(0x1F, 0x3A, 0x5F))));
            doc.add(new Paragraph("Generado el " + LocalDate.now(), FontFactory.getFont(FontFactory.HELVETICA, 9, Color.GRAY)));
            doc.add(new Paragraph(" "));
            if (filas.isEmpty()) {
                doc.add(new Paragraph("Sin resultados."));
            } else {
                List<String> cols = List.copyOf(filas.get(0).keySet());
                PdfPTable t = new PdfPTable(cols.size());
                t.setWidthPercentage(100);
                Font fh = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
                Font fc = FontFactory.getFont(FontFactory.HELVETICA, 9);
                for (String c : cols) {
                    PdfPCell h = new PdfPCell(new Phrase(c, fh));
                    h.setBackgroundColor(new Color(0x1F, 0x3A, 0x5F));
                    h.setPadding(4);
                    t.addCell(h);
                }
                for (Map<String, Object> f : filas) {
                    for (String c : cols) {
                        PdfPCell cell = new PdfPCell(new Phrase(f.get(c) == null ? "" : String.valueOf(f.get(c)), fc));
                        cell.setPadding(4);
                        t.addCell(cell);
                    }
                }
                doc.add(t);
            }
            doc.close();
            return out.toByteArray();
        } catch (DocumentException e) {
            throw new IllegalStateException("No se pudo generar el PDF del reporte", e);
        }
    }
}
