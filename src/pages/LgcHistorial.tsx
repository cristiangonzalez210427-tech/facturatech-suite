import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Edit3, FileCheck2, Search, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generarCSVFacturatech, obtenerNombreArchivoFactura } from '../lib/facturatech';
import { descargarArchivoTexto, fmtCOP } from '../lib/formatters';

export const LgcHistorial: React.FC = () => {
  const {
    usuarioActual,
    historialLgc,
    historialLgcTodos,
    fechaVencLgc,
    setFacturasLgc,
    mostrarVista,
    enviarFacturasLgcAPazYSalvo,
    eliminarHistorialLgc,
    limpiarHistorialLgc,
    restaurarHistorialLgc,
    toast,
  } = useApp();

  const [q, setQ] = useState('');
  const [verTodos, setVerTodos] = useState(false);
  const listaFuente = (usuarioActual?.rol === 'SUPERADMIN' && verTodos) ? historialLgcTodos : historialLgc;
  const filtrados = listaFuente.filter(h => {
    const s = q.trim().toLowerCase();
    return !s || h.nit.toLowerCase().includes(s) || h.cliente.toLowerCase().includes(s) || (h.contrato || '').toLowerCase().includes(s) || h.fecha.includes(s) || (h.ownerEmail || '').toLowerCase().includes(s);
  });

  const importarJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (Array.isArray(data)) {
        restaurarHistorialLgc(data);
        toast(`Restaurados ${data.length} registros`, 'success');
      }
    } catch {
      toast('JSON inválido', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 m-0">Historial de Facturas — La Gran Cosecha ({listaFuente.length})</h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Historial privado de <strong>{usuarioActual?.email}</strong> · Sincronizado con Supabase.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {usuarioActual?.rol === 'SUPERADMIN' && (
            <button
              type="button"
              onClick={() => setVerTodos(v => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                verTodos ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {verTodos ? '👥 Viendo Todos los Usuarios' : '👤 Solo Mi Historial'}
            </button>
          )}
          <button
            type="button"
            onClick={() => descargarArchivoTexto(JSON.stringify(listaFuente, null, 2), 'Respaldo_Historial_LGC.json', 'application/json')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Respaldo JSON
          </button>
          <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Restaurar JSON
            <input type="file" accept=".json" className="hidden" onChange={importarJson} />
          </label>
          {historialLgc.length > 0 && (
            <button
              type="button"
              onClick={() => { if (confirm('¿Limpiar tu historial de La Gran Cosecha?')) limpiarHistorialLgc(); }}
              className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por NIT, asociación, contrato o fecha..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs" />
      </div>

      {!filtrados.length ? (
        <div className="text-center py-12 text-xs text-slate-400 font-medium">No hay registros en el historial todavía.</div>
      ) : (
        <>
          {/* Vista Móvil en tarjetas sin scroll horizontal */}
          <div className="md:hidden space-y-2.5">
            {filtrados.map(h => (
              <div key={String(h.id)} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${h.tipo === 'FACTURA' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                    {h.tipo}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">{h.fecha}</span>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900 leading-snug">{h.cliente}</div>
                  <div className="text-[11px] font-mono text-slate-600 mt-0.5">NIT {h.nit}</div>
                  {h.contrato && <div className="text-[11px] text-slate-500 mt-0.5 truncate">{h.contrato}</div>}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                  <div className="text-sm font-black text-emerald-800">{fmtCOP(h.total)}</div>
                  <div className="flex items-center gap-1.5">
                    {h.facturaData && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const nom = obtenerNombreArchivoFactura(h.facturaData!, fechaVencLgc);
                            descargarArchivoTexto(generarCSVFacturatech([h.facturaData!], fechaVencLgc), nom);
                            toast(`CSV descargado: ${nom}`, 'success');
                          }}
                          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                          title="Descargar CSV"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFacturasLgc(prev => [...prev, JSON.parse(JSON.stringify(h.facturaData))]);
                            mostrarVista('facturas');
                          }}
                          className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                          title="Cargar en Mesa de Trabajo"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => enviarFacturasLgcAPazYSalvo([h.facturaData!], 'LC871', 'OCTUBRE', '')}
                          className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                          title="Crear Paz y Salvo"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => eliminarHistorialLgc(h.id)}
                      className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Vista Escritorio */}
          <div className="hidden md:block border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-2.5">Fecha</th>
                  <th className="p-2.5">Tipo</th>
                  <th className="p-2.5">NIT</th>
                  <th className="p-2.5">Asociación / Cliente</th>
                  <th className="p-2.5">Contrato / Ref</th>
                  <th className="p-2.5 text-right">Total</th>
                  <th className="p-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(h => (
                  <tr key={String(h.id)} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-2.5 font-mono text-slate-600">{h.fecha}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${h.tipo === 'FACTURA' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {h.tipo}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono font-bold text-slate-800">{h.nit}</td>
                    <td className="p-2.5 font-semibold text-slate-800">{h.cliente}</td>
                    <td className="p-2.5 text-slate-500">{h.contrato}</td>
                    <td className="p-2.5 text-right font-extrabold text-slate-900">{fmtCOP(h.total)}</td>
                    <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                      {h.facturaData && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const nom = obtenerNombreArchivoFactura(h.facturaData!, fechaVencLgc);
                              descargarArchivoTexto(generarCSVFacturatech([h.facturaData!], fechaVencLgc), nom);
                              toast(`CSV descargado: ${nom}`, 'success');
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            title="Descargar CSV"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFacturasLgc(prev => [...prev, JSON.parse(JSON.stringify(h.facturaData))]);
                              mostrarVista('facturas');
                            }}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                            title="Cargar en Mesa de Trabajo"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => enviarFacturasLgcAPazYSalvo([h.facturaData!], 'LC871', 'OCTUBRE', '')}
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                            title="Crear Paz y Salvo"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => eliminarHistorialLgc(h.id)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </motion.div>
  );
};
