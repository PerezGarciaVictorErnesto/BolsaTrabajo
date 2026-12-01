import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Aviso, Cargando, EstadoBadge, fecha, useAccion, useCatalogos } from '../components/ui';

export function AdminPanel() {
  const qc = useQueryClient();
  const cat = useCatalogos();
  const res = useQuery({ queryKey: ['adm-res'], queryFn: () => api.get<Record<string, number>>('/api/admin/resumen') });
  const emp = useQuery({ queryKey: ['adm-empr'], queryFn: () => api.get<any[]>('/api/admin/empleadores?estado=1') });
  const pend = useQuery({ queryKey: ['adm-empl'], queryFn: () => api.get<any[]>('/api/admin/empleados?verificados=false') });
  const { error, ok, ejecutar } = useAccion();
  const [motivo, setMotivo] = useState<Record<number, string>>({});
  const [hab, setHab] = useState({ nombre: '', id_tipo_habilidad: '2' });
  const recargar = () => qc.invalidateQueries();
  if (res.isLoading) return <Cargando />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administración</h1>
      {error && <Aviso>{error}</Aviso>}{ok && <Aviso tipo="ok">{ok}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-5">
        {Object.entries(res.data ?? {}).map(([k, v]) => <div key={k} className="tarjeta text-center"><div className="text-2xl font-bold">{v}</div><div className="text-xs text-slate-500">{k.replaceAll('_', ' ')}</div></div>)}
      </div>

      <section className="space-y-2"><h2 className="text-lg font-semibold">Empleadores por validar</h2>
        {emp.data?.map((e) => (
          <div key={e.id_empleador} className="tarjeta text-sm">
            <p><b>{e.nombre_comercial}</b> ({e.razon_social}) · RFC {e.rfc} · {e.pais} · {e.regimen_fiscal}</p>
            <p>Empleador: {e.nombre} · {e.correo} · {e.telefono} · C.P. {e.codigo_postal} · registro {fecha(e.creado_en)} <EstadoBadge estado={e.estado} /></p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button className="btn" onClick={() => ejecutar(async () => { await api.post(`/api/admin/empleadores/${e.id_empleador}/validacion`, { aprobar: true }); await recargar(); }, 'Empleador aprobado.')}>Aprobar</button>
              <input className="campo max-w-xs" placeholder="Motivo del rechazo" value={motivo[e.id_empleador] ?? ''} onChange={(ev) => setMotivo({ ...motivo, [e.id_empleador]: ev.target.value })} />
              <button className="btn-pel" disabled={!motivo[e.id_empleador]?.trim()} onClick={() => ejecutar(async () => { await api.post(`/api/admin/empleadores/${e.id_empleador}/validacion`, { aprobar: false, motivo_rechazo: motivo[e.id_empleador] }); await recargar(); }, 'Empleador rechazado.')}>Rechazar</button>
            </div></div>))}
        {emp.data?.length === 0 && <p className="tarjeta text-sm">No hay empleadores pendientes.</p>}
      </section>

      <section className="space-y-2"><h2 className="text-lg font-semibold">Cuentas de empleado sin verificar</h2>
        {pend.data?.map((e) => (
          <div key={e.id_empleado} className="tarjeta flex flex-wrap items-center gap-3 text-sm">
            <span className="grow">{e.nombre} {e.apellido} · {e.correo} · {e.telefono} · registro {fecha(e.creado_en)}</span>
            <button className="btn" onClick={() => ejecutar(async () => { await api.post(`/api/admin/empleados/${e.id_empleado}/verificar`); await recargar(); }, 'Cuenta verificada.')}>Verificar</button>
          </div>))}
        {pend.data?.length === 0 && <p className="tarjeta text-sm">No hay cuentas pendientes.</p>}
      </section>

      <section className="tarjeta space-y-2"><h2 className="text-lg font-semibold">Catálogo de habilidades</h2>
        <div className="flex flex-wrap gap-2">
          <input className="campo max-w-xs" placeholder="Nueva habilidad" maxLength={100} value={hab.nombre} onChange={(e) => setHab({ ...hab, nombre: e.target.value })} />
          <select className="campo max-w-[160px]" value={hab.id_tipo_habilidad} onChange={(e) => setHab({ ...hab, id_tipo_habilidad: e.target.value })}>
            {cat.data?.tipos_habilidad?.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select>
          <button className="btn" disabled={!hab.nombre.trim()} onClick={() => ejecutar(async () => { await api.post('/api/admin/habilidades', { nombre: hab.nombre, id_tipo_habilidad: Number(hab.id_tipo_habilidad) }); setHab({ ...hab, nombre: '' }); await recargar(); }, 'Habilidad agregada.')}>Agregar</button>
        </div></section>
    </div>
  );
}
