import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Plus, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { construirDirectorioLgcDefault, ProductoDirectorioLgc, UNIDADES_DIAN_CATALOGO } from '../data/lgcData';
import { descargarArchivoTexto, normalizarIvaTarifa, obtenerPrefijo } from '../lib/formatters';

export const LgcProductos: React.FC = () => {
  const { directorioLgc, guardarDirectorioLgc, toast } = useApp();
  const [busqueda, setBusqueda] = useState('');
  const [catFiltro, setCatFiltro] = useState('');

  const [nuevoDesc, setNuevoDesc] = useState('');
  const [nuevoPref, setNuevoPref] = useState('');
  const [nuevoUnd, setNuevoUnd] = useState('94');
  const [nuevoPrecio, setNuevoPrecio] = useState('1000');
  const [nuevoIva, setNuevoIva] = useState(0);

  const categorias = useMemo(() => [...new Set(directorioLgc.map(p => p.categoria))], [directorioLgc]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return directorioLgc.filter(p => {
      if (catFiltro && p.categoria !== catFiltro) return false;
      if (q && !p.descripcion.toLowerCase().includes(q) && !p.prefijo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [directorioLgc, busqueda, catFiltro]);

  const actualizar = (id: string, patch: Partial<ProductoDirectorioLgc>) => {
    const next = directorioLgc.map(p => (p.id === id ? { ...p, ...patch } : p));
    guardarDirectorioLgc(next);
  };

  const agregar = () => {
    const desc = nuevoDesc.trim().toUpperCase();
    if (!desc) { toast('Escribe la descripción del producto.', 'error'); return; }
    const nuevo: ProductoDirectorioLgc = {
      id: `custom_${Date.now()}`,
      prefijo: (nuevoPref.trim() || obtenerPrefijo(desc)).toUpperCase(),
      descripcion: desc,
      unidad: nuevoUnd,
      valorUnitario: Math.max(0, Number(nuevoPrecio) || 0),
      ivaPct: normalizarIvaTarifa(nuevoIva),
      cantBase: 1,
      categoria: 'Personalizado',
      origenTipo: 'custom',
      origenClave: null,
      origenIndice: -1,
    };
    guardarDirectorioLgc([nuevo, ...directorioLgc]);
    setNuevoDesc(''); setNuevoPref('');
    toast(`Producto "${desc}" agregado`, 'success');
  };

  const importarJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (Array.isArray(data)) {
        guardarDirectorioLgc(data);
        toast(`Importados ${data.length} productos`, 'success');
      }
    } catch {
      toast('Archivo JSON inválido', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 m-0">Directorio de Productos La Gran Cosecha ({directorioLgc.length})</h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">Edita precios, IVA y unidades DIAN. Se sincronizan automáticamente con Supabase.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => descargarArchivoTexto(JSON.stringify(directorioLgc, null, 2), 'Directorio_Productos_LGC.json', 'application/json')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Importar JSON
              <input type="file" accept=".json" className="hidden" onChange={importarJson} />
            </label>
            <button
              type="button"
              onClick={() => {
                if (confirm('¿Restaurar los 171 productos originales de La Gran Cosecha?')) {
                  guardarDirectorioLgc(construirDirectorioLgcDefault());
                  toast('Catálogo LGC restaurado', 'info');
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar
            </button>
          </div>
        </div>

        {/* Agregar rápido */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4">
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Descripción Producto</label>
            <input type="text" value={nuevoDesc} onChange={e => setNuevoDesc(e.target.value)} placeholder="Ej: ARROZ BLANCO X 500 GR" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs uppercase" />
          </div>
          <div className="md:col-span-1">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Prefijo</label>
            <input type="text" value={nuevoPref} onChange={e => setNuevoPref(e.target.value)} placeholder="ARR" className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono uppercase" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Unidad DIAN</label>
            <select value={nuevoUnd} onChange={e => setNuevoUnd(e.target.value)} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs">
              {UNIDADES_DIAN_CATALOGO.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Precio Base</label>
            <input type="number" value={nuevoPrecio} onChange={e => setNuevoPrecio(e.target.value)} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold" />
          </div>
          <div className="md:col-span-1">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">IVA %</label>
            <select value={nuevoIva} onChange={e => setNuevoIva(Number(e.target.value))} className="w-full px-1.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs">
              <option value={0}>0%</option><option value={5}>5%</option><option value={19}>19%</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <button type="button" onClick={agregar} className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2.5 mb-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar producto o código..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs" />
          </div>
          <select value={catFiltro} onChange={e => setCatFiltro(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white">
            <option value="">Todas las categorías ({directorioLgc.length})</option>
            {categorias.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                <tr>
                  <th className="p-2.5 w-20">Prefijo</th>
                  <th className="p-2.5">Descripción Producto</th>
                  <th className="p-2.5">Categoría</th>
                  <th className="p-2.5 w-20">Unidad</th>
                  <th className="p-2.5 text-right w-28">Precio Base</th>
                  <th className="p-2.5 text-center w-20">IVA %</th>
                  <th className="p-2.5 text-right w-14" />
                </tr>
              </thead>
              <tbody>
                {filtrados.map(p => (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="p-2 font-mono font-bold text-slate-700">{p.prefijo}</td>
                    <td className="p-2">
                      <input type="text" value={p.descripcion} onChange={e => actualizar(p.id, { descripcion: e.target.value.toUpperCase() })} className="w-full px-2 py-1 bg-transparent hover:bg-white focus:bg-white border border-transparent focus:border-slate-300 rounded font-medium" />
                    </td>
                    <td className="p-2 text-[11px] text-slate-500">{p.categoria}</td>
                    <td className="p-2">
                      <select value={p.unidad} onChange={e => actualizar(p.id, { unidad: e.target.value })} className="px-1.5 py-1 bg-white border border-slate-200 rounded text-[11px]">
                        {UNIDADES_DIAN_CATALOGO.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </td>
                    <td className="p-2">
                      <input type="number" step="0.01" value={p.valorUnitario} onChange={e => actualizar(p.id, { valorUnitario: Math.max(0, Number(e.target.value) || 0) })} className="w-full px-2 py-1 border border-slate-200 rounded text-right font-bold" />
                    </td>
                    <td className="p-2 text-center">
                      <select value={p.ivaPct} onChange={e => actualizar(p.id, { ivaPct: normalizarIvaTarifa(e.target.value) })} className="px-1.5 py-1 bg-white border border-slate-200 rounded text-[11px]">
                        <option value={0}>0%</option><option value={5}>5%</option><option value={19}>19%</option>
                      </select>
                    </td>
                    <td className="p-2 text-right">
                      <button type="button" onClick={() => guardarDirectorioLgc(directorioLgc.filter(x => x.id !== p.id))} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
