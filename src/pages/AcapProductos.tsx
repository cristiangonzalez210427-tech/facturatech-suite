import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, Plus, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { construirDirectorioAcapDefault, ProductoDirectorioAcap } from '../data/acapData';
import { descargarArchivoTexto, normalizarIvaTarifa } from '../lib/formatters';

export const AcapProductos: React.FC = () => {
  const { directorioAcap, guardarDirectorioAcap, toast } = useApp();
  const [busqueda, setBusqueda] = useState('');
  const [catFiltro, setCatFiltro] = useState('');

  const [nuevoCod, setNuevoCod] = useState('500');
  const [nuevoDesc, setNuevoDesc] = useState('');
  const [nuevoPrecio, setNuevoPrecio] = useState('4000');
  const [nuevoIva, setNuevoIva] = useState(0);

  const categorias = useMemo(() => [...new Set(directorioAcap.map(p => p.categoria))], [directorioAcap]);
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return directorioAcap.filter(p => {
      if (catFiltro && p.categoria !== catFiltro) return false;
      if (q && !p.descripcion.toLowerCase().includes(q) && !p.codigoProd.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [directorioAcap, busqueda, catFiltro]);

  const actualizar = (id: string, patch: Partial<ProductoDirectorioAcap>) => {
    guardarDirectorioAcap(directorioAcap.map(p => (p.id === id ? { ...p, ...patch } : p)));
  };

  const agregar = () => {
    const desc = nuevoDesc.trim();
    if (!desc) { toast('Escribe la descripción del producto ACAP.', 'error'); return; }
    const nuevo: ProductoDirectorioAcap = {
      id: `acap_custom_${Date.now()}`,
      codigoProd: nuevoCod.trim() || '500',
      descripcion: desc,
      cantBase: 1,
      valorUnitario: Math.max(0, Number(nuevoPrecio) || 0),
      ivaPct: normalizarIvaTarifa(nuevoIva),
      categoria: 'Personalizado ACAP',
      origenTipo: 'custom',
      origenIndice: -1,
    };
    guardarDirectorioAcap([nuevo, ...directorioAcap]);
    setNuevoDesc('');
    toast(`Producto ACAP "${desc}" agregado`, 'success');
  };

  const importarJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (Array.isArray(data)) {
        guardarDirectorioAcap(data);
        toast(`Importados ${data.length} productos ACAP`, 'success');
      }
    } catch {
      toast('JSON inválido', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-teal-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 m-0">🥦 Directorio de Productos ACAP ({directorioAcap.length})</h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">46 Fruver ACAP + 17 RPP Funza + 4 Refris Funza (independiente de La Gran Cosecha).</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => descargarArchivoTexto(JSON.stringify(directorioAcap, null, 2), 'Productos_ACAP.json', 'application/json')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"><Download className="w-3.5 h-3.5" /> JSON</button>
          <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"><Upload className="w-3.5 h-3.5" /> Importar<input type="file" accept=".json" className="hidden" onChange={importarJson} /></label>
          <button type="button" onClick={() => { if (confirm('¿Restaurar los 67 productos originales de ACAP?')) { guardarDirectorioAcap(construirDirectorioAcapDefault()); toast('Catálogo ACAP restaurado', 'info'); } }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Restaurar</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end bg-teal-50/40 p-3 rounded-xl border border-teal-100">
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Cód. Siigo</label>
          <input type="text" value={nuevoCod} onChange={e => setNuevoCod(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono" />
        </div>
        <div className="md:col-span-6">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Descripción Producto</label>
          <input type="text" value={nuevoDesc} onChange={e => setNuevoDesc(e.target.value)} placeholder="Ej: Brócoli" className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">Valor Unitario</label>
          <input type="number" value={nuevoPrecio} onChange={e => setNuevoPrecio(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold" />
        </div>
        <div className="md:col-span-1">
          <label className="block text-[11px] font-bold text-slate-600 mb-1">IVA %</label>
          <select value={nuevoIva} onChange={e => setNuevoIva(Number(e.target.value))} className="w-full px-1.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs">
            <option value={0}>0%</option><option value={5}>5%</option><option value={19}>19%</option>
          </select>
        </div>
        <div className="md:col-span-1">
          <button type="button" onClick={agregar} className="w-full py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center cursor-pointer"><Plus className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar producto ACAP..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs" />
        </div>
        <select value={catFiltro} onChange={e => setCatFiltro(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white">
          <option value="">Todas las categorías ({directorioAcap.length})</option>
          {categorias.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto max-h-[520px] overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
            <tr>
              <th className="p-2.5 w-24">Cód. Siigo</th>
              <th className="p-2.5">Descripción Producto ACAP</th>
              <th className="p-2.5">Categoría</th>
              <th className="p-2.5 text-right w-28">Precio Base</th>
              <th className="p-2.5 text-center w-20">IVA %</th>
              <th className="p-2.5 text-right w-14" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map(p => (
              <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                <td className="p-2">
                  <input type="text" value={p.codigoProd} onChange={e => actualizar(p.id, { codigoProd: e.target.value })} className="w-20 px-2 py-1 border border-slate-200 rounded font-mono text-xs" />
                </td>
                <td className="p-2">
                  <input type="text" value={p.descripcion} onChange={e => actualizar(p.id, { descripcion: e.target.value })} className="w-full px-2 py-1 bg-transparent hover:bg-white border border-transparent focus:border-slate-300 rounded font-medium" />
                </td>
                <td className="p-2 text-[11px] text-teal-700 font-semibold">{p.categoria}</td>
                <td className="p-2">
                  <input type="number" step="0.01" value={p.valorUnitario} onChange={e => actualizar(p.id, { valorUnitario: Math.max(0, Number(e.target.value) || 0) })} className="w-full px-2 py-1 border border-slate-200 rounded text-right font-bold" />
                </td>
                <td className="p-2 text-center">
                  <select value={p.ivaPct} onChange={e => actualizar(p.id, { ivaPct: normalizarIvaTarifa(e.target.value) })} className="px-1.5 py-1 border border-slate-200 rounded text-[11px]">
                    <option value={0}>0%</option><option value={5}>5%</option><option value={19}>19%</option>
                  </select>
                </td>
                <td className="p-2 text-right">
                  <button type="button" onClick={() => guardarDirectorioAcap(directorioAcap.filter(x => x.id !== p.id))} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
