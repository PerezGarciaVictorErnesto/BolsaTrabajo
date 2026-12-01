/* =====================================================================
   SISTEMA DE BOLSA DE TRABAJO - Script de creación de la base de datos
   Gestor   : Microsoft SQL Server 2017 o superior (usa THROW, STRING_AGG
              y CREATE OR ALTER)
   Versión  : 1.3
   Fecha    : 30/11/2026
   Fuente   : Documento de Requerimientos v1.4 (IdeaProyecto.pdf)

   Orden del script:
     1. Base de datos
     2. Catálogos (con datos iniciales)
     3. Tablas: cuentas, empleadores, empleados y CV
     4. Tablas: vacantes, cuestionario y postulaciones
     5. Tablas: contrataciones e historiales
     6. Índices
     7. Vistas y función de vacantes similares
     8. Triggers (reglas de negocio)
     9. Procedimientos almacenados

   Para reiniciar el entorno de desarrollo, ejecutar la sección
   "REINICIO" que está al final (comentada).
   ===================================================================== */

USE master;
GO

IF DB_ID(N'BolsaTrabajo') IS NULL
    CREATE DATABASE BolsaTrabajo COLLATE Modern_Spanish_CI_AS;
GO

USE BolsaTrabajo;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

/* =====================================================================
   ZONA HORARIA: todas las fechas y horas del sistema usan la hora de la
   Ciudad de México, sin importar la zona del servidor (Render usa UTC).
   Para verificar el nombre de la zona en el servidor:
     SELECT name FROM sys.time_zone_info WHERE name LIKE 'Central Standard Time%';
   ===================================================================== */
CREATE OR ALTER FUNCTION dbo.fn_ahora_cdmx()
RETURNS DATETIME2(0)
AS
BEGIN
    RETURN CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Central Standard Time (Mexico)' AS DATETIME2(0));
END;
GO

CREATE OR ALTER FUNCTION dbo.fn_hoy_cdmx()
RETURNS DATE
AS
BEGIN
    RETURN CAST(dbo.fn_ahora_cdmx() AS DATE);
END;
GO

/* =====================================================================
   2. CATÁLOGOS
   ===================================================================== */

CREATE TABLE dbo.cat_rol (
    id_rol  TINYINT      NOT NULL CONSTRAINT PK_cat_rol PRIMARY KEY,
    nombre  NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_rol_nombre UNIQUE
);

CREATE TABLE dbo.cat_pais (
    id_pais INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cat_pais PRIMARY KEY,
    nombre  NVARCHAR(80)      NOT NULL CONSTRAINT UQ_cat_pais_nombre UNIQUE
);

CREATE TABLE dbo.cat_regimen_fiscal (
    id_regimen_fiscal INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cat_regimen_fiscal PRIMARY KEY,
    clave             VARCHAR(5)        NOT NULL CONSTRAINT UQ_cat_regimen_fiscal_clave UNIQUE,
    descripcion       NVARCHAR(150)     NOT NULL
);

CREATE TABLE dbo.cat_estado_validacion (
    id_estado_validacion TINYINT      NOT NULL CONSTRAINT PK_cat_estado_validacion PRIMARY KEY,
    nombre               NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_estado_validacion_nombre UNIQUE
);

CREATE TABLE dbo.cat_nivel_estudios (
    id_nivel_estudios TINYINT      NOT NULL CONSTRAINT PK_cat_nivel_estudios PRIMARY KEY,
    nombre            NVARCHAR(50) NOT NULL CONSTRAINT UQ_cat_nivel_estudios_nombre UNIQUE
);

CREATE TABLE dbo.cat_modalidad (
    id_modalidad TINYINT      NOT NULL CONSTRAINT PK_cat_modalidad PRIMARY KEY,
    nombre       NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_modalidad_nombre UNIQUE
);

CREATE TABLE dbo.cat_tiempo_contratacion (
    id_tiempo_contratacion TINYINT      NOT NULL CONSTRAINT PK_cat_tiempo_contratacion PRIMARY KEY,
    nombre                 NVARCHAR(40) NOT NULL CONSTRAINT UQ_cat_tiempo_contratacion_nombre UNIQUE
);

CREATE TABLE dbo.cat_area (
    id_area INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cat_area PRIMARY KEY,
    nombre  NVARCHAR(80)      NOT NULL CONSTRAINT UQ_cat_area_nombre UNIQUE
);

CREATE TABLE dbo.cat_estado_vacante (
    id_estado_vacante TINYINT      NOT NULL CONSTRAINT PK_cat_estado_vacante PRIMARY KEY,
    nombre            NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_estado_vacante_nombre UNIQUE
);

CREATE TABLE dbo.cat_estado_postulacion (
    id_estado_postulacion TINYINT      NOT NULL CONSTRAINT PK_cat_estado_postulacion PRIMARY KEY,
    nombre                NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_estado_postulacion_nombre UNIQUE
);

CREATE TABLE dbo.cat_tipo_habilidad (
    id_tipo_habilidad TINYINT      NOT NULL CONSTRAINT PK_cat_tipo_habilidad PRIMARY KEY,
    nombre            NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_tipo_habilidad_nombre UNIQUE
);

CREATE TABLE dbo.cat_idioma (
    id_idioma INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cat_idioma PRIMARY KEY,
    nombre    NVARCHAR(50)      NOT NULL CONSTRAINT UQ_cat_idioma_nombre UNIQUE
);

CREATE TABLE dbo.cat_nivel_idioma (
    id_nivel_idioma TINYINT      NOT NULL CONSTRAINT PK_cat_nivel_idioma PRIMARY KEY,
    nombre          NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_nivel_idioma_nombre UNIQUE
);

CREATE TABLE dbo.cat_tipo_pregunta (
    id_tipo_pregunta TINYINT      NOT NULL CONSTRAINT PK_cat_tipo_pregunta PRIMARY KEY,
    nombre           NVARCHAR(30) NOT NULL CONSTRAINT UQ_cat_tipo_pregunta_nombre UNIQUE
);

GO

/* ---- Datos iniciales de catálogos ---- */

INSERT dbo.cat_rol (id_rol, nombre) VALUES
    (1, N'Empleado'), (2, N'Empleador'), (3, N'Administrador');

-- El administrador general inicial lo crea la API al arrancar por primera vez
-- (variables APP_ADMIN_EMAIL y APP_ADMIN_PASSWORD); aquí no se guarda ninguna contraseña.

INSERT dbo.cat_pais (nombre) VALUES
    (N'México'), (N'Estados Unidos'), (N'Canadá'), (N'Colombia'),
    (N'España'), (N'Argentina'), (N'Chile'), (N'Perú');

INSERT dbo.cat_regimen_fiscal (clave, descripcion) VALUES
    ('601', N'General de Ley Personas Morales'),
    ('603', N'Personas Morales con Fines no Lucrativos'),
    ('612', N'Personas Físicas con Actividades Empresariales y Profesionales'),
    ('626', N'Régimen Simplificado de Confianza');

INSERT dbo.cat_estado_validacion (id_estado_validacion, nombre) VALUES
    (1, N'Pendiente'), (2, N'Aprobado'), (3, N'Rechazado');

INSERT dbo.cat_nivel_estudios (id_nivel_estudios, nombre) VALUES
    (1, N'Primaria'), (2, N'Secundaria'), (3, N'Bachillerato'),
    (4, N'Técnico o TSU'), (5, N'Licenciatura'), (6, N'Maestría'), (7, N'Doctorado');

INSERT dbo.cat_modalidad (id_modalidad, nombre) VALUES
    (1, N'Presencial'), (2, N'Híbrida'), (3, N'Remota');

INSERT dbo.cat_tiempo_contratacion (id_tiempo_contratacion, nombre) VALUES
    (1, N'Tiempo completo'), (2, N'Medio tiempo'), (3, N'Por proyecto'),
    (4, N'Temporal'), (5, N'Prácticas profesionales');

INSERT dbo.cat_area (nombre) VALUES
    (N'Tecnologías de la información'), (N'Administración y finanzas'),
    (N'Ventas y mercadotecnia'), (N'Recursos humanos'),
    (N'Operaciones y logística'), (N'Ingeniería y manufactura'),
    (N'Salud'), (N'Educación'), (N'Atención a clientes'),
    (N'Diseño y creatividad'), (N'Legal'), (N'Otra');

INSERT dbo.cat_estado_vacante (id_estado_vacante, nombre) VALUES
    (1, N'Activa'), (2, N'Vencida'), (3, N'Finalizada');

INSERT dbo.cat_estado_postulacion (id_estado_postulacion, nombre) VALUES
    (1, N'Postulado'), (2, N'En proceso'), (3, N'Rechazado'), (4, N'Dado de baja'), (5, N'Contratado');

INSERT dbo.cat_tipo_habilidad (id_tipo_habilidad, nombre) VALUES
    (1, N'Blanda'), (2, N'Técnica');

INSERT dbo.cat_idioma (nombre) VALUES
    (N'Español'), (N'Inglés'), (N'Francés'), (N'Alemán'),
    (N'Portugués'), (N'Italiano'), (N'Chino mandarín');

INSERT dbo.cat_nivel_idioma (id_nivel_idioma, nombre) VALUES
    (1, N'Básico'), (2, N'Intermedio'), (3, N'Avanzado'), (4, N'Nativo');

INSERT dbo.cat_tipo_pregunta (id_tipo_pregunta, nombre) VALUES
    (1, N'SiNo'), (2, N'OpcionUnica'), (3, N'OpcionMultiple'),
    (4, N'Numerica'), (5, N'Fecha'), (6, N'TextoCorto'), (7, N'TextoLargo');

GO

/* =====================================================================
   3. CUENTAS, EMPLEADORES, EMPLEADOS Y CV
   ===================================================================== */

CREATE TABLE dbo.usuario (
    id_usuario      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_usuario PRIMARY KEY,
    correo          NVARCHAR(256)     NOT NULL CONSTRAINT UQ_usuario_correo UNIQUE,
    contrasena_hash VARCHAR(255)      NOT NULL,
    id_rol          TINYINT           NOT NULL
        CONSTRAINT FK_usuario_rol FOREIGN KEY REFERENCES dbo.cat_rol (id_rol),
    activo          BIT               NOT NULL CONSTRAINT DF_usuario_activo DEFAULT (1),
    debe_cambiar_contrasena BIT       NOT NULL CONSTRAINT DF_usuario_cambiar DEFAULT (0),
    creado_en       DATETIME2(0)      NOT NULL CONSTRAINT DF_usuario_creado DEFAULT (dbo.fn_ahora_cdmx()),
    actualizado_en  DATETIME2(0)      NOT NULL CONSTRAINT DF_usuario_actualizado DEFAULT (dbo.fn_ahora_cdmx())
);

CREATE TABLE dbo.verificacion_correo (
    id_verificacion INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_verificacion_correo PRIMARY KEY,
    id_usuario      INT               NOT NULL
        CONSTRAINT FK_verificacion_usuario FOREIGN KEY REFERENCES dbo.usuario (id_usuario) ON DELETE CASCADE,
    token_hash      CHAR(64)          NOT NULL CONSTRAINT UQ_verificacion_token UNIQUE,
    expira_en       DATETIME2(0)      NOT NULL,
    usado_en        DATETIME2(0)      NULL,
    creado_en       DATETIME2(0)      NOT NULL CONSTRAINT DF_verificacion_creado DEFAULT (dbo.fn_ahora_cdmx())
);

CREATE TABLE dbo.empresa (
    id_empresa        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_empresa PRIMARY KEY,
    rfc               VARCHAR(13)       NOT NULL CONSTRAINT UQ_empresa_rfc UNIQUE,
    id_pais           INT               NOT NULL
        CONSTRAINT FK_empresa_pais FOREIGN KEY REFERENCES dbo.cat_pais (id_pais),
    nombre_comercial  NVARCHAR(150)     NOT NULL,
    id_regimen_fiscal INT               NOT NULL
        CONSTRAINT FK_empresa_regimen FOREIGN KEY REFERENCES dbo.cat_regimen_fiscal (id_regimen_fiscal),
    razon_social      NVARCHAR(200)     NOT NULL,
    codigo_postal     VARCHAR(10)       NOT NULL,
    correo_contacto   NVARCHAR(256)     NOT NULL,
    telefono_contacto VARCHAR(20)       NOT NULL,
    creado_en         DATETIME2(0)      NOT NULL CONSTRAINT DF_empresa_creado DEFAULT (dbo.fn_ahora_cdmx())
);

CREATE TABLE dbo.empleador (
    id_empleador         INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_empleador PRIMARY KEY,
    id_usuario           INT               NOT NULL CONSTRAINT UQ_empleador_usuario UNIQUE
        CONSTRAINT FK_empleador_usuario FOREIGN KEY REFERENCES dbo.usuario (id_usuario),
    id_empresa           INT               NOT NULL
        CONSTRAINT FK_empleador_empresa FOREIGN KEY REFERENCES dbo.empresa (id_empresa),
    nombre               NVARCHAR(150)     NOT NULL,
    telefono             VARCHAR(20)       NOT NULL,
    id_estado_validacion TINYINT           NOT NULL CONSTRAINT DF_empleador_validacion DEFAULT (1)
        CONSTRAINT FK_empleador_estado_validacion FOREIGN KEY REFERENCES dbo.cat_estado_validacion (id_estado_validacion),
    id_usuario_validador INT               NULL
        CONSTRAINT FK_empleador_validador FOREIGN KEY REFERENCES dbo.usuario (id_usuario),
    fecha_validacion     DATETIME2(0)      NULL,
    motivo_rechazo       NVARCHAR(300)     NULL,
    creado_en            DATETIME2(0)      NOT NULL CONSTRAINT DF_empleador_creado DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT CK_empleador_validacion CHECK (
        (id_estado_validacion = 1 AND fecha_validacion IS NULL)
        OR (id_estado_validacion IN (2, 3) AND fecha_validacion IS NOT NULL AND id_usuario_validador IS NOT NULL)
    )
);

CREATE TABLE dbo.empleado (
    id_empleado        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_empleado PRIMARY KEY,
    id_usuario         INT               NOT NULL CONSTRAINT UQ_empleado_usuario UNIQUE
        CONSTRAINT FK_empleado_usuario FOREIGN KEY REFERENCES dbo.usuario (id_usuario),
    nombre             NVARCHAR(100)     NOT NULL,
    apellido           NVARCHAR(100)     NOT NULL,
    telefono           VARCHAR(20)       NOT NULL,
    codigo_postal      VARCHAR(10)       NOT NULL,
    ubicacion          NVARCHAR(200)     NOT NULL,
    cuenta_verificada  BIT               NOT NULL CONSTRAINT DF_empleado_verificada DEFAULT (0),
    fecha_verificacion DATETIME2(0)      NULL,
    creado_en          DATETIME2(0)      NOT NULL CONSTRAINT DF_empleado_creado DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT CK_empleado_verificacion CHECK (cuenta_verificada = 0 OR fecha_verificacion IS NOT NULL)
);

CREATE TABLE dbo.habilidad (
    id_habilidad      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_habilidad PRIMARY KEY,
    nombre            NVARCHAR(100)     NOT NULL,
    id_tipo_habilidad TINYINT           NOT NULL
        CONSTRAINT FK_habilidad_tipo FOREIGN KEY REFERENCES dbo.cat_tipo_habilidad (id_tipo_habilidad),
    CONSTRAINT UQ_habilidad UNIQUE (nombre, id_tipo_habilidad)
);

CREATE TABLE dbo.cv (
    id_cv          INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_cv PRIMARY KEY,
    id_empleado    INT               NOT NULL
        CONSTRAINT FK_cv_empleado FOREIGN KEY REFERENCES dbo.empleado (id_empleado) ON DELETE CASCADE,
    nombre_cv      NVARCHAR(100)     NOT NULL,
    es_principal   BIT               NOT NULL CONSTRAINT DF_cv_principal DEFAULT (0),
    puesto_buscado NVARCHAR(150)     NULL,
    sueldo_buscado DECIMAL(12,2)     NULL,
    id_area_buscada INT              NULL
        CONSTRAINT FK_cv_area FOREIGN KEY REFERENCES dbo.cat_area (id_area),
    imagen_url     NVARCHAR(400)     NULL,   -- URL de la imagen en Cloudinary
    creado_en      DATETIME2(0)      NOT NULL CONSTRAINT DF_cv_creado DEFAULT (dbo.fn_ahora_cdmx()),
    actualizado_en DATETIME2(0)      NOT NULL CONSTRAINT DF_cv_actualizado DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT UQ_cv_nombre UNIQUE (id_empleado, nombre_cv),
    CONSTRAINT CK_cv_sueldo CHECK (sueldo_buscado IS NULL OR sueldo_buscado >= 0)
);

CREATE TABLE dbo.formacion_academica (
    id_formacion      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_formacion_academica PRIMARY KEY,
    id_cv             INT               NOT NULL
        CONSTRAINT FK_formacion_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    id_nivel_estudios TINYINT           NOT NULL
        CONSTRAINT FK_formacion_nivel FOREIGN KEY REFERENCES dbo.cat_nivel_estudios (id_nivel_estudios),
    carrera           NVARCHAR(150)     NULL,
    lugar_estudio     NVARCHAR(200)     NOT NULL,
    fecha_inicio      DATE              NULL,
    fecha_fin         DATE              NULL,
    CONSTRAINT CK_formacion_fechas CHECK (fecha_inicio IS NULL OR fecha_fin IS NULL OR fecha_fin >= fecha_inicio)
);

CREATE TABLE dbo.experiencia_laboral (
    id_experiencia INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_experiencia_laboral PRIMARY KEY,
    id_cv          INT               NOT NULL
        CONSTRAINT FK_experiencia_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    puesto         NVARCHAR(150)     NOT NULL,
    empresa        NVARCHAR(150)     NOT NULL,
    fecha_inicio   DATE              NOT NULL,
    fecha_fin      DATE              NULL,
    logros         NVARCHAR(MAX)     NULL,
    actividades    NVARCHAR(MAX)     NULL,
    CONSTRAINT CK_experiencia_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)
);

CREATE TABLE dbo.certificado (
    id_certificado  INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_certificado PRIMARY KEY,
    id_cv           INT               NOT NULL
        CONSTRAINT FK_certificado_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    tipo            VARCHAR(12)       NOT NULL,
    nombre          NVARCHAR(200)     NOT NULL,
    institucion     NVARCHAR(200)     NULL,
    fecha_obtencion DATE              NULL,
    CONSTRAINT CK_certificado_tipo CHECK (tipo IN ('Certificado', 'Diplomado'))
);

CREATE TABLE dbo.cv_idioma (
    id_cv           INT     NOT NULL
        CONSTRAINT FK_cv_idioma_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    id_idioma       INT     NOT NULL
        CONSTRAINT FK_cv_idioma_idioma FOREIGN KEY REFERENCES dbo.cat_idioma (id_idioma),
    id_nivel_idioma TINYINT NOT NULL
        CONSTRAINT FK_cv_idioma_nivel FOREIGN KEY REFERENCES dbo.cat_nivel_idioma (id_nivel_idioma),
    CONSTRAINT PK_cv_idioma PRIMARY KEY (id_cv, id_idioma)
);

CREATE TABLE dbo.cv_habilidad (
    id_cv        INT           NOT NULL
        CONSTRAINT FK_cv_habilidad_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    id_habilidad INT           NOT NULL
        CONSTRAINT FK_cv_habilidad_habilidad FOREIGN KEY REFERENCES dbo.habilidad (id_habilidad),
    nivel        NVARCHAR(200) NULL,
    CONSTRAINT PK_cv_habilidad PRIMARY KEY (id_cv, id_habilidad)
);

CREATE TABLE dbo.adjunto (
    id_adjunto     INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_adjunto PRIMARY KEY,
    id_cv          INT               NOT NULL
        CONSTRAINT FK_adjunto_cv FOREIGN KEY REFERENCES dbo.cv (id_cv) ON DELETE CASCADE,
    nombre_archivo NVARCHAR(255)     NOT NULL,
    contenido      VARBINARY(MAX)    NOT NULL,   -- archivo como datos binarios
    tipo_mime      VARCHAR(100)      NOT NULL,
    tamano_bytes   INT               NOT NULL,
    creado_en      DATETIME2(0)      NOT NULL CONSTRAINT DF_adjunto_creado DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT CK_adjunto_tamano CHECK (tamano_bytes > 0)
);
GO

/* ---- Habilidades iniciales (el administrador puede ampliarlas) ---- */
INSERT dbo.habilidad (nombre, id_tipo_habilidad) VALUES
    (N'Comunicación', 1), (N'Trabajo en equipo', 1), (N'Liderazgo', 1),
    (N'Resolución de problemas', 1), (N'Adaptabilidad', 1), (N'Gestión del tiempo', 1),
    (N'Pensamiento crítico', 1), (N'Creatividad', 1), (N'Empatía', 1),
    (N'Orientación a resultados', 1), (N'Atención al cliente', 1), (N'Negociación', 1),
    (N'SQL', 2), (N'Java', 2), (N'Python', 2), (N'JavaScript', 2), (N'TypeScript', 2),
    (N'React', 2), (N'Spring Boot', 2), (N'HTML y CSS', 2), (N'Git', 2), (N'Docker', 2),
    (N'Excel avanzado', 2), (N'Contabilidad', 2), (N'Análisis de datos', 2),
    (N'Diseño gráfico', 2), (N'Gestión de proyectos', 2), (N'Redes y soporte técnico', 2),
    (N'Ventas', 2), (N'Mercadotecnia digital', 2), (N'Manejo de inventarios', 2);
GO

/* =====================================================================
   4. VACANTES, CUESTIONARIO Y POSTULACIONES
   ===================================================================== */

CREATE TABLE dbo.vacante (
    id_vacante             INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_vacante PRIMARY KEY,
    id_empleador           INT               NOT NULL
        CONSTRAINT FK_vacante_empleador FOREIGN KEY REFERENCES dbo.empleador (id_empleador),
    puesto                 NVARCHAR(150)     NOT NULL,
    id_area                INT               NOT NULL
        CONSTRAINT FK_vacante_area FOREIGN KEY REFERENCES dbo.cat_area (id_area),
    experiencia_min_anios  TINYINT           NOT NULL CONSTRAINT DF_vacante_experiencia DEFAULT (0),
    id_nivel_estudios_min  TINYINT           NOT NULL
        CONSTRAINT FK_vacante_nivel FOREIGN KEY REFERENCES dbo.cat_nivel_estudios (id_nivel_estudios),
    salario_min            DECIMAL(12,2)     NOT NULL,
    salario_max            DECIMAL(12,2)     NOT NULL,
    moneda                 CHAR(3)           NOT NULL CONSTRAINT DF_vacante_moneda DEFAULT ('MXN'),
    beneficios             NVARCHAR(MAX)     NULL,
    comisiones             NVARCHAR(MAX)     NULL,
    id_tiempo_contratacion TINYINT           NOT NULL
        CONSTRAINT FK_vacante_tiempo FOREIGN KEY REFERENCES dbo.cat_tiempo_contratacion (id_tiempo_contratacion),
    hora_entrada           TIME(0)           NOT NULL,
    hora_salida            TIME(0)           NOT NULL,
    dias_laborales         NVARCHAR(60)      NOT NULL,
    id_modalidad           TINYINT           NOT NULL
        CONSTRAINT FK_vacante_modalidad FOREIGN KEY REFERENCES dbo.cat_modalidad (id_modalidad),
    ubicacion              NVARCHAR(200)     NULL,
    codigo_postal          VARCHAR(10)       NULL,
    descripcion_puesto     NVARCHAR(MAX)     NOT NULL,
    actividades            NVARCHAR(MAX)     NOT NULL,
    requisitos             NVARCHAR(MAX)     NOT NULL,
    contacto_correo        NVARCHAR(256)     NOT NULL,
    contacto_telefono      VARCHAR(20)       NOT NULL,
    duracion_proceso_dias  SMALLINT          NOT NULL,
    ocultar_nombre_empresa BIT               NOT NULL CONSTRAINT DF_vacante_ocultar_nombre DEFAULT (0),
    ocultar_salario        BIT               NOT NULL CONSTRAINT DF_vacante_ocultar_salario DEFAULT (0),
    fecha_publicacion      DATETIME2(0)      NOT NULL CONSTRAINT DF_vacante_publicacion DEFAULT (dbo.fn_ahora_cdmx()),
    fecha_limite           DATE              NOT NULL,
    id_estado_vacante      TINYINT           NOT NULL CONSTRAINT DF_vacante_estado DEFAULT (1)
        CONSTRAINT FK_vacante_estado FOREIGN KEY REFERENCES dbo.cat_estado_vacante (id_estado_vacante),
    fecha_finalizacion     DATETIME2(0)      NULL,
    creado_en              DATETIME2(0)      NOT NULL CONSTRAINT DF_vacante_creado DEFAULT (dbo.fn_ahora_cdmx()),
    actualizado_en         DATETIME2(0)      NOT NULL CONSTRAINT DF_vacante_actualizado DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT CK_vacante_salario CHECK (salario_min >= 0 AND salario_max >= salario_min),
    CONSTRAINT CK_vacante_duracion CHECK (duracion_proceso_dias > 0),
    CONSTRAINT CK_vacante_fecha_limite CHECK (fecha_limite >= CAST(fecha_publicacion AS DATE)),
    CONSTRAINT CK_vacante_finalizacion CHECK (
        (id_estado_vacante = 3 AND fecha_finalizacion IS NOT NULL)
        OR (id_estado_vacante <> 3 AND fecha_finalizacion IS NULL)
    )
);

CREATE TABLE dbo.vacante_habilidad (
    id_vacante   INT           NOT NULL
        CONSTRAINT FK_vacante_habilidad_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante) ON DELETE CASCADE,
    id_habilidad INT           NOT NULL
        CONSTRAINT FK_vacante_habilidad_habilidad FOREIGN KEY REFERENCES dbo.habilidad (id_habilidad),
    nivel        NVARCHAR(200) NULL,
    CONSTRAINT PK_vacante_habilidad PRIMARY KEY (id_vacante, id_habilidad)
);

CREATE TABLE dbo.vacante_idioma (
    id_vacante      INT     NOT NULL
        CONSTRAINT FK_vacante_idioma_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante) ON DELETE CASCADE,
    id_idioma       INT     NOT NULL
        CONSTRAINT FK_vacante_idioma_idioma FOREIGN KEY REFERENCES dbo.cat_idioma (id_idioma),
    id_nivel_idioma TINYINT NOT NULL
        CONSTRAINT FK_vacante_idioma_nivel FOREIGN KEY REFERENCES dbo.cat_nivel_idioma (id_nivel_idioma),
    CONSTRAINT PK_vacante_idioma PRIMARY KEY (id_vacante, id_idioma)
);

CREATE TABLE dbo.vacante_fase (
    id_fase     INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_vacante_fase PRIMARY KEY,
    id_vacante  INT               NOT NULL
        CONSTRAINT FK_vacante_fase_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante) ON DELETE CASCADE,
    orden       TINYINT           NOT NULL,
    nombre      NVARCHAR(100)     NOT NULL,
    descripcion NVARCHAR(300)     NULL,
    CONSTRAINT UQ_vacante_fase_orden UNIQUE (id_vacante, orden)
);

CREATE TABLE dbo.vacante_pregunta (
    id_pregunta      INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_vacante_pregunta PRIMARY KEY,
    id_vacante       INT               NOT NULL
        CONSTRAINT FK_vacante_pregunta_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante) ON DELETE CASCADE,
    orden            TINYINT           NOT NULL,
    enunciado        NVARCHAR(300)     NOT NULL,
    id_tipo_pregunta TINYINT           NOT NULL
        CONSTRAINT FK_vacante_pregunta_tipo FOREIGN KEY REFERENCES dbo.cat_tipo_pregunta (id_tipo_pregunta),
    obligatoria      BIT               NOT NULL CONSTRAINT DF_vacante_pregunta_obligatoria DEFAULT (0),
    CONSTRAINT UQ_vacante_pregunta_orden UNIQUE (id_vacante, orden),
    CONSTRAINT CK_vacante_pregunta_orden CHECK (orden BETWEEN 1 AND 8)
);

CREATE TABLE dbo.pregunta_opcion (
    id_opcion   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_pregunta_opcion PRIMARY KEY,
    id_pregunta INT               NOT NULL
        CONSTRAINT FK_pregunta_opcion_pregunta FOREIGN KEY REFERENCES dbo.vacante_pregunta (id_pregunta) ON DELETE CASCADE,
    orden       TINYINT           NOT NULL,
    texto       NVARCHAR(150)     NOT NULL,
    CONSTRAINT UQ_pregunta_opcion_orden UNIQUE (id_pregunta, orden)
);

CREATE TABLE dbo.postulacion (
    id_postulacion        INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_postulacion PRIMARY KEY,
    id_vacante            INT               NOT NULL
        CONSTRAINT FK_postulacion_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante),
    id_empleado           INT               NOT NULL
        CONSTRAINT FK_postulacion_empleado FOREIGN KEY REFERENCES dbo.empleado (id_empleado),
    id_cv                 INT               NOT NULL
        CONSTRAINT FK_postulacion_cv FOREIGN KEY REFERENCES dbo.cv (id_cv),
    id_estado_postulacion TINYINT           NOT NULL CONSTRAINT DF_postulacion_estado DEFAULT (1)
        CONSTRAINT FK_postulacion_estado FOREIGN KEY REFERENCES dbo.cat_estado_postulacion (id_estado_postulacion),
    fecha_postulacion     DATETIME2(0)      NOT NULL CONSTRAINT DF_postulacion_fecha DEFAULT (dbo.fn_ahora_cdmx()),
    fecha_cambio_estado   DATETIME2(0)      NOT NULL CONSTRAINT DF_postulacion_cambio DEFAULT (dbo.fn_ahora_cdmx()),
    cv_pdf                VARBINARY(MAX)    NOT NULL,   -- PDF del CV principal (datos binarios), en los documentos del empleador
    cv_pdf_generado_en    DATETIME2(0)      NOT NULL CONSTRAINT DF_postulacion_pdf DEFAULT (dbo.fn_ahora_cdmx()),
    CONSTRAINT UQ_postulacion UNIQUE (id_vacante, id_empleado)
);

CREATE TABLE dbo.postulacion_respuesta (
    id_respuesta   INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_postulacion_respuesta PRIMARY KEY,
    id_postulacion INT               NOT NULL
        CONSTRAINT FK_respuesta_postulacion FOREIGN KEY REFERENCES dbo.postulacion (id_postulacion) ON DELETE CASCADE,
    id_pregunta    INT               NOT NULL
        CONSTRAINT FK_respuesta_pregunta FOREIGN KEY REFERENCES dbo.vacante_pregunta (id_pregunta),
    id_opcion      INT               NULL
        CONSTRAINT FK_respuesta_opcion FOREIGN KEY REFERENCES dbo.pregunta_opcion (id_opcion),
    valor_texto    NVARCHAR(500)     NULL,
    CONSTRAINT CK_respuesta_valor CHECK (id_opcion IS NOT NULL OR valor_texto IS NOT NULL)
);

-- Copia de las habilidades del CV al momento de postularse (RF-052): editar el
-- CV después no cambia lo que ve el empleador. La llena trg_postulacion_insert.
CREATE TABLE dbo.postulacion_habilidad (
    id_postulacion INT           NOT NULL
        CONSTRAINT FK_post_habilidad_postulacion FOREIGN KEY REFERENCES dbo.postulacion (id_postulacion) ON DELETE CASCADE,
    id_habilidad   INT           NOT NULL
        CONSTRAINT FK_post_habilidad_habilidad FOREIGN KEY REFERENCES dbo.habilidad (id_habilidad),
    nivel          NVARCHAR(200) NULL,
    CONSTRAINT PK_postulacion_habilidad PRIMARY KEY (id_postulacion, id_habilidad)
);
GO

/* =====================================================================
   5. CONTRATACIONES E HISTORIALES
   ===================================================================== */

-- Contratación concluida: la empresa contrató al empleado (RF-053). Un empleador
-- puede tener varias contrataciones. La llena trg_postulacion_update.
CREATE TABLE dbo.contratacion (
    id_contratacion    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_contratacion PRIMARY KEY,
    id_postulacion     INT               NOT NULL CONSTRAINT UQ_contratacion_postulacion UNIQUE
        CONSTRAINT FK_contratacion_postulacion FOREIGN KEY REFERENCES dbo.postulacion (id_postulacion),
    id_vacante         INT               NOT NULL
        CONSTRAINT FK_contratacion_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante),
    id_empleador       INT               NOT NULL
        CONSTRAINT FK_contratacion_empleador FOREIGN KEY REFERENCES dbo.empleador (id_empleador),
    id_empresa         INT               NOT NULL
        CONSTRAINT FK_contratacion_empresa FOREIGN KEY REFERENCES dbo.empresa (id_empresa),
    id_empleado        INT               NOT NULL
        CONSTRAINT FK_contratacion_empleado FOREIGN KEY REFERENCES dbo.empleado (id_empleado),
    fecha_contratacion DATETIME2(0)      NOT NULL CONSTRAINT DF_contratacion_fecha DEFAULT (dbo.fn_ahora_cdmx())
);

CREATE TABLE dbo.vacante_historial_estado (
    id_historial       BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_vacante_historial PRIMARY KEY,
    id_vacante         INT                  NOT NULL
        CONSTRAINT FK_vac_historial_vacante FOREIGN KEY REFERENCES dbo.vacante (id_vacante),
    id_estado_anterior TINYINT              NULL
        CONSTRAINT FK_vac_historial_anterior FOREIGN KEY REFERENCES dbo.cat_estado_vacante (id_estado_vacante),
    id_estado_nuevo    TINYINT              NOT NULL
        CONSTRAINT FK_vac_historial_nuevo FOREIGN KEY REFERENCES dbo.cat_estado_vacante (id_estado_vacante),
    cambiado_en        DATETIME2(0)         NOT NULL CONSTRAINT DF_vac_historial_fecha DEFAULT (dbo.fn_ahora_cdmx()),
    cambiado_por       NVARCHAR(128)        NULL CONSTRAINT DF_vac_historial_por DEFAULT (SUSER_SNAME())
);

CREATE TABLE dbo.postulacion_historial_estado (
    id_historial       BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_postulacion_historial PRIMARY KEY,
    id_postulacion     INT                  NOT NULL
        CONSTRAINT FK_post_historial_postulacion FOREIGN KEY REFERENCES dbo.postulacion (id_postulacion),
    id_estado_anterior TINYINT              NULL
        CONSTRAINT FK_post_historial_anterior FOREIGN KEY REFERENCES dbo.cat_estado_postulacion (id_estado_postulacion),
    id_estado_nuevo    TINYINT              NOT NULL
        CONSTRAINT FK_post_historial_nuevo FOREIGN KEY REFERENCES dbo.cat_estado_postulacion (id_estado_postulacion),
    cambiado_en        DATETIME2(0)         NOT NULL CONSTRAINT DF_post_historial_fecha DEFAULT (dbo.fn_ahora_cdmx()),
    cambiado_por       NVARCHAR(128)        NULL CONSTRAINT DF_post_historial_por DEFAULT (SUSER_SNAME())
);
GO

/* =====================================================================
   6. ÍNDICES
   ===================================================================== */

-- Un solo CV principal por empleado (RF-045)
CREATE UNIQUE INDEX UX_cv_principal ON dbo.cv (id_empleado) WHERE es_principal = 1;

-- Un correo de verificación vigente se busca por usuario
CREATE INDEX IX_verificacion_usuario ON dbo.verificacion_correo (id_usuario);

CREATE INDEX IX_empleador_empresa    ON dbo.empleador (id_empresa);
CREATE INDEX IX_empleador_validacion ON dbo.empleador (id_estado_validacion);

-- Búsqueda y filtros de vacantes (RF-030, RF-031, RF-050)
CREATE INDEX IX_vacante_vigencia
    ON dbo.vacante (id_estado_vacante, fecha_limite)
    INCLUDE (id_modalidad, id_nivel_estudios_min, id_tiempo_contratacion, id_area, salario_min, salario_max);
CREATE INDEX IX_vacante_empleador ON dbo.vacante (id_empleador);
CREATE INDEX IX_vacante_puesto    ON dbo.vacante (puesto);

CREATE INDEX IX_vacante_habilidad_habilidad ON dbo.vacante_habilidad (id_habilidad);
CREATE INDEX IX_cv_habilidad_habilidad      ON dbo.cv_habilidad (id_habilidad);

-- Postulaciones por vacante (RF-034) y por empleado
CREATE INDEX IX_postulacion_vacante  ON dbo.postulacion (id_vacante, id_estado_postulacion);
CREATE INDEX IX_postulacion_empleado ON dbo.postulacion (id_empleado);

-- Respuestas del cuestionario: una por pregunta (texto) y una por opción elegida
CREATE UNIQUE INDEX UX_respuesta_texto
    ON dbo.postulacion_respuesta (id_postulacion, id_pregunta) WHERE id_opcion IS NULL;
CREATE UNIQUE INDEX UX_respuesta_opcion
    ON dbo.postulacion_respuesta (id_postulacion, id_pregunta, id_opcion) WHERE id_opcion IS NOT NULL;

-- Contrataciones por empleador y por empleado (RF-053)
CREATE INDEX IX_contratacion_empleador ON dbo.contratacion (id_empleador, fecha_contratacion);
CREATE INDEX IX_contratacion_empleado  ON dbo.contratacion (id_empleado);

CREATE INDEX IX_vac_historial_vacante  ON dbo.vacante_historial_estado (id_vacante);
CREATE INDEX IX_post_historial_postulacion ON dbo.postulacion_historial_estado (id_postulacion);
GO

-- Búsqueda por palabra clave en puesto y descripción (RF-050). Requiere el
-- componente Full-Text de SQL Server; si no está instalado se omite.
IF FULLTEXTSERVICEPROPERTY('IsFullTextInstalled') = 1
BEGIN
    EXEC (N'CREATE FULLTEXT CATALOG ft_bolsa_trabajo AS DEFAULT');
    EXEC (N'CREATE FULLTEXT INDEX ON dbo.vacante
                (puesto LANGUAGE 3082,
                 descripcion_puesto LANGUAGE 3082,
                 actividades LANGUAGE 3082,
                 requisitos LANGUAGE 3082)
            KEY INDEX PK_vacante ON ft_bolsa_trabajo
            WITH CHANGE_TRACKING AUTO');
END
ELSE
    PRINT N'Aviso: el componente Full-Text no está instalado; se omitió el índice de texto completo.';
GO

/* =====================================================================
   7. VISTAS Y FUNCIÓN
   ===================================================================== */

-- Vacantes visibles para cualquier persona (RF-013, RF-014, RF-016, RF-019).
-- Respeta los campos ocultos por el empleador.
CREATE OR ALTER VIEW dbo.vw_vacantes_vigentes
AS
SELECT
    v.id_vacante,
    v.puesto,
    a.nombre  AS area,
    v.experiencia_min_anios,
    ne.nombre AS nivel_estudios_min,
    CASE WHEN v.ocultar_nombre_empresa = 1 THEN NULL ELSE em.nombre_comercial END AS nombre_comercial,
    CASE WHEN v.ocultar_salario = 1 THEN NULL ELSE v.salario_min END AS salario_min,
    CASE WHEN v.ocultar_salario = 1 THEN NULL ELSE v.salario_max END AS salario_max,
    v.moneda,
    v.beneficios,
    v.comisiones,
    tc.nombre AS tiempo_contratacion,
    v.hora_entrada,
    v.hora_salida,
    v.dias_laborales,
    m.nombre  AS modalidad,
    v.ubicacion,
    v.codigo_postal,
    v.descripcion_puesto,
    v.actividades,
    v.requisitos,
    v.contacto_correo,
    v.contacto_telefono,
    v.duracion_proceso_dias,
    v.fecha_publicacion,
    v.fecha_limite
FROM dbo.vacante v
JOIN dbo.empleador e            ON e.id_empleador = v.id_empleador
JOIN dbo.empresa em             ON em.id_empresa = e.id_empresa
JOIN dbo.cat_area a             ON a.id_area = v.id_area
JOIN dbo.cat_nivel_estudios ne  ON ne.id_nivel_estudios = v.id_nivel_estudios_min
JOIN dbo.cat_tiempo_contratacion tc ON tc.id_tiempo_contratacion = v.id_tiempo_contratacion
JOIN dbo.cat_modalidad m        ON m.id_modalidad = v.id_modalidad
WHERE v.id_estado_vacante = 1
  AND v.fecha_limite >= dbo.fn_hoy_cdmx();
GO

-- Candidatos de cada vacante (RF-034, RF-035): primero el puesto, luego
-- habilidades técnicas y blandas con su nivel (copia guardada al postularse)
-- y la fecha en que se generó el PDF del CV (el PDF no se incluye en la vista).
CREATE OR ALTER VIEW dbo.vw_candidatos_vacante
AS
SELECT
    p.id_postulacion,
    p.id_vacante,
    v.puesto AS puesto_postulado,
    (SELECT STRING_AGG(CAST(h.nombre AS NVARCHAR(MAX)) + ISNULL(N' (' + ch.nivel + N')', N''), N', ')
            WITHIN GROUP (ORDER BY h.nombre)
       FROM dbo.postulacion_habilidad ch
       JOIN dbo.habilidad h ON h.id_habilidad = ch.id_habilidad
      WHERE ch.id_postulacion = p.id_postulacion AND h.id_tipo_habilidad = 2) AS habilidades_tecnicas,
    (SELECT STRING_AGG(CAST(h.nombre AS NVARCHAR(MAX)) + ISNULL(N' (' + ch.nivel + N')', N''), N', ')
            WITHIN GROUP (ORDER BY h.nombre)
       FROM dbo.postulacion_habilidad ch
       JOIN dbo.habilidad h ON h.id_habilidad = ch.id_habilidad
      WHERE ch.id_postulacion = p.id_postulacion AND h.id_tipo_habilidad = 1) AS habilidades_blandas,
    emp.nombre + N' ' + emp.apellido AS candidato,
    p.cv_pdf_generado_en,
    ep.nombre AS estado,
    p.fecha_postulacion
FROM dbo.postulacion p
JOIN dbo.vacante v  ON v.id_vacante = p.id_vacante
JOIN dbo.empleado emp ON emp.id_empleado = p.id_empleado
JOIN dbo.cat_estado_postulacion ep ON ep.id_estado_postulacion = p.id_estado_postulacion;
GO

-- Contrataciones registradas por empleador (RF-053, REP-003).
CREATE OR ALTER VIEW dbo.vw_contrataciones_empleador
AS
SELECT
    c.id_contratacion,
    c.id_empleador,
    em.nombre_comercial AS empresa,
    v.puesto,
    emp.nombre + N' ' + emp.apellido AS empleado,
    c.fecha_contratacion
FROM dbo.contratacion c
JOIN dbo.empresa em   ON em.id_empresa = c.id_empresa
JOIN dbo.vacante v    ON v.id_vacante = c.id_vacante
JOIN dbo.empleado emp ON emp.id_empleado = c.id_empleado;
GO

-- Vacantes similares (RF-018, RF-049): hasta 6 vacantes vigentes, ordenadas
-- por el número de criterios que cumplen.
CREATE OR ALTER FUNCTION dbo.fn_vacantes_similares (@id_vacante INT)
RETURNS TABLE
AS
RETURN
(
    SELECT TOP (6) x.id_vacante, x.puesto, x.criterios_cumplidos
    FROM (
        SELECT
            v2.id_vacante,
            v2.puesto,
            ( CASE WHEN v2.puesto = v1.puesto THEN 1 ELSE 0 END
            + CASE WHEN EXISTS (SELECT 1
                                  FROM dbo.vacante_habilidad a
                                  JOIN dbo.vacante_habilidad b ON b.id_habilidad = a.id_habilidad
                                  JOIN dbo.habilidad h ON h.id_habilidad = a.id_habilidad
                                 WHERE a.id_vacante = v1.id_vacante
                                   AND b.id_vacante = v2.id_vacante
                                   AND h.id_tipo_habilidad = 2) THEN 1 ELSE 0 END
            + CASE WHEN v2.id_modalidad = v1.id_modalidad THEN 1 ELSE 0 END
            + CASE WHEN v1.ocultar_salario = 0 AND v2.ocultar_salario = 0
                    AND v2.salario_min <= v1.salario_max
                    AND v2.salario_max >= v1.salario_min THEN 1 ELSE 0 END
            + CASE WHEN v2.id_nivel_estudios_min = v1.id_nivel_estudios_min
                    AND ABS(CAST(v2.experiencia_min_anios AS INT) - CAST(v1.experiencia_min_anios AS INT)) <= 1
                   THEN 1 ELSE 0 END
            + CASE WHEN v1.ubicacion IS NOT NULL AND v2.ubicacion = v1.ubicacion THEN 1 ELSE 0 END
            ) AS criterios_cumplidos
        FROM dbo.vacante v1
        JOIN dbo.vacante v2 ON v2.id_vacante <> v1.id_vacante
        WHERE v1.id_vacante = @id_vacante
          AND v2.id_estado_vacante = 1
          AND v2.fecha_limite >= dbo.fn_hoy_cdmx()
    ) AS x
    WHERE x.criterios_cumplidos > 0
    ORDER BY x.criterios_cumplidos DESC, x.id_vacante
);
GO

/* =====================================================================
   8. TRIGGERS (REGLAS DE NEGOCIO)
   Códigos de error: 50001-50099
   ===================================================================== */

-- Alta de vacante: solo empleadores validados (RN-001) y en estado Activa.
CREATE OR ALTER TRIGGER dbo.trg_vacante_insert
ON dbo.vacante
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 JOIN dbo.empleador e ON e.id_empleador = i.id_empleador
                WHERE e.id_estado_validacion <> 2)
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50001, N'El empleador no ha sido validado por un administrador (RN-001).', 1;
    END;

    IF EXISTS (SELECT 1 FROM inserted WHERE id_estado_vacante <> 1)
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50002, N'Toda vacante nueva debe iniciar en estado Activa.', 1;
    END;

    INSERT dbo.vacante_historial_estado (id_vacante, id_estado_anterior, id_estado_nuevo)
    SELECT id_vacante, NULL, id_estado_vacante FROM inserted;
END;
GO

-- Cambio de estado de vacante: una vacante finalizada no se reintegra y una
-- vencida no vuelve a activarse (RN-019); al finalizar, los postulados que
-- no fueron seleccionados pasan a Rechazado (RN-011).
CREATE OR ALTER TRIGGER dbo.trg_vacante_update
ON dbo.vacante
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(id_estado_vacante) RETURN;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 JOIN deleted d ON d.id_vacante = i.id_vacante
                WHERE d.id_estado_vacante <> i.id_estado_vacante
                  AND (d.id_estado_vacante = 3
                       OR (d.id_estado_vacante = 2 AND i.id_estado_vacante = 1)))
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50003, N'Una vacante vencida o finalizada no puede reactivarse ni reintegrarse (RN-019).', 1;
    END;

    INSERT dbo.vacante_historial_estado (id_vacante, id_estado_anterior, id_estado_nuevo)
    SELECT i.id_vacante, d.id_estado_vacante, i.id_estado_vacante
      FROM inserted i
      JOIN deleted d ON d.id_vacante = i.id_vacante
     WHERE d.id_estado_vacante <> i.id_estado_vacante;

    UPDATE p
       SET id_estado_postulacion = 3,
           fecha_cambio_estado   = dbo.fn_ahora_cdmx()
      FROM dbo.postulacion p
      JOIN inserted i ON i.id_vacante = p.id_vacante
      JOIN deleted d  ON d.id_vacante = i.id_vacante
     WHERE i.id_estado_vacante = 3
       AND d.id_estado_vacante <> 3
       AND p.id_estado_postulacion = 1;
END;
GO

-- Alta de postulación: vacante vigente (RN-004), cuenta verificada (RN-002)
-- y envío del CV principal del propio empleado (RF-045). Copia las habilidades
-- del CV a postulacion_habilidad (RF-052). La aplicación genera antes el PDF
-- del CV y lo manda como datos binarios en cv_pdf.
CREATE OR ALTER TRIGGER dbo.trg_postulacion_insert
ON dbo.postulacion
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 JOIN dbo.vacante v ON v.id_vacante = i.id_vacante
                WHERE v.id_estado_vacante <> 1
                   OR v.fecha_limite < dbo.fn_hoy_cdmx())
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50010, N'La vacante ya no acepta postulaciones (RN-004).', 1;
    END;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 JOIN dbo.empleado e ON e.id_empleado = i.id_empleado
                 JOIN dbo.usuario u  ON u.id_usuario = e.id_usuario
                WHERE e.cuenta_verificada = 0 OR u.activo = 0)
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50011, N'Solo las cuentas registradas y verificadas pueden postularse (RN-002).', 1;
    END;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 LEFT JOIN dbo.cv c ON c.id_cv = i.id_cv
                                   AND c.id_empleado = i.id_empleado
                                   AND c.es_principal = 1
                WHERE c.id_cv IS NULL)
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50012, N'La postulación debe enviar el CV principal del empleado.', 1;
    END;

    IF EXISTS (SELECT 1 FROM inserted WHERE id_estado_postulacion <> 1)
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50013, N'Toda postulación nueva debe iniciar en estado Postulado.', 1;
    END;

    INSERT dbo.postulacion_habilidad (id_postulacion, id_habilidad, nivel)
    SELECT i.id_postulacion, ch.id_habilidad, ch.nivel
      FROM inserted i
      JOIN dbo.cv_habilidad ch ON ch.id_cv = i.id_cv;

    INSERT dbo.postulacion_historial_estado (id_postulacion, id_estado_anterior, id_estado_nuevo)
    SELECT id_postulacion, NULL, id_estado_postulacion FROM inserted;
END;
GO

-- Cambio de estado de postulación: el rechazo, la baja y la contratación son
-- definitivos (RN-016, RN-020, RNF-013); solo En proceso puede pasar a
-- Contratado y, al contratar, se registra la contratación (RF-053).
CREATE OR ALTER TRIGGER dbo.trg_postulacion_update
ON dbo.postulacion
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(id_estado_postulacion) RETURN;

    IF EXISTS (SELECT 1
                 FROM inserted i
                 JOIN deleted d ON d.id_postulacion = i.id_postulacion
                WHERE d.id_estado_postulacion <> i.id_estado_postulacion
                  AND (d.id_estado_postulacion IN (3, 4, 5)
                       OR (d.id_estado_postulacion = 2 AND i.id_estado_postulacion = 1)
                       OR (i.id_estado_postulacion = 5 AND d.id_estado_postulacion <> 2)))
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 50020, N'Transición no permitida: una postulación rechazada, dada de baja o contratada no cambia, y solo En proceso puede pasar a Contratado (RN-016, RN-020).', 1;
    END;

    INSERT dbo.postulacion_historial_estado (id_postulacion, id_estado_anterior, id_estado_nuevo)
    SELECT i.id_postulacion, d.id_estado_postulacion, i.id_estado_postulacion
      FROM inserted i
      JOIN deleted d ON d.id_postulacion = i.id_postulacion
     WHERE d.id_estado_postulacion <> i.id_estado_postulacion;

    INSERT dbo.contratacion (id_postulacion, id_vacante, id_empleador, id_empresa, id_empleado)
    SELECT i.id_postulacion, i.id_vacante, v.id_empleador, e.id_empresa, i.id_empleado
      FROM inserted i
      JOIN deleted d ON d.id_postulacion = i.id_postulacion
      JOIN dbo.vacante v ON v.id_vacante = i.id_vacante
      JOIN dbo.empleador e ON e.id_empleador = v.id_empleador
     WHERE i.id_estado_postulacion = 5
       AND d.id_estado_postulacion <> 5;

    UPDATE p
       SET fecha_cambio_estado = dbo.fn_ahora_cdmx()
      FROM dbo.postulacion p
      JOIN inserted i ON i.id_postulacion = p.id_postulacion
      JOIN deleted d  ON d.id_postulacion = i.id_postulacion
     WHERE d.id_estado_postulacion <> i.id_estado_postulacion;
END;
GO

/* =====================================================================
   9. PROCEDIMIENTOS ALMACENADOS
   ===================================================================== */

-- Validación manual del empleador por un administrador (RF-040).
CREATE OR ALTER PROCEDURE dbo.sp_validar_empleador
    @id_empleador     INT,
    @id_usuario_admin INT,
    @aprobar          BIT,
    @motivo_rechazo   NVARCHAR(300) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM dbo.usuario
                    WHERE id_usuario = @id_usuario_admin AND id_rol = 3 AND activo = 1)
    BEGIN
        THROW 50030, N'Solo un administrador activo puede validar empleadores (RF-040).', 1;
    END;

    IF @aprobar = 0 AND @motivo_rechazo IS NULL
    BEGIN
        THROW 50031, N'Debe indicarse el motivo del rechazo.', 1;
    END;

    UPDATE dbo.empleador
       SET id_estado_validacion = CASE WHEN @aprobar = 1 THEN 2 ELSE 3 END,
           id_usuario_validador = @id_usuario_admin,
           fecha_validacion     = dbo.fn_ahora_cdmx(),
           motivo_rechazo       = CASE WHEN @aprobar = 1 THEN NULL ELSE @motivo_rechazo END
     WHERE id_empleador = @id_empleador;
END;
GO

-- Verificación de la cuenta del empleado con el enlace enviado por correo (RF-006).
CREATE OR ALTER PROCEDURE dbo.sp_verificar_cuenta
    @token_hash CHAR(64)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @id_usuario INT;

    SELECT @id_usuario = id_usuario
      FROM dbo.verificacion_correo
     WHERE token_hash = @token_hash
       AND usado_en IS NULL
       AND expira_en >= dbo.fn_ahora_cdmx();

    IF @id_usuario IS NULL
    BEGIN
        THROW 50040, N'El enlace de verificación no es válido o ya expiró.', 1;
    END;

    BEGIN TRANSACTION;
        UPDATE dbo.verificacion_correo
           SET usado_en = dbo.fn_ahora_cdmx()
         WHERE token_hash = @token_hash;

        UPDATE dbo.empleado
           SET cuenta_verificada  = 1,
               fecha_verificacion = dbo.fn_ahora_cdmx()
         WHERE id_usuario = @id_usuario;
    COMMIT TRANSACTION;
END;
GO

-- Finalización de una vacante por decisión del empleador (RF-020, RF-021).
CREATE OR ALTER PROCEDURE dbo.sp_finalizar_vacante
    @id_vacante INT
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM dbo.vacante
                    WHERE id_vacante = @id_vacante AND id_estado_vacante IN (1, 2))
    BEGIN
        THROW 50050, N'La vacante no existe o ya está finalizada.', 1;
    END;

    UPDATE dbo.vacante
       SET id_estado_vacante = 3,
           fecha_finalizacion = dbo.fn_ahora_cdmx(),
           actualizado_en     = dbo.fn_ahora_cdmx()
     WHERE id_vacante = @id_vacante;
END;
GO

-- Marca como Vencidas las vacantes cuya fecha límite ya pasó (RF-016).
-- Programar a diario con SQL Server Agent.
CREATE OR ALTER PROCEDURE dbo.sp_marcar_vacantes_vencidas
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.vacante
       SET id_estado_vacante = 2,
           actualizado_en    = dbo.fn_ahora_cdmx()
     WHERE id_estado_vacante = 1
       AND fecha_limite < dbo.fn_hoy_cdmx();
END;
GO

PRINT N'Base de datos BolsaTrabajo creada correctamente.';
GO

/* =====================================================================
   REINICIO (solo desarrollo) - Descomentar para eliminar la base de datos
   =====================================================================
USE master;
GO
IF DB_ID(N'BolsaTrabajo') IS NOT NULL
BEGIN
    ALTER DATABASE BolsaTrabajo SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE BolsaTrabajo;
END;
GO
*/


/* =====================================================================
   DATOS DE PRUEBA (solo desarrollo y demostración)

   Contraseña de TODAS las cuentas de prueba: Prueba123!
   (hash BCrypt, el mismo formato que usa Spring Security)

   Cuentas:
     Administrador : admin.prueba@bolsatrabajo.test
     Empleadores   : rh@techsolutions.test            (validado)
                     contratacion@grupologistico.test (validado)
                     reclutamiento@saludintegral.test (pendiente de validar)
     Empleados     : ana.martinez@correo.test         (verificada)
                     luis.hernandez@correo.test       (verificada)
                     sofia.ramirez@correo.test        (verificada)
                     diego.torres@correo.test         (verificada)
                     carla.mendoza@correo.test        (sin verificar)

   Contenido: 3 empresas, 8 vacantes activas con habilidades, idiomas,
   fases y cuestionario, CV completos y 6 postulaciones en distintos
   estados (Postulado, En proceso, Contratado, Rechazado, Dado de baja).

   Si los datos ya existen, la carga se omite. Todo se inserta dentro
   de una transacción: si algo falla, no queda nada a medias.
   ===================================================================== */

USE BolsaTrabajo;
GO

IF EXISTS (SELECT 1 FROM dbo.usuario WHERE correo = N'admin.prueba@bolsatrabajo.test')
BEGIN
    PRINT N'Los datos de prueba ya existen; se omite la carga.';
    SET NOEXEC ON;
END;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;

BEGIN TRANSACTION;

DECLARE @hash  VARCHAR(255) = '$2a$10$Q2hhbWJhQm9sc2FUcmFiYOVoN7pzZe/c97DbKMKMExPnPRKFB2XtS';
DECLARE @ahora DATETIME2(0) = dbo.fn_ahora_cdmx();
DECLARE @hoy   DATE         = dbo.fn_hoy_cdmx();

-- PDF de una página que se usa como CV enviado en las postulaciones
DECLARE @pdf VARBINARY(MAX) = 0x255044462D312E340A312030206F626A0A3C3C202F54797065202F436174616C6F67202F5061676573203220302052203E3E0A656E646F626A0A322030206F626A0A3C3C202F54797065202F5061676573202F4B696473205B33203020525D202F436F756E742031203E3E0A656E646F626A0A332030206F626A0A3C3C202F54797065202F50616765202F506172656E74203220302052202F4D65646961426F78205B30203020363132203739325D202F436F6E74656E7473203420302052202F5265736F7572636573203C3C202F466F6E74203C3C202F4631203520302052203E3E203E3E203E3E0A656E646F626A0A342030206F626A0A3C3C202F4C656E67746820313334203E3E0A73747265616D0A4254202F4631203138205466203732203732302054642028437572726963756C756D206465207072756562612920546A2030202D3238205464202F46312031322054662028426F6C73612064652054726162616A6F202D20646F63756D656E746F2067656E657261646F2070617261206461746F73206465207072756562612920546A2045540A656E6473747265616D0A656E646F626A0A352030206F626A0A3C3C202F54797065202F466F6E74202F53756274797065202F5479706531202F42617365466F6E74202F48656C766574696361203E3E0A656E646F626A0A787265660A3020360A303030303030303030302036353533352066200A30303030303030303039203030303030206E200A30303030303030303538203030303030206E200A30303030303030313135203030303030206E200A30303030303030323431203030303030206E200A30303030303030343236203030303030206E200A747261696C65720A3C3C202F53697A652036202F526F6F74203120302052203E3E0A7374617274787265660A3439360A2525454F460A;

/* ---------- Catálogos que se usan abajo ---------- */
DECLARE @mx     INT = (SELECT id_pais FROM dbo.cat_pais WHERE nombre = N'México');
DECLARE @r601   INT = (SELECT id_regimen_fiscal FROM dbo.cat_regimen_fiscal WHERE clave = '601');
DECLARE @r603   INT = (SELECT id_regimen_fiscal FROM dbo.cat_regimen_fiscal WHERE clave = '603');

DECLARE @a_ti     INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Tecnologías de la información');
DECLARE @a_admin  INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Administración y finanzas');
DECLARE @a_ventas INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Ventas y mercadotecnia');
DECLARE @a_rh     INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Recursos humanos');
DECLARE @a_log    INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Operaciones y logística');
DECLARE @a_atc    INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Atención a clientes');
DECLARE @a_dis    INT = (SELECT id_area FROM dbo.cat_area WHERE nombre = N'Diseño y creatividad');

DECLARE @i_es INT = (SELECT id_idioma FROM dbo.cat_idioma WHERE nombre = N'Español');
DECLARE @i_en INT = (SELECT id_idioma FROM dbo.cat_idioma WHERE nombre = N'Inglés');
DECLARE @i_fr INT = (SELECT id_idioma FROM dbo.cat_idioma WHERE nombre = N'Francés');

/* =====================================================================
   USUARIOS
   ===================================================================== */
INSERT dbo.usuario (correo, contrasena_hash, id_rol) VALUES
    (N'admin.prueba@bolsatrabajo.test',   @hash, 3),
    (N'rh@techsolutions.test',            @hash, 2),
    (N'contratacion@grupologistico.test', @hash, 2),
    (N'reclutamiento@saludintegral.test', @hash, 2),
    (N'ana.martinez@correo.test',         @hash, 1),
    (N'luis.hernandez@correo.test',       @hash, 1),
    (N'sofia.ramirez@correo.test',        @hash, 1),
    (N'diego.torres@correo.test',         @hash, 1),
    (N'carla.mendoza@correo.test',        @hash, 1);

DECLARE @u_admin INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'admin.prueba@bolsatrabajo.test');
DECLARE @u_tech  INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'rh@techsolutions.test');
DECLARE @u_glb   INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'contratacion@grupologistico.test');
DECLARE @u_csi   INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'reclutamiento@saludintegral.test');
DECLARE @u_ana   INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'ana.martinez@correo.test');
DECLARE @u_luis  INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'luis.hernandez@correo.test');
DECLARE @u_sofia INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'sofia.ramirez@correo.test');
DECLARE @u_diego INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'diego.torres@correo.test');
DECLARE @u_carla INT = (SELECT id_usuario FROM dbo.usuario WHERE correo = N'carla.mendoza@correo.test');

/* =====================================================================
   EMPRESAS Y EMPLEADORES
   ===================================================================== */
INSERT dbo.empresa (rfc, id_pais, nombre_comercial, id_regimen_fiscal, razon_social,
                    codigo_postal, correo_contacto, telefono_contacto) VALUES
    ('TSM150312AB1', @mx, N'TechSolutions México',        @r601, N'TechSolutions México, S.A. de C.V.',
     '06600', N'contacto@techsolutions.test',    '5555123456'),
    ('GLB180725KJ3', @mx, N'Grupo Logístico del Bajío',   @r601, N'Grupo Logístico del Bajío, S.A.P.I. de C.V.',
     '37000', N'contacto@grupologistico.test',   '4777123456'),
    ('CSI200110PQ7', @mx, N'Clínica Salud Integral',      @r603, N'Fundación Salud Integral, A.C.',
     '44100', N'contacto@saludintegral.test',    '3336123456');

DECLARE @e_tech INT = (SELECT id_empresa FROM dbo.empresa WHERE rfc = 'TSM150312AB1');
DECLARE @e_glb  INT = (SELECT id_empresa FROM dbo.empresa WHERE rfc = 'GLB180725KJ3');
DECLARE @e_csi  INT = (SELECT id_empresa FROM dbo.empresa WHERE rfc = 'CSI200110PQ7');

INSERT dbo.empleador (id_usuario, id_empresa, nombre, telefono,
                      id_estado_validacion, id_usuario_validador, fecha_validacion) VALUES
    (@u_tech, @e_tech, N'Mariana López Ríos',    '5551112233', 2, @u_admin, @ahora),
    (@u_glb,  @e_glb,  N'Jorge Castillo Vega',   '4771234567', 2, @u_admin, @ahora),
    (@u_csi,  @e_csi,  N'Patricia Núñez Ortega', '3331234567', 1, NULL,     NULL);

DECLARE @emp_tech INT = (SELECT id_empleador FROM dbo.empleador WHERE id_usuario = @u_tech);
DECLARE @emp_glb  INT = (SELECT id_empleador FROM dbo.empleador WHERE id_usuario = @u_glb);

/* =====================================================================
   EMPLEADOS
   ===================================================================== */
INSERT dbo.empleado (id_usuario, nombre, apellido, telefono, codigo_postal, ubicacion,
                     cuenta_verificada, fecha_verificacion) VALUES
    (@u_ana,   N'Ana',   N'Martínez Flores',  '5559876543', '03100', N'Benito Juárez, Ciudad de México',     1, @ahora),
    (@u_luis,  N'Luis',  N'Hernández Pérez',  '5552223344', '07300', N'Gustavo A. Madero, Ciudad de México', 1, @ahora),
    (@u_sofia, N'Sofía', N'Ramírez Aguilar',  '4779988776', '37150', N'León, Guanajuato',                    1, @ahora),
    (@u_diego, N'Diego', N'Torres Sánchez',   '3335556677', '44600', N'Guadalajara, Jalisco',                1, @ahora),
    (@u_carla, N'Carla', N'Mendoza Ruiz',     '2221234567', '72000', N'Puebla, Puebla',                      0, NULL);

DECLARE @emp_ana   INT = (SELECT id_empleado FROM dbo.empleado WHERE id_usuario = @u_ana);
DECLARE @emp_luis  INT = (SELECT id_empleado FROM dbo.empleado WHERE id_usuario = @u_luis);
DECLARE @emp_sofia INT = (SELECT id_empleado FROM dbo.empleado WHERE id_usuario = @u_sofia);
DECLARE @emp_diego INT = (SELECT id_empleado FROM dbo.empleado WHERE id_usuario = @u_diego);
DECLARE @emp_carla INT = (SELECT id_empleado FROM dbo.empleado WHERE id_usuario = @u_carla);

/* =====================================================================
   CV
   ===================================================================== */
INSERT dbo.cv (id_empleado, nombre_cv, es_principal, puesto_buscado, sueldo_buscado, id_area_buscada) VALUES
    (@emp_ana,   N'Desarrolladora web',      1, N'Desarrolladora Full Stack',  35000, @a_ti),
    (@emp_ana,   N'Analista de datos',       0, N'Analista de datos',          30000, @a_ti),
    (@emp_luis,  N'Soporte técnico',         1, N'Técnico de soporte',         18000, @a_ti),
    (@emp_sofia, N'Logística',               1, N'Coordinadora de logística',  27000, @a_log),
    (@emp_diego, N'Ventas',                  1, N'Ejecutivo de ventas',        16000, @a_ventas),
    (@emp_carla, N'Atención a clientes',     1, N'Asesora de atención a clientes', 13000, @a_atc);

DECLARE @cv_ana    INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_ana   AND es_principal = 1);
DECLARE @cv_ana2   INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_ana   AND es_principal = 0);
DECLARE @cv_luis   INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_luis  AND es_principal = 1);
DECLARE @cv_sofia  INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_sofia AND es_principal = 1);
DECLARE @cv_diego  INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_diego AND es_principal = 1);
DECLARE @cv_carla  INT = (SELECT id_cv FROM dbo.cv WHERE id_empleado = @emp_carla AND es_principal = 1);

INSERT dbo.formacion_academica (id_cv, id_nivel_estudios, carrera, lugar_estudio, fecha_inicio, fecha_fin) VALUES
    (@cv_ana,   5, N'Ingeniería en Sistemas Computacionales', N'Instituto Politécnico Nacional',            '2016-08-01', '2020-12-15'),
    (@cv_ana2,  5, N'Ingeniería en Sistemas Computacionales', N'Instituto Politécnico Nacional',            '2016-08-01', '2020-12-15'),
    (@cv_luis,  4, N'Técnico en Informática',                 N'CONALEP Gustavo A. Madero',                 '2017-08-01', '2020-07-01'),
    (@cv_sofia, 5, N'Licenciatura en Comercio Internacional', N'Universidad de Guanajuato',                 '2013-08-01', '2017-06-30'),
    (@cv_diego, 3, NULL,                                      N'Preparatoria Regional de Guadalajara',      '2015-08-01', '2018-06-30'),
    (@cv_carla, 3, NULL,                                      N'Bachillerato General Oficial de Puebla',    '2018-08-01', '2021-06-30');

INSERT dbo.experiencia_laboral (id_cv, puesto, empresa, fecha_inicio, fecha_fin, logros, actividades) VALUES
    (@cv_ana,   N'Desarrolladora Java Jr.',     N'Softnet Consultores', '2021-02-01', '2023-05-31',
     N'Migré un sistema de facturación a Spring Boot y reduje el tiempo de respuesta en 40 %.',
     N'Desarrollo de API REST, pruebas unitarias con JUnit y mantenimiento de bases de datos SQL Server.'),
    (@cv_ana,   N'Desarrolladora Full Stack',   N'Innova Digital',      '2023-06-01', NULL,
     N'Lideré el desarrollo del portal de clientes en React.',
     N'Desarrollo de interfaces en React y TypeScript, integración con servicios en Java y despliegue con Docker.'),
    (@cv_ana2,  N'Analista de información',     N'Innova Digital',      '2023-06-01', NULL,
     N'Automaticé reportes semanales que antes se hacían a mano.',
     N'Consultas SQL, tableros de indicadores y limpieza de datos con Python.'),
    (@cv_luis,  N'Auxiliar de soporte técnico', N'Papelería y Cómputo Lindavista', '2020-09-01', '2024-03-31',
     N'Atendí más de 30 equipos al mes con un 95 % de casos resueltos al primer contacto.',
     N'Instalación de equipos, configuración de redes y atención a usuarios.'),
    (@cv_sofia, N'Analista de logística',       N'Transportes del Centro', '2017-09-01', '2021-01-31',
     N'Reduje los costos de flete en 12 % al rediseñar rutas.',
     N'Planeación de rutas, control de inventarios y seguimiento de embarques.'),
    (@cv_sofia, N'Supervisora de almacén',      N'Distribuidora León',  '2021-02-01', NULL,
     N'Implementé el conteo cíclico de inventario.',
     N'Supervisión de 15 personas, recepción y surtido de pedidos, manejo de SAP.'),
    (@cv_diego, N'Vendedor de piso',            N'Electrónica Occidente', '2019-01-15', NULL,
     N'Vendedor del mes en 6 ocasiones durante 2024.',
     N'Atención a clientes, seguimiento de ventas y manejo de caja.'),
    (@cv_carla, N'Cajera',                      N'Supermercados del Valle', '2021-08-01', '2024-10-31',
     N'Reconocimiento por puntualidad y servicio al cliente.',
     N'Cobro en caja, atención de devoluciones y orientación a clientes.');

INSERT dbo.certificado (id_cv, tipo, nombre, institucion, fecha_obtencion) VALUES
    (@cv_ana,   'Certificado', N'Oracle Certified Associate, Java SE', N'Oracle',                   '2022-04-20'),
    (@cv_luis,  'Certificado', N'CCNA: Introducción a redes',          N'Cisco Networking Academy', '2023-02-10'),
    (@cv_sofia, 'Diplomado',   N'Diplomado en Cadena de Suministro',   N'Tecnológico de Monterrey', '2020-11-30');

INSERT dbo.cv_idioma (id_cv, id_idioma, id_nivel_idioma) VALUES
    (@cv_ana,   @i_es, 4), (@cv_ana,   @i_en, 3),
    (@cv_ana2,  @i_es, 4), (@cv_ana2,  @i_en, 3),
    (@cv_luis,  @i_es, 4), (@cv_luis,  @i_en, 1),
    (@cv_sofia, @i_es, 4), (@cv_sofia, @i_en, 2), (@cv_sofia, @i_fr, 1),
    (@cv_diego, @i_es, 4),
    (@cv_carla, @i_es, 4), (@cv_carla, @i_en, 1);

INSERT dbo.cv_habilidad (id_cv, id_habilidad, nivel)
SELECT x.id_cv, h.id_habilidad, x.nivel
  FROM (VALUES
        (@cv_ana,   N'Java',                     N'Avanzado, 4 años'),
        (@cv_ana,   N'Spring Boot',              N'Avanzado'),
        (@cv_ana,   N'React',                    N'Intermedio'),
        (@cv_ana,   N'TypeScript',               N'Intermedio'),
        (@cv_ana,   N'SQL',                      N'Avanzado'),
        (@cv_ana,   N'Git',                      N'Avanzado'),
        (@cv_ana,   N'Docker',                   N'Básico'),
        (@cv_ana,   N'Trabajo en equipo',        NULL),
        (@cv_ana,   N'Resolución de problemas',  NULL),
        (@cv_ana2,  N'SQL',                      N'Avanzado'),
        (@cv_ana2,  N'Python',                   N'Intermedio'),
        (@cv_ana2,  N'Análisis de datos',        N'Intermedio'),
        (@cv_ana2,  N'Excel avanzado',           N'Avanzado'),
        (@cv_luis,  N'Redes y soporte técnico',  N'Avanzado'),
        (@cv_luis,  N'SQL',                      N'Básico'),
        (@cv_luis,  N'Comunicación',             NULL),
        (@cv_luis,  N'Atención al cliente',      NULL),
        (@cv_sofia, N'Manejo de inventarios',    N'Avanzado'),
        (@cv_sofia, N'Excel avanzado',           N'Avanzado'),
        (@cv_sofia, N'Gestión de proyectos',     N'Intermedio'),
        (@cv_sofia, N'Liderazgo',                NULL),
        (@cv_sofia, N'Negociación',              NULL),
        (@cv_diego, N'Ventas',                   N'Intermedio, 5 años'),
        (@cv_diego, N'Negociación',              NULL),
        (@cv_diego, N'Orientación a resultados', NULL),
        (@cv_carla, N'Atención al cliente',      NULL),
        (@cv_carla, N'Empatía',                  NULL),
        (@cv_carla, N'Excel avanzado',           N'Básico')
       ) AS x (id_cv, nombre, nivel)
  JOIN dbo.habilidad h ON h.nombre = x.nombre;

/* =====================================================================
   VACANTES (se insertan una por una para tomar su id)
   ===================================================================== */
DECLARE @v1 INT, @v2 INT, @v3 INT, @v4 INT, @v5 INT, @v6 INT, @v7 INT, @v8 INT;

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_tech, N'Desarrollador Full Stack Java y React', @a_ti, 2, 5,
    30000, 45000, N'Prestaciones de ley, seguro de gastos médicos mayores, vales de despensa y 12 días de vacaciones.', NULL, 1,
    '09:00', '18:00', N'Lunes a viernes', 2, N'Ciudad de México', '06600',
    N'Buscamos una persona desarrolladora para crear y mantener aplicaciones web de nuestros clientes del sector financiero.',
    N'Desarrollar API REST con Spring Boot; construir interfaces en React; participar en revisiones de código; escribir pruebas automatizadas.',
    N'Licenciatura en Sistemas o afín; 2 años de experiencia con Java y React; manejo de Git; inglés intermedio.',
    N'rh@techsolutions.test', '5551112233',
    30, 0, 0, DATEADD(DAY, 30, @hoy));
SET @v1 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_tech, N'Técnico de soporte', @a_ti, 1, 4,
    15000, 20000, N'Prestaciones de ley y capacitación continua.', NULL, 1,
    '08:00', '17:00', N'Lunes a viernes', 1, N'Ciudad de México', '06600',
    N'Atención de incidencias de equipo de cómputo y redes para el personal de la oficina.',
    N'Instalar y configurar equipos; dar soporte a usuarios; mantener el inventario de equipo; documentar incidencias.',
    N'Técnico o TSU en Informática; 1 año de experiencia en soporte; conocimientos básicos de redes.',
    N'rh@techsolutions.test', '5551112233',
    21, 0, 0, DATEADD(DAY, 20, @hoy));
SET @v2 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_tech, N'Analista de datos', @a_ti, 1, 5,
    25000, 32000, N'Prestaciones superiores a las de ley y bono anual por desempeño.', NULL, 1,
    '09:00', '18:00', N'Lunes a viernes', 3, NULL, NULL,
    N'Analizar la información de ventas y operación para apoyar la toma de decisiones de la dirección.',
    N'Construir consultas SQL; preparar tableros de indicadores; limpiar y validar datos; presentar hallazgos.',
    N'Licenciatura en Actuaría, Sistemas o afín; SQL avanzado; Python intermedio; inglés avanzado.',
    N'rh@techsolutions.test', '5551112233',
    30, 0, 0, DATEADD(DAY, 45, @hoy));
SET @v3 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_tech, N'Diseñador UX/UI', @a_dis, 2, 5,
    22000, 30000, N'Prestaciones de ley y horario flexible.', NULL, 3,
    '10:00', '18:00', N'Lunes a viernes', 3, NULL, NULL,
    N'Diseñar la experiencia de usuario de aplicaciones web y móviles para un proyecto de seis meses.',
    N'Realizar entrevistas con usuarios; crear prototipos; diseñar interfaces; trabajar con el equipo de desarrollo.',
    N'Licenciatura en Diseño o afín; portafolio con proyectos de UX/UI; manejo de herramientas de prototipado.',
    N'rh@techsolutions.test', '5551112233',
    25, 1, 0, DATEADD(DAY, 25, @hoy));
SET @v4 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_glb, N'Coordinador de logística', @a_log, 3, 5,
    25000, 30000, N'Prestaciones de ley, fondo de ahorro y comedor.', NULL, 1,
    '08:00', '17:00', N'Lunes a viernes', 1, N'León, Guanajuato', '37000',
    N'Coordinar la operación del centro de distribución y la salida de embarques a todo el país.',
    N'Planear rutas de entrega; supervisar al personal de almacén; controlar inventarios; dar seguimiento a indicadores.',
    N'Licenciatura en Logística, Comercio Internacional o afín; 3 años de experiencia; manejo de SAP o similar.',
    N'contratacion@grupologistico.test', '4771234567',
    30, 0, 0, DATEADD(DAY, 30, @hoy));
SET @v5 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_glb, N'Ejecutivo de ventas', @a_ventas, 1, 3,
    12000, 15000, N'Prestaciones de ley y apoyo para transporte.', N'5 % sobre las ventas cerradas cada mes.', 1,
    '09:00', '18:00', N'Lunes a viernes', 1, N'León, Guanajuato', '37000',
    N'Ofrecer los servicios de transporte y almacenaje de la empresa a nuevos clientes de la región.',
    N'Prospectar clientes; dar seguimiento a cotizaciones; cerrar ventas; mantener la cartera de clientes.',
    N'Bachillerato terminado; 1 año de experiencia en ventas; facilidad de palabra.',
    N'contratacion@grupologistico.test', '4771234567',
    15, 0, 1, DATEADD(DAY, 15, @hoy));
SET @v6 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_glb, N'Auxiliar administrativo', @a_admin, 0, 3,
    10000, 12000, N'Prestaciones de ley.', NULL, 2,
    '08:00', '14:00', N'Lunes a sábado', 1, N'León, Guanajuato', '37000',
    N'Apoyar al área de administración con la captura de facturas y el archivo de documentos.',
    N'Capturar facturas; archivar documentos; atender llamadas; apoyar en trámites bancarios.',
    N'Bachillerato terminado; manejo de Excel; no se requiere experiencia.',
    N'contratacion@grupologistico.test', '4771234567',
    10, 0, 0, DATEADD(DAY, 10, @hoy));
SET @v7 = SCOPE_IDENTITY();

INSERT dbo.vacante (id_empleador, puesto, id_area, experiencia_min_anios, id_nivel_estudios_min,
    salario_min, salario_max, beneficios, comisiones, id_tiempo_contratacion,
    hora_entrada, hora_salida, dias_laborales, id_modalidad, ubicacion, codigo_postal,
    descripcion_puesto, actividades, requisitos, contacto_correo, contacto_telefono,
    duracion_proceso_dias, ocultar_nombre_empresa, ocultar_salario, fecha_limite)
VALUES (@emp_glb, N'Practicante de recursos humanos', @a_rh, 0, 5,
    6000, 8000, N'Apoyo económico, constancia de prácticas y posibilidad de contratación.', NULL, 5,
    '09:00', '14:00', N'Lunes a viernes', 2, N'León, Guanajuato', '37000',
    N'Apoyar al equipo de recursos humanos en el reclutamiento y la integración de personal.',
    N'Publicar vacantes; filtrar candidatos; agendar entrevistas; apoyar en la integración de expedientes.',
    N'Estudiante de los últimos semestres de Psicología, Administración o afín.',
    N'contratacion@grupologistico.test', '4771234567',
    20, 0, 0, DATEADD(DAY, 40, @hoy));
SET @v8 = SCOPE_IDENTITY();

/* ---------- Habilidades e idiomas de las vacantes ---------- */
INSERT dbo.vacante_habilidad (id_vacante, id_habilidad, nivel)
SELECT x.id_vacante, h.id_habilidad, x.nivel
  FROM (VALUES
        (@v1, N'Java',                     N'Avanzado'),
        (@v1, N'Spring Boot',              N'Intermedio'),
        (@v1, N'React',                    N'Intermedio'),
        (@v1, N'SQL',                      N'Intermedio'),
        (@v1, N'Git',                      N'Intermedio'),
        (@v1, N'Trabajo en equipo',        NULL),
        (@v2, N'Redes y soporte técnico',  N'Intermedio'),
        (@v2, N'Atención al cliente',      NULL),
        (@v2, N'Comunicación',             NULL),
        (@v3, N'SQL',                      N'Avanzado'),
        (@v3, N'Python',                   N'Intermedio'),
        (@v3, N'Análisis de datos',        N'Intermedio'),
        (@v3, N'Pensamiento crítico',      NULL),
        (@v4, N'Diseño gráfico',           N'Avanzado'),
        (@v4, N'HTML y CSS',               N'Básico'),
        (@v4, N'Creatividad',              NULL),
        (@v4, N'Empatía',                  NULL),
        (@v5, N'Manejo de inventarios',    N'Avanzado'),
        (@v5, N'Excel avanzado',           N'Intermedio'),
        (@v5, N'Liderazgo',                NULL),
        (@v6, N'Ventas',                   N'Intermedio'),
        (@v6, N'Negociación',              NULL),
        (@v6, N'Orientación a resultados', NULL),
        (@v7, N'Excel avanzado',           N'Básico'),
        (@v7, N'Gestión del tiempo',       NULL),
        (@v8, N'Comunicación',             NULL),
        (@v8, N'Empatía',                  NULL)
       ) AS x (id_vacante, nombre, nivel)
  JOIN dbo.habilidad h ON h.nombre = x.nombre;

INSERT dbo.vacante_idioma (id_vacante, id_idioma, id_nivel_idioma) VALUES
    (@v1, @i_en, 2),
    (@v3, @i_en, 3),
    (@v4, @i_en, 2),
    (@v5, @i_en, 1);

/* ---------- Fases del proceso ---------- */
INSERT dbo.vacante_fase (id_vacante, orden, nombre, descripcion) VALUES
    (@v1, 1, N'Revisión de CV',        N'El equipo de RH revisa los CV recibidos.'),
    (@v1, 2, N'Entrevista con RH',     N'Entrevista en línea de 30 minutos.'),
    (@v1, 3, N'Prueba técnica',        N'Ejercicio práctico de programación para resolver en casa.'),
    (@v1, 4, N'Entrevista final',      N'Entrevista con el líder técnico del proyecto.'),
    (@v2, 1, N'Revisión de CV',        NULL),
    (@v2, 2, N'Entrevista técnica',    N'Entrevista presencial en la oficina.'),
    (@v5, 1, N'Revisión de CV',        NULL),
    (@v5, 2, N'Entrevista con RH',     NULL),
    (@v5, 3, N'Entrevista con gerencia', N'Recorrido por el centro de distribución.');

/* ---------- Cuestionarios ---------- */
DECLARE @q1_1 INT, @q1_2 INT, @q1_3 INT, @q5_1 INT, @q5_2 INT;

INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria)
VALUES (@v1, 1, N'¿Cuántos años de experiencia tienes con Java?', 2, 1);
SET @q1_1 = SCOPE_IDENTITY();

INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria)
VALUES (@v1, 2, N'¿Cuál es tu pretensión salarial mensual en pesos?', 4, 1);
SET @q1_2 = SCOPE_IDENTITY();

INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria)
VALUES (@v1, 3, N'Cuéntanos sobre un proyecto del que te sientas orgulloso.', 7, 0);
SET @q1_3 = SCOPE_IDENTITY();

INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria)
VALUES (@v5, 1, N'¿Qué sistemas de gestión has utilizado?', 3, 1);
SET @q5_1 = SCOPE_IDENTITY();

INSERT dbo.vacante_pregunta (id_vacante, orden, enunciado, id_tipo_pregunta, obligatoria)
VALUES (@v5, 2, N'¿En qué zona de León vives?', 6, 0);
SET @q5_2 = SCOPE_IDENTITY();

INSERT dbo.pregunta_opcion (id_pregunta, orden, texto) VALUES
    (@q1_1, 1, N'Menos de 1 año'),
    (@q1_1, 2, N'De 1 a 3 años'),
    (@q1_1, 3, N'Más de 3 años'),
    (@q5_1, 1, N'SAP'),
    (@q5_1, 2, N'Oracle'),
    (@q5_1, 3, N'Excel'),
    (@q5_1, 4, N'Otro');

/* =====================================================================
   POSTULACIONES
   El trigger valida cada alta y copia las habilidades del CV.
   ===================================================================== */
DECLARE @p1 INT, @p2 INT, @p3 INT, @p4 INT, @p5 INT, @p6 INT;

-- Ana -> Desarrollador Full Stack (quedará En proceso)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v1, @emp_ana, @cv_ana, @pdf);
SET @p1 = SCOPE_IDENTITY();

-- Luis -> Técnico de soporte (quedará Contratado)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v2, @emp_luis, @cv_luis, @pdf);
SET @p2 = SCOPE_IDENTITY();

-- Luis -> Desarrollador Full Stack (queda Postulado)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v1, @emp_luis, @cv_luis, @pdf);
SET @p3 = SCOPE_IDENTITY();

-- Sofía -> Coordinador de logística (queda Postulado)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v5, @emp_sofia, @cv_sofia, @pdf);
SET @p4 = SCOPE_IDENTITY();

-- Diego -> Ejecutivo de ventas (quedará Rechazado)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v6, @emp_diego, @cv_diego, @pdf);
SET @p5 = SCOPE_IDENTITY();

-- Sofía -> Auxiliar administrativo (quedará Dado de baja)
INSERT dbo.postulacion (id_vacante, id_empleado, id_cv, cv_pdf) VALUES (@v7, @emp_sofia, @cv_sofia, @pdf);
SET @p6 = SCOPE_IDENTITY();

/* ---------- Respuestas de los cuestionarios ---------- */
INSERT dbo.postulacion_respuesta (id_postulacion, id_pregunta, id_opcion, valor_texto) VALUES
    (@p1, @q1_1, (SELECT id_opcion FROM dbo.pregunta_opcion WHERE id_pregunta = @q1_1 AND orden = 3), NULL),
    (@p1, @q1_2, NULL, N'38000'),
    (@p1, @q1_3, NULL, N'Desarrollé el portal de clientes de Innova Digital con React y Spring Boot; hoy lo usan más de 5 000 personas.'),
    (@p3, @q1_1, (SELECT id_opcion FROM dbo.pregunta_opcion WHERE id_pregunta = @q1_1 AND orden = 1), NULL),
    (@p3, @q1_2, NULL, N'22000'),
    (@p4, @q5_1, (SELECT id_opcion FROM dbo.pregunta_opcion WHERE id_pregunta = @q5_1 AND orden = 1), NULL),
    (@p4, @q5_1, (SELECT id_opcion FROM dbo.pregunta_opcion WHERE id_pregunta = @q5_1 AND orden = 3), NULL),
    (@p4, @q5_2, NULL, N'Zona centro');

/* ---------- Cambios de estado (pasan por las reglas del trigger) ---------- */
UPDATE dbo.postulacion SET id_estado_postulacion = 2 WHERE id_postulacion = @p1;  -- En proceso

UPDATE dbo.postulacion SET id_estado_postulacion = 2 WHERE id_postulacion = @p2;  -- En proceso
UPDATE dbo.postulacion SET id_estado_postulacion = 5 WHERE id_postulacion = @p2;  -- Contratado (registra la contratación)

UPDATE dbo.postulacion SET id_estado_postulacion = 3 WHERE id_postulacion = @p5;  -- Rechazado
UPDATE dbo.postulacion SET id_estado_postulacion = 4 WHERE id_postulacion = @p6;  -- Dado de baja

COMMIT TRANSACTION;

PRINT N'Datos de prueba cargados: 9 usuarios, 3 empresas, 8 vacantes y 6 postulaciones.';
GO

SET NOEXEC OFF;
GO
