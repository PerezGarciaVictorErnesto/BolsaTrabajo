
import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, type Usuario } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Campo, Select, useAccion, useCatalogos } from '../components/ui';

function destino(u: Usuario, desde?: string) {
  if (u.debe_cambiar_contrasena) return '/cambiar-contrasena';
  if (desde) return desde;
  return u.rol === 'EMPLEADOR'
    ? '/empleador/vacantes'
    : u.rol === 'ADMIN'
      ? '/admin'
      : '/';
}

const inputStyle =
  'campo w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-100';

const botonStyle =
  'flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50';

const tituloStyle = 'text-2xl font-bold tracking-tight text-slate-900';
const subtituloStyle = 'mt-2 text-sm leading-relaxed text-slate-500';

function EncabezadoFormulario({
  etiqueta,
  titulo,
  descripcion,
}: {
  etiqueta: string;
  titulo: string;
  descripcion: string;
}) {
  return (
    <div className="mb-7 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-700">
        ✦
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
        {etiqueta}
      </span>

      <h1 className={tituloStyle + ' mt-2'}>
        {titulo}
      </h1>

      <p className={subtituloStyle}>
        {descripcion}
      </p>
    </div>
  );
}

function SeccionFormulario({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-800">
          {titulo}
        </h2>
        {descripcion && (
          <p className="mt-1 text-xs text-slate-500">
            {descripcion}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

/* =====================================================
   INICIAR SESIÓN
===================================================== */

export function Login() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');

  const { error, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();

  const nav = useNavigate();
  const desde = (useLocation().state as { desde?: string } | null)?.desde;

  const enviar = (e: FormEvent) => {
    e.preventDefault();

    ejecutar(async () => {
      const u = await api.post<Usuario>(
        '/api/auth/login',
        { correo, contrasena }
      );

      refrescar();
      nav(destino(u, desde));
    });
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-6xl items-center justify-center py-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">

        {/* PANEL INFORMATIVO */}
        <div className="relative hidden min-h-[560px] overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="relative z-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-2xl">
              ✦
            </div>

            <p className="mt-12 text-sm font-bold uppercase tracking-widest text-blue-300">
              Tu futuro comienza aquí
            </p>

            <h2 className="mt-4 text-4xl font-bold leading-tight">
              Conecta con nuevas oportunidades profesionales.
            </h2>

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-blue-100">
              Accede a tu cuenta, descubre vacantes y continúa
              desarrollando tu trayectoria profesional.
            </p>
          </div>

          <div className="relative z-10 rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-sm">
            <p className="text-sm font-medium text-blue-100">
              Encuentra oportunidades que impulsen tu crecimiento.
            </p>
          </div>

          <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full border-[45px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-blue-400/10 blur-3xl" />
        </div>

        {/* FORMULARIO */}
        <form
          onSubmit={enviar}
          className="flex flex-col justify-center p-6 sm:p-10 lg:p-12"
        >
          <EncabezadoFormulario
            etiqueta="Bienvenido de nuevo"
            titulo="Iniciar sesión"
            descripcion="Ingresa tus credenciales para acceder a tu cuenta."
          />

          {error && <div className="mb-5"><Aviso>{error}</Aviso></div>}

          <div className="space-y-5">
            <Campo etiqueta="Correo electrónico">
              <input
                className={inputStyle}
                type="email"
                required
                placeholder="ejemplo@correo.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="username"
              />
            </Campo>

            <Campo etiqueta="Contraseña">
              <input
                className={inputStyle}
                type="password"
                required
                placeholder="Ingresa tu contraseña"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="current-password"
              />
            </Campo>

            <button
              className={botonStyle}
              disabled={ocupado}
            >
              {ocupado ? 'Ingresando...' : 'Entrar a mi cuenta'}
              {!ocupado && <span>→</span>}
            </button>
          </div>

          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">
              ¿Aún no tienes cuenta?
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/registro/empleado"
              className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-center text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
            >
              Soy candidato
            </Link>

            <Link
              to="/registro/empleador"
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-slate-50"
            >
              Soy empresa
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =====================================================
   REGISTRO DE EMPLEADO
===================================================== */

export function RegistroEmpleado() {
  const [f, setF] = useState({
    correo: '',
    contrasena: '',
    nombre: '',
    apellido: '',
    telefono: '',
    codigo_postal: '',
    ubicacion: '',
    acepta_privacidad: false,
  });

  const { error, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();
  const nav = useNavigate();

  const s = (k: string) => (e: ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.value });

  const enviar = (e: FormEvent) => {
    e.preventDefault();

    ejecutar(async () => {
      await api.post('/api/auth/register/empleado', f);
      refrescar();
      nav('/empleado/cvs');
    });
  };

  return (
    <div className="mx-auto max-w-3xl py-6">
      <form
        onSubmit={enviar}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="bg-gradient-to-r from-slate-900 to-blue-800 px-6 py-8 text-white sm:px-10">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
            Registro de usuario
          </span>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Crea tu cuenta de candidato
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-relaxed text-blue-100">
            Completa tus datos personales para comenzar a buscar
            oportunidades laborales.
          </p>

          <div className="mt-5 flex items-center gap-2 text-xs text-blue-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Registro de candidato
          </div>
        </div>

        <div className="space-y-7 p-6 sm:p-10">

          {error && <Aviso>{error}</Aviso>}

          <SeccionFormulario
            titulo="Información personal"
            descripcion="Cuéntanos un poco sobre ti."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="Nombre">
                <input
                  className={inputStyle}
                  required
                  maxLength={100}
                  placeholder="Tu nombre"
                  value={f.nombre}
                  onChange={s('nombre')}
                />
              </Campo>

              <Campo etiqueta="Apellido">
                <input
                  className={inputStyle}
                  required
                  maxLength={100}
                  placeholder="Tus apellidos"
                  value={f.apellido}
                  onChange={s('apellido')}
                />
              </Campo>

              <Campo etiqueta="Teléfono">
                <input
                  className={inputStyle}
                  required
                  maxLength={20}
                  placeholder="Número telefónico"
                  value={f.telefono}
                  onChange={s('telefono')}
                />
              </Campo>

              <Campo etiqueta="Código postal">
                <input
                  className={inputStyle}
                  required
                  maxLength={10}
                  placeholder="Código postal"
                  value={f.codigo_postal}
                  onChange={s('codigo_postal')}
                />
              </Campo>

              <div className="sm:col-span-2">
                <Campo etiqueta="Ubicación (ciudad, estado)">
                  <input
                    className={inputStyle}
                    required
                    maxLength={200}
                    placeholder="Ej. Ciudad de México, CDMX"
                    value={f.ubicacion}
                    onChange={s('ubicacion')}
                  />
                </Campo>
              </div>
            </div>
          </SeccionFormulario>

          <SeccionFormulario
            titulo="Datos de acceso"
            descripcion="Utiliza un correo válido y una contraseña segura."
          >
            <div className="space-y-5">
              <Campo etiqueta="Correo electrónico">
                <input
                  className={inputStyle}
                  type="email"
                  required
                  placeholder="ejemplo@correo.com"
                  value={f.correo}
                  onChange={s('correo')}
                />
              </Campo>

              <Campo etiqueta="Contraseña (mínimo 8 caracteres)">
                <input
                  className={inputStyle}
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Crea una contraseña"
                  value={f.contrasena}
                  onChange={s('contrasena')}
                  autoComplete="new-password"
                />
              </Campo>
            </div>
          </SeccionFormulario>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 transition hover:bg-blue-50/50">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
              checked={f.acepta_privacidad}
              onChange={(e) =>
                setF({ ...f, acepta_privacidad: e.target.checked })
              }
            />
            <span>
              Acepto el aviso de privacidad y los términos de uso.
            </span>
          </label>

          <button
            className={botonStyle}
            disabled={ocupado}
          >
            {ocupado ? 'Creando cuenta...' : 'Crear cuenta de candidato'}
            {!ocupado && <span>→</span>}
          </button>

          <p className="text-center text-sm text-slate-500">
            ¿Ya tienes una cuenta?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}

/* =====================================================
   REGISTRO DE EMPLEADOR
===================================================== */

export function RegistroEmpleador() {
  const cat = useCatalogos();

  const [f, setF] = useState({
    correo: '',
    contrasena: '',
    nombre: '',
    telefono: '',
    acepta_privacidad: false,
  });

  const [e, setE] = useState({
    rfc: '',
    id_pais: '',
    nombre_comercial: '',
    id_regimen_fiscal: '',
    razon_social: '',
    codigo_postal: '',
    correo_contacto: '',
    telefono_contacto: '',
  });

  const { error, ok, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();
  const nav = useNavigate();

  const sf = (k: string) => (ev: ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: ev.target.value });

  const se = (k: string) => (ev: ChangeEvent<HTMLInputElement>) =>
    setE({ ...e, [k]: ev.target.value });

  const enviar = (ev: FormEvent) => {
    ev.preventDefault();

    ejecutar(async () => {
      await api.post('/api/auth/register/empleador', {
        ...f,
        empresa: {
          ...e,
          id_pais: Number(e.id_pais),
          id_regimen_fiscal: Number(e.id_regimen_fiscal),
          rfc: e.rfc.toUpperCase(),
        },
      });

      refrescar();
      nav('/empleador/vacantes');
    });
  };

  return (
    <div className="mx-auto max-w-4xl py-6">
      <form
        onSubmit={enviar}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg"
      >
        <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-blue-950 to-blue-800 px-6 py-8 text-white sm:px-10">
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
              Registro empresarial
            </span>

            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Registra tu empresa
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100">
              Crea tu cuenta como empleador y comienza a encontrar
              talento para tu organización.
            </p>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
        </div>

        <div className="space-y-8 p-6 sm:p-10">

          <Aviso tipo="info">
            Un administrador validará los datos de tu empresa antes
            de que puedas publicar vacantes.
          </Aviso>

          {error && <Aviso>{error}</Aviso>}
          {ok && <Aviso tipo="ok">{ok}</Aviso>}

          {/* EMPRESA */}
          <SeccionFormulario
            titulo="Datos de la empresa"
            descripcion="Información fiscal y de contacto de tu organización."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="RFC">
                <input
                  className={inputStyle}
                  required
                  minLength={12}
                  maxLength={13}
                  placeholder="RFC de la empresa"
                  value={e.rfc}
                  onChange={se('rfc')}
                />
              </Campo>

              <Campo etiqueta="País">
                <Select
                  required
                  valor={e.id_pais}
                  onChange={(v) => setE({ ...e, id_pais: v })}
                  opciones={cat.data?.paises}
                  vacio="Selecciona un país"
                />
              </Campo>

              <Campo etiqueta="Nombre comercial">
                <input
                  className={inputStyle}
                  required
                  maxLength={150}
                  placeholder="Nombre de la empresa"
                  value={e.nombre_comercial}
                  onChange={se('nombre_comercial')}
                />
              </Campo>

              <Campo etiqueta="Razón social">
                <input
                  className={inputStyle}
                  required
                  maxLength={200}
                  placeholder="Razón social"
                  value={e.razon_social}
                  onChange={se('razon_social')}
                />
              </Campo>

              <Campo etiqueta="Régimen fiscal">
                <Select
                  required
                  valor={e.id_regimen_fiscal}
                  onChange={(v) =>
                    setE({ ...e, id_regimen_fiscal: v })
                  }
                  opciones={cat.data?.regimenes_fiscales}
                  vacio="Selecciona un régimen"
                />
              </Campo>

              <Campo etiqueta="Código postal">
                <input
                  className={inputStyle}
                  required
                  maxLength={10}
                  placeholder="Código postal"
                  value={e.codigo_postal}
                  onChange={se('codigo_postal')}
                />
              </Campo>

              <Campo etiqueta="Correo de contacto">
                <input
                  className={inputStyle}
                  type="email"
                  required
                  placeholder="contacto@empresa.com"
                  value={e.correo_contacto}
                  onChange={se('correo_contacto')}
                />
              </Campo>

              <Campo etiqueta="Teléfono de contacto">
                <input
                  className={inputStyle}
                  required
                  maxLength={20}
                  placeholder="Teléfono empresarial"
                  value={e.telefono_contacto}
                  onChange={se('telefono_contacto')}
                />
              </Campo>
            </div>
          </SeccionFormulario>

          {/* EMPLEADOR */}
          <SeccionFormulario
            titulo="Datos del empleador"
            descripcion="Información de la persona responsable de la cuenta."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo etiqueta="Nombre completo">
                <input
                  className={inputStyle}
                  required
                  maxLength={150}
                  placeholder="Nombre del responsable"
                  value={f.nombre}
                  onChange={sf('nombre')}
                />
              </Campo>

              <Campo etiqueta="Teléfono">
                <input
                  className={inputStyle}
                  required
                  maxLength={20}
                  placeholder="Teléfono personal"
                  value={f.telefono}
                  onChange={sf('telefono')}
                />
              </Campo>

              <Campo etiqueta="Correo de acceso">
                <input
                  className={inputStyle}
                  type="email"
                  required
                  placeholder="correo@empresa.com"
                  value={f.correo}
                  onChange={sf('correo')}
                />
              </Campo>

              <Campo etiqueta="Contraseña (mínimo 8)">
                <input
                  className={inputStyle}
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  placeholder="Crea una contraseña"
                  value={f.contrasena}
                  onChange={sf('contrasena')}
                  autoComplete="new-password"
                />
              </Campo>
            </div>
          </SeccionFormulario>

          {/* PRIVACIDAD */}
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 transition hover:bg-blue-50/50">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
              checked={f.acepta_privacidad}
              onChange={(ev) =>
                setF({ ...f, acepta_privacidad: ev.target.checked })
              }
            />
            <span>
              Acepto el aviso de privacidad y los términos de uso.
            </span>
          </label>

          <button
            className={botonStyle}
            disabled={ocupado}
          >
            {ocupado ? 'Registrando empresa...' : 'Registrar empresa'}
            {!ocupado && <span>→</span>}
          </button>

          <p className="text-center text-sm text-slate-500">
            ¿Ya tienes una cuenta?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}

/* =====================================================
   CAMBIAR CONTRASEÑA
===================================================== */

export function CambiarContrasena() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');

  const { error, ok, ocupado, ejecutar } = useAccion();
  const { usuario, refrescar } = useAuth();
  const nav = useNavigate();

  const enviar = (e: FormEvent) => {
    e.preventDefault();

    ejecutar(async () => {
      const u = await api.post<Usuario>(
        '/api/auth/change-password',
        { actual, nueva }
      );

      refrescar();
      setActual('');
      setNueva('');

      if (usuario?.debe_cambiar_contrasena) {
        nav(destino(u));
      }
    }, 'Contraseña actualizada.');
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center py-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg lg:grid-cols-2">

        {/* PANEL INFORMATIVO */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 p-10 text-white lg:flex lg:flex-col lg:justify-center">
          <div className="relative z-10">
            <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-2xl">
              🔒
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
              Seguridad de tu cuenta
            </span>

            <h2 className="mt-4 text-3xl font-bold leading-tight">
              Mantén tu cuenta protegida.
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-blue-100">
              Actualiza tus credenciales periódicamente y utiliza
              contraseñas seguras para proteger tu información.
            </p>
          </div>

          <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full border-[40px] border-white/5" />
        </div>

        {/* FORMULARIO */}
        <form
          onSubmit={enviar}
          className="flex flex-col justify-center p-6 sm:p-10"
        >
          <EncabezadoFormulario
            etiqueta="Configuración de seguridad"
            titulo="Cambiar contraseña"
            descripcion="Actualiza tu contraseña para mantener segura tu cuenta."
          />

          {usuario?.debe_cambiar_contrasena && (
            <div className="mb-5">
              <Aviso tipo="info">
                Por seguridad, debes cambiar tu contraseña inicial
                antes de continuar.
              </Aviso>
            </div>
          )}

          {error && <div className="mb-4"><Aviso>{error}</Aviso></div>}
          {ok && <div className="mb-4"><Aviso tipo="ok">{ok}</Aviso></div>}

          <div className="space-y-5">
            <Campo etiqueta="Contraseña actual">
              <input
                className={inputStyle}
                type="password"
                required
                placeholder="Ingresa tu contraseña actual"
                value={actual}
                onChange={(e) => setActual(e.target.value)}
                autoComplete="current-password"
              />
            </Campo>

            <Campo etiqueta="Nueva contraseña (mínimo 8 caracteres)">
              <input
                className={inputStyle}
                type="password"
                required
                minLength={8}
                maxLength={72}
                placeholder="Ingresa tu nueva contraseña"
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                autoComplete="new-password"
              />
            </Campo>

            <button
              className={botonStyle}
              disabled={ocupado}
            >
              {ocupado ? 'Guardando cambios...' : 'Guardar nueva contraseña'}
              {!ocupado && <span>→</span>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
