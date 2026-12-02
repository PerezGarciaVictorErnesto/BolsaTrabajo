
import { useState } from 'react';
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

import { useAuth } from './lib/auth';
import { Cargando } from './components/ui';

import Buscar from './pages/Buscar';
import VacanteDetalle from './pages/VacanteDetalle';

import {
  Login,
  RegistroEmpleado,
  RegistroEmpleador,
  CambiarContrasena,
} from './pages/Cuenta';

import {
  Cvs,
  CvEditor,
  MisPostulaciones,
} from './pages/Empleado';

import {
  MisVacantes,
  VacanteForm,
  Candidatos,
  CandidatoDetalle,
  Contrataciones,
} from './pages/Empleador';

import { AdminPanel } from './pages/Admin';
import Reportes from './pages/Reportes';

function Layout() {
  const { usuario, salir } = useAuth();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  const location = useLocation();

  const enlaces =
    usuario?.rol === 'EMPLEADO'
      ? [
          ['/empleado/cvs', 'Mis CV', '📄'],
          ['/empleado/postulaciones', 'Mis postulaciones', '📋'],
          ['/reportes', 'Reportes', '📊'],
        ]
      : usuario?.rol === 'EMPLEADOR'
        ? [
            ['/empleador/vacantes', 'Mis vacantes', '💼'],
            ['/empleador/contrataciones', 'Contrataciones', '🤝'],
            ['/reportes', 'Reportes', '📊'],
          ]
        : usuario?.rol === 'ADMIN'
          ? [
              ['/admin', 'Administración', '⚙️'],
              ['/reportes', 'Reportes', '📊'],
            ]
          : [];

  const cerrarSesion = async () => {
    if (saliendo) return;

    setSaliendo(true);

    try {
      await salir();
      window.location.reload();
    } catch (error) {
      setSaliendo(false);
      console.error('No se pudo cerrar la sesión:', error);
    }
  };

  const esActivo = (ruta: string) => {
    if (ruta === '/') return location.pathname === '/';

    return (
      location.pathname === ruta ||
      location.pathname.startsWith(`${ruta}/`)
    );
  };

  const cerrarMenu = () => setMenuAbierto(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-gradient-to-r from-slate-950 via-blue-950 to-blue-900 text-white shadow-lg">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">

          {/* LOGOTIPO */}
          <Link
            to="/"
            onClick={cerrarMenu}
            className="group flex shrink-0 items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-xl shadow-inner transition group-hover:bg-white/20">
              💼
            </div>

            <div>
              <span className="block text-xl font-extrabold tracking-tight">
                Bolsa<span className="text-blue-300">Trabajo</span>
              </span>

              <span className="hidden text-[10px] font-medium tracking-[0.18em] text-blue-200 sm:block">
                CONECTANDO OPORTUNIDADES
              </span>
            </div>
          </Link>

          {/* MENÚ DESKTOP */}
          <div className="hidden items-center gap-1 lg:flex">
            <Link
              to="/"
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                esActivo('/')
                  ? 'bg-white/15 text-white'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              Vacantes
            </Link>

            {enlaces.map(([to, titulo, icono]) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  esActivo(to)
                    ? 'bg-white/15 text-white'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span>{icono}</span>
                {titulo}
              </Link>
            ))}
          </div>

          {/* ACCIONES DE USUARIO DESKTOP */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {usuario ? (
              <>
                <div className="flex items-center gap-2 border-r border-white/20 pr-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-400/20 text-sm font-bold text-blue-100">
                    {(usuario.nombre ?? usuario.correo)
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="max-w-36">
                    <p className="truncate text-sm font-semibold">
                      {usuario.nombre ?? usuario.correo}
                    </p>

                    <p className="text-[10px] uppercase tracking-wider text-blue-200">
                      {usuario.rol}
                    </p>
                  </div>
                </div>

                <Link
                  to="/cambiar-contrasena"
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-100 transition hover:bg-white/10 hover:text-white"
                >
                  Contraseña
                </Link>

                <button
                  type="button"
                  onClick={cerrarSesion}
                  disabled={saliendo}
                  className="rounded-lg border border-white/30 px-4 py-2 text-xs font-bold text-white transition hover:border-red-300 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saliendo ? 'Saliendo...' : 'Salir'}
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-blue-100 transition hover:bg-white/10 hover:text-white"
                >
                  Entrar
                </Link>

                <Link
                  to="/registro/empleado"
                  className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-blue-400"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </div>

          {/* BOTÓN MENÚ MÓVIL */}
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-xl transition hover:bg-white/20 lg:hidden"
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
          >
            {menuAbierto ? '✕' : '☰'}
          </button>
        </nav>

        {/* MENÚ RESPONSIVE */}
        {menuAbierto && (
          <div className="border-t border-white/10 bg-slate-950/95 px-4 py-4 shadow-xl lg:hidden">
            <div className="mx-auto max-w-7xl space-y-1">

              <Link
                to="/"
                onClick={cerrarMenu}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold ${
                  esActivo('/')
                    ? 'bg-white/15 text-white'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <span>🔎</span>
                Vacantes
              </Link>

              {enlaces.map(([to, titulo, icono]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={cerrarMenu}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold ${
                    esActivo(to)
                      ? 'bg-white/15 text-white'
                      : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <span>{icono}</span>
                  {titulo}
                </Link>
              ))}

              <div className="my-3 border-t border-white/10" />

              {usuario ? (
                <>
                  <div className="px-4 py-3">
                    <p className="text-sm font-semibold text-white">
                      {usuario.nombre ?? usuario.correo}
                    </p>

                    <p className="mt-1 text-xs text-blue-300">
                      {usuario.rol}
                    </p>
                  </div>

                  <Link
                    to="/cambiar-contrasena"
                    onClick={cerrarMenu}
                    className="block rounded-lg px-4 py-3 text-sm font-semibold text-blue-100 hover:bg-white/10"
                  >
                    🔐 Cambiar contraseña
                  </Link>

                  <button
                    type="button"
                    onClick={cerrarSesion}
                    disabled={saliendo}
                    className="w-full rounded-lg px-4 py-3 text-left text-sm font-bold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                  >
                    {saliendo ? 'Cerrando sesión...' : '↪ Cerrar sesión'}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={cerrarMenu}
                    className="rounded-lg border border-white/20 px-4 py-3 text-center text-sm font-semibold text-white"
                  >
                    Entrar
                  </Link>

                  <Link
                    to="/registro/empleado"
                    onClick={cerrarMenu}
                    className="rounded-lg bg-blue-500 px-4 py-3 text-center text-sm font-bold text-white"
                  >
                    Crear cuenta
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* CONTENIDO */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">

          <div>
            <Link to="/" className="font-extrabold text-slate-800">
              Bolsa<span className="text-blue-700">Trabajo</span>
            </Link>

            <p className="mt-1 text-xs text-slate-500">
              Conectando talento con oportunidades.
            </p>
          </div>

          <p className="max-w-2xl text-xs leading-relaxed text-slate-500 lg:text-right">
            BolsaTrabajo es un intermediario: no gestiona pagos ni envía
            mensajes. El empleador contacta a los candidatos por su cuenta.
          </p>
        </div>

        <div className="border-t border-slate-100 py-3 text-center text-[11px] text-slate-400">
          BolsaTrabajo · Plataforma de oportunidades laborales
        </div>
      </footer>
    </div>
  );
}

function Protegida({ rol }: { rol?: string }) {
  const { usuario, cargando } = useAuth();
  const loc = useLocation();

  if (cargando) return <Cargando />;

  if (!usuario) {
    return (
      <Navigate
        to="/login"
        state={{ desde: loc.pathname }}
        replace
      />
    );
  }

  if (
    usuario.debe_cambiar_contrasena &&
    loc.pathname !== '/cambiar-contrasena'
  ) {
    return <Navigate to="/cambiar-contrasena" replace />;
  }

  if (rol && usuario.rol !== rol) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Buscar />} />

        <Route
          path="vacantes/:id"
          element={<VacanteDetalle />}
        />

        <Route path="login" element={<Login />} />

        <Route
          path="registro/empleado"
          element={<RegistroEmpleado />}
        />

        <Route
          path="registro/empleador"
          element={<RegistroEmpleador />}
        />

        <Route element={<Protegida />}>
          <Route
            path="cambiar-contrasena"
            element={<CambiarContrasena />}
          />

          <Route
            path="reportes"
            element={<Reportes />}
          />
        </Route>

        <Route element={<Protegida rol="EMPLEADO" />}>
          <Route
            path="empleado/cvs"
            element={<Cvs />}
          />

          <Route
            path="empleado/cvs/:id"
            element={<CvEditor />}
          />

          <Route
            path="empleado/postulaciones"
            element={<MisPostulaciones />}
          />
        </Route>

        <Route element={<Protegida rol="EMPLEADOR" />}>
          <Route
            path="empleador/vacantes"
            element={<MisVacantes />}
          />

          <Route
            path="empleador/vacantes/nueva"
            element={<VacanteForm />}
          />

          <Route
            path="empleador/vacantes/:id/editar"
            element={<VacanteForm />}
          />

          <Route
            path="empleador/vacantes/:id/candidatos"
            element={<Candidatos />}
          />

          <Route
            path="empleador/postulaciones/:id"
            element={<CandidatoDetalle />}
          />

          <Route
            path="empleador/contrataciones"
            element={<Contrataciones />}
          />
        </Route>

        <Route element={<Protegida rol="ADMIN" />}>
          <Route
            path="admin"
            element={<AdminPanel />}
          />
        </Route>

        <Route
          path="*"
          element={
            <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
              <span className="text-6xl">🔎</span>

              <h1 className="mt-4 text-2xl font-bold text-slate-800">
                Página no encontrada
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                La dirección que buscas no existe o fue modificada.
              </p>

              <Link
                to="/"
                className="mt-5 rounded-lg bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Volver al inicio
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
