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
