import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { Cargando } from './components/ui';
import Buscar from './pages/Buscar';
import VacanteDetalle from './pages/VacanteDetalle';
import { Login, RegistroEmpleado, RegistroEmpleador, CambiarContrasena } from './pages/Cuenta';
import { Cvs, CvEditor, MisPostulaciones } from './pages/Empleado';
import { MisVacantes, VacanteForm, Candidatos, CandidatoDetalle, Contrataciones } from './pages/Empleador';
import { AdminPanel } from './pages/Admin';
import Reportes from './pages/Reportes';

function Layout() {
  const { usuario, salir } = useAuth();
  const enlaces = usuario?.rol === 'EMPLEADO' ? [['/empleado/cvs', 'Mis CV'], ['/empleado/postulaciones', 'Mis postulaciones'], ['/reportes', 'Reportes']]
    : usuario?.rol === 'EMPLEADOR' ? [['/empleador/vacantes', 'Mis vacantes'], ['/empleador/contrataciones', 'Contrataciones'], ['/reportes', 'Reportes']]
    : usuario?.rol === 'ADMIN' ? [['/admin', 'Administración'], ['/reportes', 'Reportes']] : [];
  return (
    <div className="min-h-screen">
      <header className="bg-marca text-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3 text-sm">
          <Link to="/" className="text-lg font-bold">BolsaTrabajo</Link>
          <Link to="/">Vacantes</Link>
          {enlaces.map(([to, t]) => <Link key={to} to={to}>{t}</Link>)}
          <span className="ml-auto flex items-center gap-3">
            {usuario ? (<>
              <span className="hidden sm:inline">{usuario.nombre ?? usuario.correo}</span>
              <Link to="/cambiar-contrasena">Contraseña</Link>
              <button onClick={async () => { try { await salir(); } finally { window.location.assign('/'); } }} className="rounded border border-white/60 px-3 py-1">Salir</button>
            </>) : (<>
              <Link to="/login">Entrar</Link>
              <Link to="/registro/empleado" className="rounded bg-marca-acento px-3 py-1">Crear cuenta</Link>
            </>)}
          </span>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main>
      <footer className="mx-auto max-w-6xl px-4 py-6 text-xs text-slate-500">
        BolsaTrabajo es un intermediario: no gestiona pagos ni envía mensajes. El empleador contacta a los candidatos por su cuenta.
      </footer>
    </div>
  );
}

function Protegida({ rol }: { rol?: string }) {
  const { usuario, cargando } = useAuth();
  const loc = useLocation();
  if (cargando) return <Cargando />;
  if (!usuario) return <Navigate to="/login" state={{ desde: loc.pathname }} replace />;
  if (usuario.debe_cambiar_contrasena && loc.pathname !== '/cambiar-contrasena') return <Navigate to="/cambiar-contrasena" replace />;
  if (rol && usuario.rol !== rol) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Buscar />} />
        <Route path="vacantes/:id" element={<VacanteDetalle />} />
        <Route path="login" element={<Login />} />
        <Route path="registro/empleado" element={<RegistroEmpleado />} />
        <Route path="registro/empleador" element={<RegistroEmpleador />} />
        <Route element={<Protegida />}>
          <Route path="cambiar-contrasena" element={<CambiarContrasena />} />
          <Route path="reportes" element={<Reportes />} />
        </Route>
        <Route element={<Protegida rol="EMPLEADO" />}>
          <Route path="empleado/cvs" element={<Cvs />} />
          <Route path="empleado/cvs/:id" element={<CvEditor />} />
          <Route path="empleado/postulaciones" element={<MisPostulaciones />} />
        </Route>
        <Route element={<Protegida rol="EMPLEADOR" />}>
          <Route path="empleador/vacantes" element={<MisVacantes />} />
          <Route path="empleador/vacantes/nueva" element={<VacanteForm />} />
          <Route path="empleador/vacantes/:id/editar" element={<VacanteForm />} />
          <Route path="empleador/vacantes/:id/candidatos" element={<Candidatos />} />
          <Route path="empleador/postulaciones/:id" element={<CandidatoDetalle />} />
          <Route path="empleador/contrataciones" element={<Contrataciones />} />
        </Route>
        <Route element={<Protegida rol="ADMIN" />}>
          <Route path="admin" element={<AdminPanel />} />
        </Route>
        <Route path="*" element={<p className="p-6">Página no encontrada.</p>} />
      </Route>
    </Routes>
  );
}
