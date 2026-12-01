package com.bolsatrabajo.common;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Cuerpos de las solicitudes. El JSON usa snake_case (por ejemplo, codigo_postal). */
public final class Dtos {
    private Dtos() {}

    // ---- Cuentas ----
    public record LoginReq(@NotBlank String correo, @NotBlank String contrasena) {}

    public record CambioContrasenaReq(@NotBlank String actual, @NotBlank @Size(min = 8, max = 72) String nueva) {}

    public record RegistroEmpleadoReq(
            @NotBlank @Email @Size(max = 256) String correo,
            @NotBlank @Size(min = 8, max = 72) String contrasena,
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Size(max = 100) String apellido,
            @NotBlank @Size(max = 20) String telefono,
            @NotBlank @Size(max = 10) String codigoPostal,
            @NotBlank @Size(max = 200) String ubicacion,
            @AssertTrue(message = "Debes aceptar el aviso de privacidad") boolean aceptaPrivacidad) {}

    public record EmpresaReq(
            @NotBlank @Size(min = 12, max = 13) String rfc,
            @NotNull Integer idPais,
            @NotBlank @Size(max = 150) String nombreComercial,
            @NotNull Integer idRegimenFiscal,
            @NotBlank @Size(max = 200) String razonSocial,
            @NotBlank @Size(max = 10) String codigoPostal,
            @NotBlank @Email @Size(max = 256) String correoContacto,
            @NotBlank @Size(max = 20) String telefonoContacto) {}

    public record RegistroEmpleadorReq(
            @NotBlank @Email @Size(max = 256) String correo,
            @NotBlank @Size(min = 8, max = 72) String contrasena,
            @NotBlank @Size(max = 150) String nombre,
            @NotBlank @Size(max = 20) String telefono,
            @Valid @NotNull EmpresaReq empresa,
            @AssertTrue(message = "Debes aceptar el aviso de privacidad") boolean aceptaPrivacidad) {}

    public record EmpresaEdicionReq(
            @NotBlank @Size(max = 150) String nombreComercial,
            @NotBlank @Size(max = 10) String codigoPostal,
            @NotBlank @Email @Size(max = 256) String correoContacto,
            @NotBlank @Size(max = 20) String telefonoContacto) {}

    public record PerfilReq(
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Size(max = 100) String apellido,
            @NotBlank @Size(max = 20) String telefono,
            @NotBlank @Size(max = 10) String codigoPostal,
            @NotBlank @Size(max = 200) String ubicacion) {}

    // ---- CV ----
    public record CvNuevoReq(@NotBlank @Size(max = 100) String nombreCv) {}

    public record HabilidadReq(@NotNull Integer idHabilidad, @Size(max = 200) String nivel) {}

    public record IdiomaReq(@NotNull Integer idIdioma, @NotNull Integer idNivelIdioma) {}

    public record FormacionReq(
            @NotNull Integer idNivelEstudios,
            @Size(max = 150) String carrera,
            @NotBlank @Size(max = 200) String lugarEstudio,
            LocalDate fechaInicio,
            LocalDate fechaFin) {}

    public record ExperienciaReq(
            @NotBlank @Size(max = 150) String puesto,
            @NotBlank @Size(max = 150) String empresa,
            @NotNull LocalDate fechaInicio,
            LocalDate fechaFin,
            String logros,
            String actividades) {}

    public record CertificadoReq(
            @NotBlank String tipo,
            @NotBlank @Size(max = 200) String nombre,
            @Size(max = 200) String institucion,
            LocalDate fechaObtencion) {}

    public record CvReq(
            @NotBlank @Size(max = 100) String nombreCv,
            @Size(max = 150) String puestoBuscado,
            BigDecimal sueldoBuscado,
            Integer idAreaBuscada,
            @Valid List<FormacionReq> formaciones,
            @Valid List<ExperienciaReq> experiencias,
            @Valid List<CertificadoReq> certificados,
            @Valid List<IdiomaReq> idiomas,
            @Valid List<HabilidadReq> habilidades) {}

    // ---- Vacantes ----
    public record FaseReq(@NotNull Integer orden, @NotBlank @Size(max = 100) String nombre, @Size(max = 300) String descripcion) {}

    public record PreguntaReq(
            @NotNull Integer orden,
            @NotBlank @Size(max = 300) String enunciado,
            @NotNull Integer idTipoPregunta,
            boolean obligatoria,
            List<String> opciones) {}

    public record VacanteReq(
            @NotBlank @Size(max = 150) String puesto,
            @NotNull Integer idArea,
            @NotNull @Min(0) Integer experienciaMinAnios,
            @NotNull Integer idNivelEstudiosMin,
            @NotNull @Min(0) BigDecimal salarioMin,
            @NotNull @Min(0) BigDecimal salarioMax,
            @Size(min = 3, max = 3) String moneda,
            String beneficios,
            String comisiones,
            @NotNull Integer idTiempoContratacion,
            @NotBlank String horaEntrada,
            @NotBlank String horaSalida,
            @NotBlank @Size(max = 60) String diasLaborales,
            @NotNull Integer idModalidad,
            @Size(max = 200) String ubicacion,
            @Size(max = 10) String codigoPostal,
            @NotBlank String descripcionPuesto,
            @NotBlank String actividades,
            @NotBlank String requisitos,
            @NotBlank @Email @Size(max = 256) String contactoCorreo,
            @NotBlank @Size(max = 20) String contactoTelefono,
            @NotNull @Min(1) Integer duracionProcesoDias,
            boolean ocultarNombreEmpresa,
            boolean ocultarSalario,
            @NotNull LocalDate fechaLimite,
            @Valid List<HabilidadReq> habilidades,
            @Valid List<IdiomaReq> idiomas,
            @Valid List<FaseReq> fases,
            @Valid List<PreguntaReq> preguntas) {}

    // ---- Postulaciones ----
    public record RespuestaReq(@NotNull Integer idPregunta, List<Integer> idOpciones, String valor) {}

    public record PostularReq(@Valid List<RespuestaReq> respuestas) {}

    public record EstadoReq(@NotBlank String estado) {}

    // ---- Administración ----
    public record ValidacionReq(boolean aprobar, @Size(max = 300) String motivoRechazo) {}

    public record ActivoReq(boolean activo) {}

    public record HabilidadNuevaReq(@NotBlank @Size(max = 100) String nombre, @NotNull Integer idTipoHabilidad) {}
}
