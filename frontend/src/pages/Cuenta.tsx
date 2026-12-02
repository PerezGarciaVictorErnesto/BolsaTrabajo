import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, type Usuario } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Campo, Select, useAccion, useCatalogos } from '../components/ui';

function destino(u: Usuario, desde?: string) {
  if (u.debe_cambiar_contrasena) return '/cambiar-contrasena';
  if (desde) return desde;
  return u.rol === 'EMPLEADOR' ? '/empleador/vacantes' : u.rol === 'ADMIN' ? '/admin' : '/';
}

export function Login() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const { error, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();
  const nav = useNavigate();
  const desde = (useLocation().state as { desde?: string } | null)?.desde;
  const enviar = (e: FormEvent) => { e.preventDefault(); ejecutar(async () => { const u = await api.post<Usuario>('/api/auth/login', { correo, contrasena }); refrescar(); nav(destino(u, desde)); }); };
  return (
    <form onSubmit={enviar} className="tarjeta mx-auto max-w-sm space-y-3">
      <h1 className="text-xl font-bold">Iniciar sesión</h1>
      {error && <Aviso>{error}</Aviso>}
      <Campo etiqueta="Correo"><input className="campo" type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="username" /></Campo>
      <Campo etiqueta="Contraseña"><input className="campo" type="password" required value={contrasena} onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" /></Campo>
      <button className="btn w-full" disabled={ocupado}>Entrar</button>
      <p className="text-sm">¿Sin cuenta? <Link className="underline" to="/registro/empleado">Soy candidato</Link> · <Link className="underline" to="/registro/empleador">Soy empresa</Link></p>
    </form>
  );
}

export function RegistroEmpleado() {
  const [f, setF] = useState({ correo: '', contrasena: '', nombre: '', apellido: '', telefono: '', codigo_postal: '', ubicacion: '', acepta_privacidad: false });
  const { error, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();
  const nav = useNavigate();
  const s = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const enviar = (e: FormEvent) => { e.preventDefault(); ejecutar(async () => { await api.post('/api/auth/register/empleado', f); refrescar(); nav('/empleado/cvs'); }); };
  return (
    <form onSubmit={enviar} className="tarjeta mx-auto max-w-lg space-y-3">
      <h1 className="text-xl font-bold">Crear cuenta de candidato</h1>
      {error && <Aviso>{error}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre"><input className="campo" required maxLength={100} value={f.nombre} onChange={s('nombre')} /></Campo>
        <Campo etiqueta="Apellido"><input className="campo" required maxLength={100} value={f.apellido} onChange={s('apellido')} /></Campo>
        <Campo etiqueta="Correo"><input className="campo" type="email" required value={f.correo} onChange={s('correo')} /></Campo>
        <Campo etiqueta="Teléfono"><input className="campo" required maxLength={20} value={f.telefono} onChange={s('telefono')} /></Campo>
        <Campo etiqueta="Código postal"><input className="campo" required maxLength={10} value={f.codigo_postal} onChange={s('codigo_postal')} /></Campo>
        <Campo etiqueta="Ubicación (ciudad, estado)"><input className="campo" required maxLength={200} value={f.ubicacion} onChange={s('ubicacion')} /></Campo>
      </div>
      <Campo etiqueta="Contraseña (mínimo 8 caracteres)"><input className="campo" type="password" required minLength={8} maxLength={72} value={f.contrasena} onChange={s('contrasena')} autoComplete="new-password" /></Campo>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.acepta_privacidad} onChange={(e) => setF({ ...f, acepta_privacidad: e.target.checked })} />Acepto el aviso de privacidad y los términos de uso.</label>
      <button className="btn w-full" disabled={ocupado}>Crear cuenta</button>
    </form>
  );
}

export function RegistroEmpleador() {
  const cat = useCatalogos();
  const [f, setF] = useState({ correo: '', contrasena: '', nombre: '', telefono: '', acepta_privacidad: false });
  const [e, setE] = useState({ rfc: '', id_pais: '', nombre_comercial: '', id_regimen_fiscal: '', razon_social: '', codigo_postal: '', correo_contacto: '', telefono_contacto: '' });
  const { error, ok, ocupado, ejecutar } = useAccion();
  const { refrescar } = useAuth();
  const nav = useNavigate();
  const sf = (k: string) => (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value });
  const se = (k: string) => (ev: React.ChangeEvent<HTMLInputElement>) => setE({ ...e, [k]: ev.target.value });
  const enviar = (ev: FormEvent) => {
    ev.preventDefault();
    ejecutar(async () => {
      await api.post('/api/auth/register/empleador', { ...f, empresa: { ...e, id_pais: Number(e.id_pais), id_regimen_fiscal: Number(e.id_regimen_fiscal), rfc: e.rfc.toUpperCase() } });
      refrescar(); nav('/empleador/vacantes');
    });
  };
  return (
    <form onSubmit={enviar} className="tarjeta mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold">Registrar empresa y empleador</h1>
      <Aviso tipo="info">Un administrador validará tus datos antes de que puedas publicar vacantes.</Aviso>
      {error && <Aviso>{error}</Aviso>}{ok && <Aviso tipo="ok">{ok}</Aviso>}
      <h2 className="font-semibold">Datos de la empresa</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="RFC"><input className="campo" required minLength={12} maxLength={13} value={e.rfc} onChange={se('rfc')} /></Campo>
        <Campo etiqueta="País"><Select required valor={e.id_pais} onChange={(v) => setE({ ...e, id_pais: v })} opciones={cat.data?.paises} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Nombre comercial"><input className="campo" required maxLength={150} value={e.nombre_comercial} onChange={se('nombre_comercial')} /></Campo>
        <Campo etiqueta="Razón social"><input className="campo" required maxLength={200} value={e.razon_social} onChange={se('razon_social')} /></Campo>
        <Campo etiqueta="Régimen fiscal"><Select required valor={e.id_regimen_fiscal} onChange={(v) => setE({ ...e, id_regimen_fiscal: v })} opciones={cat.data?.regimenes_fiscales} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Código postal"><input className="campo" required maxLength={10} value={e.codigo_postal} onChange={se('codigo_postal')} /></Campo>
        <Campo etiqueta="Correo de contacto"><input className="campo" type="email" required value={e.correo_contacto} onChange={se('correo_contacto')} /></Campo>
        <Campo etiqueta="Teléfono de contacto"><input className="campo" required maxLength={20} value={e.telefono_contacto} onChange={se('telefono_contacto')} /></Campo>
      </div>
      <h2 className="font-semibold">Datos del empleador</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre completo"><input className="campo" required maxLength={150} value={f.nombre} onChange={sf('nombre')} /></Campo>
        <Campo etiqueta="Teléfono"><input className="campo" required maxLength={20} value={f.telefono} onChange={sf('telefono')} /></Campo>
        <Campo etiqueta="Correo de acceso"><input className="campo" type="email" required value={f.correo} onChange={sf('correo')} /></Campo>
        <Campo etiqueta="Contraseña (mínimo 8)"><input className="campo" type="password" required minLength={8} maxLength={72} value={f.contrasena} onChange={sf('contrasena')} autoComplete="new-password" /></Campo>
      </div>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={f.acepta_privacidad} onChange={(ev) => setF({ ...f, acepta_privacidad: ev.target.checked })} />Acepto el aviso de privacidad y los términos de uso.</label>
      <button className="btn w-full" disabled={ocupado}>Registrar</button>
    </form>
  );
}

export function CambiarContrasena() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const { error, ok, ocupado, ejecutar } = useAccion();
  const { usuario, refrescar } = useAuth();
  const nav = useNavigate();
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    ejecutar(async () => { const u = await api.post<Usuario>('/api/auth/change-password', { actual, nueva }); refrescar(); setActual(''); setNueva(''); if (usuario?.debe_cambiar_contrasena) nav(destino(u)); }, 'Contraseña actualizada.');
  };
  return (
    <form onSubmit={enviar} className="tarjeta mx-auto max-w-sm space-y-3">
      <h1 className="text-xl font-bold">Cambiar contraseña</h1>
      {usuario?.debe_cambiar_contrasena && <Aviso tipo="info">Por seguridad, debes cambiar tu contraseña inicial antes de continuar.</Aviso>}
      {error && <Aviso>{error}</Aviso>}{ok && <Aviso tipo="ok">{ok}</Aviso>}
      <Campo etiqueta="Contraseña actual"><input className="campo" type="password" required value={actual} onChange={(e) => setActual(e.target.value)} autoComplete="current-password" /></Campo>
      <Campo etiqueta="Nueva contraseña (mínimo 8)"><input className="campo" type="password" required minLength={8} maxLength={72} value={nueva} onChange={(e) => setNueva(e.target.value)} autoComplete="new-password" /></Campo>
      <button className="btn w-full" disabled={ocupado}>Guardar</button>
    </form>
  );
}
