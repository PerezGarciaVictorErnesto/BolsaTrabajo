package com.bolsatrabajo.pdf;

import com.bolsatrabajo.files.CloudinaryService;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Genera el PDF del CV en una sola columna, legible por personas y por lectores automáticos. */
@Component
public class CvPdf {
    private static final Color MARCA = new Color(0x1F, 0x3A, 0x5F);
    private static final Font TITULO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, MARCA);
    private static final Font SECCION = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, MARCA);
    private static final Font NEGRITA = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10);
    private static final Font NORMAL = FontFactory.getFont(FontFactory.HELVETICA, 10);
    private static final Font GRIS = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);

    private final CloudinaryService cloudinary;

    public CvPdf(CloudinaryService cloudinary) {
        this.cloudinary = cloudinary;
    }

    @SuppressWarnings("unchecked")
    public byte[] generar(Map<String, Object> empleado, Map<String, Object> cv) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document doc = new Document(PageSize.A4, 48, 48, 48, 48);
            PdfWriter.getInstance(doc, out);
            doc.addTitle("CV - " + empleado.get("nombre") + " " + empleado.get("apellido"));
            doc.addCreator("BolsaTrabajo");
            doc.open();

            byte[] foto = cloudinary.descargar((String) cv.get("imagen_url"));
            if (foto != null) {
                try {
                    Image img = Image.getInstance(foto);
                    img.scaleToFit(80, 80);
                    img.setAlignment(Element.ALIGN_RIGHT);
                    doc.add(img);
                } catch (Exception ignorar) {
                    // si la imagen no se puede leer, el CV se genera sin ella
                }
            }
            doc.add(new Paragraph(empleado.get("nombre") + " " + empleado.get("apellido"), TITULO));
            if (cv.get("puesto_buscado") != null) doc.add(new Paragraph(String.valueOf(cv.get("puesto_buscado")), NEGRITA));
            doc.add(new Paragraph(empleado.get("telefono") + "  |  " + empleado.get("correo") + "  |  "
                    + empleado.get("ubicacion") + ", C.P. " + empleado.get("codigo_postal"), GRIS));

            List<Map<String, Object>> exp = (List<Map<String, Object>>) cv.get("experiencias");
            if (!exp.isEmpty()) {
                seccion(doc, "Experiencia laboral");
                for (Map<String, Object> e : exp) {
                    doc.add(new Paragraph(e.get("puesto") + " - " + e.get("empresa"), NEGRITA));
                    doc.add(new Paragraph(e.get("fecha_inicio") + " a " + (e.get("fecha_fin") == null ? "actualidad" : e.get("fecha_fin")), GRIS));
                    texto(doc, "Actividades: ", e.get("actividades"));
                    texto(doc, "Logros: ", e.get("logros"));
                    espacio(doc);
                }
            }
            List<Map<String, Object>> form = (List<Map<String, Object>>) cv.get("formaciones");
            if (!form.isEmpty()) {
                seccion(doc, "Formación académica");
                for (Map<String, Object> f : form) {
                    String carrera = f.get("carrera") == null ? "" : " - " + f.get("carrera");
                    doc.add(new Paragraph(f.get("nivel") + carrera, NEGRITA));
                    doc.add(new Paragraph(f.get("lugar_estudio") + (f.get("fecha_fin") == null ? "" : " (" + f.get("fecha_fin") + ")"), NORMAL));
                }
            }
            List<Map<String, Object>> cert = (List<Map<String, Object>>) cv.get("certificados");
            if (!cert.isEmpty()) {
                seccion(doc, "Certificados y diplomados");
                for (Map<String, Object> c : cert) {
                    doc.add(new Paragraph(c.get("tipo") + ": " + c.get("nombre")
                            + (c.get("institucion") == null ? "" : " - " + c.get("institucion")), NORMAL));
                }
            }
            List<Map<String, Object>> idi = (List<Map<String, Object>>) cv.get("idiomas");
            if (!idi.isEmpty()) {
                seccion(doc, "Idiomas");
                for (Map<String, Object> i : idi) doc.add(new Paragraph(i.get("nombre") + " - " + i.get("nivel"), NORMAL));
            }
            List<Map<String, Object>> hab = (List<Map<String, Object>>) cv.get("habilidades");
            if (!hab.isEmpty()) {
                seccion(doc, "Habilidades");
                for (Map<String, Object> h : hab) {
                    String tipo = Integer.parseInt(String.valueOf(h.get("id_tipo_habilidad"))) == 2 ? "Técnica" : "Blanda";
                    doc.add(new Paragraph(h.get("nombre") + " (" + tipo + ")" + (h.get("nivel") == null ? "" : " - " + h.get("nivel")), NORMAL));
                }
            }
            doc.close();
            return out.toByteArray();
        } catch (DocumentException e) {
            throw new IllegalStateException("No se pudo generar el PDF del CV", e);
        }
    }

    private static void seccion(Document d, String t) throws DocumentException {
        Paragraph p = new Paragraph(t.toUpperCase(), SECCION);
        p.setSpacingBefore(12);
        p.setSpacingAfter(4);
        d.add(p);
    }

    private static void texto(Document d, String etiqueta, Object v) throws DocumentException {
        if (v != null && !String.valueOf(v).isBlank()) d.add(new Paragraph(etiqueta + v, NORMAL));
    }

    private static void espacio(Document d) throws DocumentException {
        Paragraph p = new Paragraph(" ", GRIS);
        p.setLeading(4);
        d.add(p);
    }
}
