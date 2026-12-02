import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, dinero } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Aviso, Cargando, EstadoBadge, fecha, useAccion } from '../components/ui';

type Opcion = { id_opcion: number; texto: string };
type Pregunta = { id_pregunta: number; enunciado: string; id_tipo_pregunta: number; obligatoria: boolean; opciones: Opcion[] };
type V = Record<string, any> & { preguntas: Pregunta[] };

export default function VacanteDetalle() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { usuario } = useAuth();
  const q = useQuery({ queryKey: ['vacante', id], queryFn: () => api.get<V>(`/api/vacantes/${id}`), retry: false });
  const [resp, setResp] = useState<Record<number, { ops: number[]; valor: string }>>({});
  const { error, ok, ocupado, ejecutar } = useAccion();
  if (q.isLoading) return <Cargando />;
  if (q.isError || !q.data) return <Aviso>Esta vacante ya no está disponible.</Aviso>;
  const v = q.data;
  const r = (p: number) => resp[p] ?? { ops: [], valor: '' };
  const poner = (p: number, x: Partial<{ ops: number[]; valor: string }>) => setResp((a) => ({ ...a, [p]: { ...r(p), ...x } }));

  const postular = () => ejecutar(async () => {
    const respuestas = v.preguntas.map((p) => ({ id_pregunta: p.id_pregunta, id_opciones: r(p.id_pregunta).ops, valor: r(p.id_pregunta).valor }));
    await api.post(`/api/empleado/postulaciones/${id}`, { respuestas });
    await qc.invalidateQueries({ queryKey: ['vacante', id] });
  }, 'Tu postulación fue enviada con tu CV principal.');

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_320px]">
      <article className="tarjeta space-y-4">
        <header>
          <h1 className="text-2xl font-bold">{v.puesto}</h1>
          <p className="text-slate-600">{v.empresa ?? 'Empresa confidencial'} · {v.area} · {v.modalidad}{v.ubicacion ? ` · ${v.ubicacion}` : ''}</p>
          <p className="mt-1">{v.salario_min == null ? 'Sueldo no publicado' : `${dinero(v.salario_min, v.moneda)} – ${dinero(v.salario_max, v.moneda)}`}</p>
        </header>
        <Bloque t="Descripción" x={v.descripcion_puesto} />
        <Bloque t="Actividades" x={v.actividades} />
        <Bloque t="Requisitos" x={v.requisitos} />
        {v.beneficios && <Bloque t="Beneficios" x={v.beneficios} />}
        {v.comisiones && <Bloque t="Comisiones" x={v.comisiones} />}
        <div className="grid gap-1 text-sm">
          <span><b>Horario:</b> {v.hora_entrada?.slice(0, 5)} a {v.hora_salida?.slice(0, 5)} · {v.dias_laborales}</span>
          <span><b>Contratación:</b> {v.tiempo_contratacion} · <b>Estudios mínimos:</b> {v.nivel_estudios_min} · <b>Experiencia:</b> {v.experiencia_min_anios} año(s)</span>
          <span><b>Vence:</b> {fecha(v.fecha_limite)} · <b>Duración estimada del proceso:</b> {v.duracion_proceso_dias} día(s)</span>
        </div>
        {v.habilidades.length > 0 && <p className="text-sm"><b>Habilidades:</b> {v.habilidades.map((h: any) => h.nombre + (h.nivel ? ` (${h.nivel})` : '')).join(', ')}</p>}
        {v.idiomas.length > 0 && <p className="text-sm"><b>Idiomas:</b> {v.idiomas.map((i: any) => `${i.nombre} (${i.nivel})`).join(', ')}</p>}
        {v.fases.length > 0 && (
          <div><h3 className="font-semibold">Fases del proceso</h3>
            <ol className="ml-5 list-decimal text-sm">{v.fases.map((f: any) => <li key={f.orden}><b>{f.nombre}</b>{f.descripcion ? ` — ${f.descripcion}` : ''}</li>)}</ol></div>
        )}
        {v.similares.length > 0 && (
          <div><h3 className="font-semibold">Vacantes similares</h3>
            <ul className="text-sm">{v.similares.map((s: any) => <li key={s.id_vacante}><Link className="text-marca underline" to={`/vacantes/${s.id_vacante}`}>{s.puesto}</Link> · {s.empresa ?? 'Empresa confidencial'}</li>)}</ul></div>
        )}
      </article>

      <aside className="tarjeta space-y-3 self-start">
        {!usuario && <><p className="text-sm">Inicia sesión como empleado para postularte.</p><button className="btn w-full" onClick={() => nav('/login', { state: { desde: `/vacantes/${id}` } })}>Entrar</button></>}
        {usuario?.rol === 'EMPLEADOR' && <Aviso tipo="info">Las cuentas de empleador no se postulan a vacantes.</Aviso>}
        {usuario?.rol === 'EMPLEADO' && v.mi_postulacion && (
          <p className="text-sm">Ya te postulaste a esta vacante. Estado: <EstadoBadge estado={v.mi_postulacion.estado} /></p>
        )}
        {usuario?.rol === 'EMPLEADO' && !v.mi_postulacion && (
          <>
            {!usuario.cuenta_verificada && <Aviso tipo="info">Tu cuenta aún no está verificada; un administrador la revisará para que puedas postularte.</Aviso>}
            {!usuario.tiene_cv_principal && <Aviso tipo="info">Primero crea un CV y márcalo como principal en <Link className="underline" to="/empleado/cvs">Mis CV</Link>.</Aviso>}
            {v.preguntas.length > 0 && <h3 className="font-semibold">Cuestionario</h3>}
            {v.preguntas.map((p) => (
              <div key={p.id_pregunta}>
                <span className="etiqueta">{p.enunciado}{p.obligatoria ? ' *' : ''}</span>
                {p.id_tipo_pregunta === 1 && (
                  <select className="campo" value={r(p.id_pregunta).valor} onChange={(e) => poner(p.id_pregunta, { valor: e.target.value })}>
                    <option value="">Selecciona</option><option>Sí</option><option>No</option>
                  </select>
                )}
                {p.id_tipo_pregunta === 2 && p.opciones.map((o) => (
                  <label key={o.id_opcion} className="flex items-center gap-2 text-sm"><input type="radio" name={`p${p.id_pregunta}`} checked={r(p.id_pregunta).ops[0] === o.id_opcion} onChange={() => poner(p.id_pregunta, { ops: [o.id_opcion] })} />{o.texto}</label>
                ))}
                {p.id_tipo_pregunta === 3 && p.opciones.map((o) => (
                  <label key={o.id_opcion} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r(p.id_pregunta).ops.includes(o.id_opcion)} onChange={(e) => poner(p.id_pregunta, { ops: e.target.checked ? [...r(p.id_pregunta).ops, o.id_opcion] : r(p.id_pregunta).ops.filter((x) => x !== o.id_opcion) })} />{o.texto}</label>
                ))}
                {p.id_tipo_pregunta >= 4 && (
                  <input className="campo" type={p.id_tipo_pregunta === 4 ? 'number' : p.id_tipo_pregunta === 5 ? 'date' : 'text'} maxLength={500} value={r(p.id_pregunta).valor} onChange={(e) => poner(p.id_pregunta, { valor: e.target.value })} />
                )}
              </div>
            ))}
            <p className="text-xs text-slate-500">Se enviará tu CV principal como PDF. Después de postularte no podrás cambiarlo.</p>
            <button className="btn w-full" disabled={ocupado} onClick={postular}>Postularme</button>
          </>
        )}
        {error && <Aviso>{error}</Aviso>}
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
      </aside>
    </div>
  );
}

function Bloque({ t, x }: { t: string; x: string }) {
  return <section><h3 className="font-semibold">{t}</h3><p className="whitespace-pre-line text-sm">{x}</p></section>;
}
