import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { abrirBlob, api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Campo, Cargando, EstadoBadge, fecha, Select, useAccion, useCatalogos } from '../components/ui';

export function MisVacantes() {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  const q = useQuery({ queryKey: ['mis-vac'], queryFn: () => api.get<any[]>('/api/empleador/vacantes') });
  const { error, ejecutar } = useAccion();
  if (q.isLoading) return <Cargando />;
  const aprobado = usuario?.estado_validacion === 'Aprobado';
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Mis vacantes</h1>
        {aprobado && <Link className="btn" to="/empleador/vacantes/nueva">Publicar vacante</Link>}</div>
      {usuario?.estado_validacion === 'Pendiente' && <Aviso tipo="info">Un administrador está validando tu cuenta. Podrás publicar vacantes cuando sea aprobada.</Aviso>}
      {usuario?.estado_validacion === 'Rechazado' && <Aviso>Tu cuenta fue rechazada. Motivo: {usuario.motivo_rechazo}</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <ul className="space-y-2">
        {q.data?.map((v) => (
          <li key={v.id_vacante} className="tarjeta flex flex-wrap items-center gap-3">
            <div className="grow"><b>{v.puesto}</b> <EstadoBadge estado={v.estado} />
              <div className="text-xs text-slate-500">Publicada {fecha(v.fecha_publicacion)} · vence {fecha(v.fecha_limite)} · {v.total_postulaciones} postulación(es), {v.nuevas} nueva(s)</div></div>
            <Link className="btn-sec" to={`/empleador/vacantes/${v.id_vacante}/candidatos`}>Candidatos</Link>
            {v.id_estado_vacante === 1 && <Link className="btn-sec" to={`/empleador/vacantes/${v.id_vacante}/editar`}>Editar</Link>}
            {v.id_estado_vacante !== 3 && <button className="btn-pel" onClick={() => { if (confirm('¿Finalizar la vacante? No podrá reactivarse.')) ejecutar(async () => { await api.post(`/api/empleador/vacantes/${v.id_vacante}/finalizar`); await qc.invalidateQueries({ queryKey: ['mis-vac'] }); }); }}>Finalizar</button>}
          </li>
        ))}
        {q.data?.length === 0 && <li className="tarjeta text-sm">No has publicado vacantes.</li>}
      </ul>
    </div>
  );
}

const vacia = () => ({
  puesto: '', id_area: '', experiencia_min_anios: 0, id_nivel_estudios_min: '', salario_min: '', salario_max: '', moneda: 'MXN', beneficios: '', comisiones: '',
  id_tiempo_contratacion: '', hora_entrada: '09:00', hora_salida: '18:00', dias_laborales: 'Lunes a viernes', id_modalidad: '', ubicacion: '', codigo_postal: '',
  descripcion_puesto: '', actividades: '', requisitos: '', contacto_correo: '', contacto_telefono: '', duracion_proceso_dias: 15,
  ocultar_nombre_empresa: false, ocultar_salario: false, fecha_limite: '',
  habilidades: [] as any[], idiomas: [] as any[], fases: [] as any[], preguntas: [] as any[],
});

export function VacanteForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const cat = useCatalogos();
  const habs = useQuery({ queryKey: ['habilidades'], queryFn: () => api.get<any[]>('/api/habilidades') });
  const [f, setF] = useState<any>(vacia());
  const { error, ocupado, ejecutar } = useAccion();
  const carga = useQuery({ queryKey: ['vac-edit', id], enabled: !!id, queryFn: () => api.get<any>(`/api/empleador/vacantes/${id}`) });
  useEffect(() => {
    const v = carga.data; if (!v) return;
    setF({ ...vacia(), ...v, hora_entrada: String(v.hora_entrada).slice(0, 5), hora_salida: String(v.hora_salida).slice(0, 5),
      beneficios: v.beneficios ?? '', comisiones: v.comisiones ?? '', ubicacion: v.ubicacion ?? '', codigo_postal: v.codigo_postal ?? '',
      preguntas: v.preguntas.map((p: any) => ({ ...p, opciones: p.opciones.map((o: any) => o.texto) })) });
  }, [carga.data]);
  if (id && carga.isLoading) return <Cargando />;
  const s = (k: string, v: unknown) => setF((x: any) => ({ ...x, [k]: v }));
  const inp = (k: string, props: Record<string, unknown> = {}) => <input className="campo" value={f[k]} onChange={(e) => s(k, e.target.value)} {...props} />;
  const arr = (k: string, i: number, c: string, v: unknown) => s(k, f[k].map((x: any, j: number) => (j === i ? { ...x, [c]: v } : x)));
  const quitar = (k: string, i: number) => s(k, f[k].filter((_: any, j: number) => j !== i));

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    ejecutar(async () => {
      const cuerpo = {
        ...f,
        id_area: Number(f.id_area), id_nivel_estudios_min: Number(f.id_nivel_estudios_min), id_tiempo_contratacion: Number(f.id_tiempo_contratacion), id_modalidad: Number(f.id_modalidad),
        experiencia_min_anios: Number(f.experiencia_min_anios), salario_min: Number(f.salario_min), salario_max: Number(f.salario_max), duracion_proceso_dias: Number(f.duracion_proceso_dias),
        habilidades: f.habilidades.map((h: any) => ({ id_habilidad: Number(h.id_habilidad), nivel: h.nivel || null })),
        idiomas: f.idiomas.map((i: any) => ({ id_idioma: Number(i.id_idioma), id_nivel_idioma: Number(i.id_nivel_idioma) })),
        fases: f.fases.map((x: any, i: number) => ({ orden: i + 1, nombre: x.nombre, descripcion: x.descripcion || null })),
        preguntas: f.preguntas.map((p: any, i: number) => ({ orden: i + 1, enunciado: p.enunciado, id_tipo_pregunta: Number(p.id_tipo_pregunta), obligatoria: !!p.obligatoria,
          opciones: [2, 3].includes(Number(p.id_tipo_pregunta)) ? (p.opciones ?? []).filter((o: string) => o.trim()) : [] })),
      };
      if (id) await api.put(`/api/empleador/vacantes/${id}`, cuerpo); else await api.post('/api/empleador/vacantes', cuerpo);
      nav('/empleador/vacantes');
    });
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <h1 className="text-2xl font-bold">{id ? 'Editar vacante' : 'Publicar vacante'}</h1>
      {error && <Aviso>{error}</Aviso>}
      <section className="tarjeta grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Puesto">{inp('puesto', { required: true, maxLength: 150 })}</Campo>
        <Campo etiqueta="Área"><Select required valor={f.id_area} onChange={(v) => s('id_area', v)} opciones={cat.data?.areas} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Nivel de estudios mínimo"><Select required valor={f.id_nivel_estudios_min} onChange={(v) => s('id_nivel_estudios_min', v)} opciones={cat.data?.niveles_estudios} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Experiencia mínima (años)">{inp('experiencia_min_anios', { type: 'number', min: 0, required: true })}</Campo>
        <Campo etiqueta="Sueldo mínimo">{inp('salario_min', { type: 'number', min: 0, required: true })}</Campo>
        <Campo etiqueta="Sueldo máximo">{inp('salario_max', { type: 'number', min: 0, required: true })}</Campo>
        <Campo etiqueta="Tiempo de contratación"><Select required valor={f.id_tiempo_contratacion} onChange={(v) => s('id_tiempo_contratacion', v)} opciones={cat.data?.tiempos_contratacion} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Modalidad"><Select required valor={f.id_modalidad} onChange={(v) => s('id_modalidad', v)} opciones={cat.data?.modalidades} vacio="Selecciona" /></Campo>
        <Campo etiqueta="Hora de entrada">{inp('hora_entrada', { type: 'time', required: true })}</Campo>
        <Campo etiqueta="Hora de salida">{inp('hora_salida', { type: 'time', required: true })}</Campo>
        <Campo etiqueta="Días laborales">{inp('dias_laborales', { required: true, maxLength: 60 })}</Campo>
        <Campo etiqueta="Ubicación">{inp('ubicacion', { maxLength: 200 })}</Campo>
        <Campo etiqueta="Código postal">{inp('codigo_postal', { maxLength: 10 })}</Campo>
        <Campo etiqueta="Fecha límite">{inp('fecha_limite', { type: 'date', required: true })}</Campo>
        <Campo etiqueta="Duración estimada del proceso (días)">{inp('duracion_proceso_dias', { type: 'number', min: 1, required: true })}</Campo>
        <Campo etiqueta="Correo de contacto">{inp('contacto_correo', { type: 'email', required: true })}</Campo>
        <Campo etiqueta="Teléfono de contacto">{inp('contacto_telefono', { required: true, maxLength: 20 })}</Campo>
        <div className="flex flex-col justify-end gap-1 text-sm">
          <label className="flex gap-2"><input type="checkbox" checked={f.ocultar_nombre_empresa} onChange={(e) => s('ocultar_nombre_empresa', e.target.checked)} />Ocultar el nombre de la empresa</label>
          <label className="flex gap-2"><input type="checkbox" checked={f.ocultar_salario} onChange={(e) => s('ocultar_salario', e.target.checked)} />Ocultar el sueldo</label>
        </div>
        {(['descripcion_puesto', 'actividades', 'requisitos', 'beneficios', 'comisiones'] as const).map((k) => (
          <div key={k} className="sm:col-span-2"><Campo etiqueta={{ descripcion_puesto: 'Descripción del puesto', actividades: 'Actividades', requisitos: 'Requisitos', beneficios: 'Beneficios (opcional)', comisiones: 'Comisiones (opcional)' }[k]}>
            <textarea className="campo" rows={3} required={!['beneficios', 'comisiones'].includes(k)} value={f[k]} onChange={(e) => s(k, e.target.value)} /></Campo></div>
        ))}
      </section>

      <Bloque t="Habilidades requeridas" agregar={() => s('habilidades', [...f.habilidades, { id_habilidad: '', nivel: '' }])}>
        {f.habilidades.map((h: any, i: number) => (
          <Linea key={i} quitar={() => quitar('habilidades', i)}>
            <select className="campo" required value={h.id_habilidad} onChange={(e) => arr('habilidades', i, 'id_habilidad', e.target.value)}><option value="">Habilidad</option>{habs.data?.map((x) => <option key={x.id_habilidad} value={x.id_habilidad}>{x.nombre}</option>)}</select>
            <input className="campo" placeholder="Nivel (opcional)" value={h.nivel ?? ''} onChange={(e) => arr('habilidades', i, 'nivel', e.target.value)} />
          </Linea>))}
      </Bloque>
      <Bloque t="Idiomas requeridos" agregar={() => s('idiomas', [...f.idiomas, { id_idioma: '', id_nivel_idioma: '' }])}>
        {f.idiomas.map((h: any, i: number) => (
          <Linea key={i} quitar={() => quitar('idiomas', i)}>
            <Select valor={h.id_idioma} onChange={(v) => arr('idiomas', i, 'id_idioma', v)} opciones={cat.data?.idiomas} vacio="Idioma" required />
            <Select valor={h.id_nivel_idioma} onChange={(v) => arr('idiomas', i, 'id_nivel_idioma', v)} opciones={cat.data?.niveles_idioma} vacio="Nivel" required />
          </Linea>))}
      </Bloque>
      <Bloque t="Fases del proceso" agregar={() => s('fases', [...f.fases, { nombre: '', descripcion: '' }])}>
        {f.fases.map((h: any, i: number) => (
          <Linea key={i} quitar={() => quitar('fases', i)}>
            <input className="campo" required placeholder={`Fase ${i + 1}`} maxLength={100} value={h.nombre} onChange={(e) => arr('fases', i, 'nombre', e.target.value)} />
            <input className="campo" placeholder="Descripción" maxLength={300} value={h.descripcion ?? ''} onChange={(e) => arr('fases', i, 'descripcion', e.target.value)} />
          </Linea>))}
      </Bloque>
      <Bloque t={`Cuestionario (${f.preguntas.length}/8)`} agregar={() => f.preguntas.length < 8 && s('preguntas', [...f.preguntas, { enunciado: '', id_tipo_pregunta: 6, obligatoria: false, opciones: [] }])}>
        {f.preguntas.map((p: any, i: number) => (
          <Linea key={i} quitar={() => quitar('preguntas', i)}>
            <input className="campo" required placeholder="Pregunta" maxLength={300} value={p.enunciado} onChange={(e) => arr('preguntas', i, 'enunciado', e.target.value)} />
            <Select valor={p.id_tipo_pregunta} onChange={(v) => arr('preguntas', i, 'id_tipo_pregunta', v)} opciones={cat.data?.tipos_pregunta} />
            <label className="flex gap-2 text-sm"><input type="checkbox" checked={!!p.obligatoria} onChange={(e) => arr('preguntas', i, 'obligatoria', e.target.checked)} />Obligatoria</label>
            {[2, 3].includes(Number(p.id_tipo_pregunta)) && (
              <textarea className="campo sm:col-span-2" rows={3} placeholder="Una opción por línea (mínimo 2)" value={(p.opciones ?? []).join('\n')} onChange={(e) => arr('preguntas', i, 'opciones', e.target.value.split('\n'))} />
            )}
          </Linea>))}
        {id && <p className="text-xs text-slate-500">Si la vacante ya recibió postulaciones, el cuestionario no cambia.</p>}
      </Bloque>
      <div className="flex gap-3"><button className="btn" disabled={ocupado}>{id ? 'Guardar cambios' : 'Publicar'}</button><Link className="btn-sec" to="/empleador/vacantes">Cancelar</Link></div>
    </form>
  );
}

function Bloque({ t, agregar, children }: { t: string; agregar: () => void; children: React.ReactNode }) {
  return <section className="tarjeta space-y-3"><div className="flex items-center justify-between"><h2 className="font-semibold">{t}</h2><button type="button" className="btn-sec" onClick={agregar}>Agregar</button></div>{children}</section>;
}
function Linea({ quitar, children }: { quitar: () => void; children: React.ReactNode }) {
  return <div className="grid gap-2 rounded border border-slate-200 p-3 sm:grid-cols-2">{children}<button type="button" className="text-left text-sm text-red-700" onClick={quitar}>Quitar</button></div>;
}

export function Candidatos() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['cands', id], queryFn: () => api.get<any[]>(`/api/empleador/vacantes/${id}/postulaciones`) });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Candidatos</h1>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="bg-marca-claro"><tr><th className="p-2">Candidato</th><th>Habilidades técnicas</th><th>Habilidades blandas</th><th>Estado</th><th>Postulado</th><th /></tr></thead>
        <tbody>{q.data?.map((c) => (
          <tr key={c.id_postulacion} className="border-b align-top"><td className="p-2 font-medium">{c.candidato}</td><td>{c.habilidades_tecnicas}</td><td>{c.habilidades_blandas}</td>
            <td><EstadoBadge estado={c.estado} /></td><td>{fecha(c.fecha_postulacion)}</td><td><Link className="underline" to={`/empleador/postulaciones/${c.id_postulacion}`}>Ver</Link></td></tr>))}
        </tbody></table></div>
      {q.data?.length === 0 && <p className="tarjeta text-sm">Todavía no hay postulaciones.</p>}
      <Link className="btn-sec" to="/empleador/vacantes">Volver</Link>
    </div>
  );
}

export function CandidatoDetalle() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['cand', id], queryFn: () => api.get<any>(`/api/empleador/postulaciones/${id}`) });
  const { error, ok, ejecutar } = useAccion();
  if (q.isLoading) return <Cargando />;
  const c = q.data;
  const cambiar = (estado: string, msg: string) => { if (confirm(msg)) ejecutar(async () => { await api.post(`/api/empleador/postulaciones/${id}/estado`, { estado }); await qc.invalidateQueries({ queryKey: ['cand', id] }); }, 'Estado actualizado.'); };
  const final = [3, 4, 5].includes(c.id_estado_postulacion);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{c.nombre} {c.apellido}</h1>
      <p>Vacante: <b>{c.puesto}</b> · <EstadoBadge estado={c.estado} /></p>
      {error && <Aviso>{error}</Aviso>}{ok && <Aviso tipo="ok">{ok}</Aviso>}
      <section className="tarjeta text-sm"><h2 className="font-semibold">Contacto (contáctalo por tu cuenta)</h2>
        <p>Teléfono: {c.telefono} · Correo: {c.correo} · {c.ubicacion}, C.P. {c.codigo_postal}</p></section>
      <section className="tarjeta text-sm"><h2 className="font-semibold">Habilidades</h2>
        <p>{c.habilidades.map((h: any) => h.nombre + (h.nivel ? ` (${h.nivel})` : '')).join(', ') || 'Sin habilidades registradas'}</p></section>
      {c.respuestas.length > 0 && <section className="tarjeta text-sm"><h2 className="font-semibold">Cuestionario</h2>
        <dl>{c.respuestas.map((r: any) => <div key={r.orden} className="mb-1"><dt className="font-medium">{r.enunciado}</dt><dd>{r.respuesta}</dd></div>)}</dl></section>}
      <section className="tarjeta space-y-2 text-sm"><h2 className="font-semibold">Documentos</h2>
        <button className="btn-sec" onClick={() => ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleador/postulaciones/${id}/cv`)))}>Ver CV (PDF)</button>
        <ul>{c.adjuntos.map((a: any) => <li key={a.id_adjunto}><button className="underline" onClick={() => ejecutar(async () => abrirBlob(await api.get<Blob>(`/api/empleador/postulaciones/${id}/adjuntos/${a.id_adjunto}`), a.nombre_archivo))}>{a.nombre_archivo}</button></li>)}</ul></section>
      {!final && (
        <div className="flex flex-wrap gap-3">
          {c.id_estado_postulacion === 1 && <button className="btn" onClick={() => cambiar('EN_PROCESO', 'Pasar al candidato a «En proceso».')}>Pasar a En proceso</button>}
          {c.id_estado_postulacion === 2 && <button className="btn" onClick={() => cambiar('CONTRATADO', 'Registrar la contratación. No se puede deshacer.')}>Marcar como contratado</button>}
          <button className="btn-pel" onClick={() => cambiar('RECHAZADO', 'Rechazar al candidato. No se puede deshacer.')}>Rechazar</button>
        </div>)}
      {final && <p className="text-sm text-slate-600">Este estado es definitivo.</p>}
      <Link className="btn-sec" to={`/empleador/vacantes/${c.id_vacante}/candidatos`}>Volver a candidatos</Link>
    </div>
  );
}

export function Contrataciones() {
  const q = useQuery({ queryKey: ['contrat'], queryFn: () => api.get<any[]>('/api/empleador/contrataciones') });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Contrataciones</h1>
      <table className="w-full text-left text-sm"><thead className="bg-marca-claro"><tr><th className="p-2">Empleado</th><th>Puesto</th><th>Empresa</th><th>Fecha</th></tr></thead>
        <tbody>{q.data?.map((c) => <tr key={c.id_contratacion} className="border-b"><td className="p-2">{c.empleado}</td><td>{c.puesto}</td><td>{c.empresa}</td><td>{fecha(c.fecha_contratacion)}</td></tr>)}</tbody></table>
      {q.data?.length === 0 && <p className="tarjeta text-sm">Aún no hay contrataciones registradas.</p>}</div>
  );
}
