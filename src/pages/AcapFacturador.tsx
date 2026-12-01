import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookmarkPlus, Download, FileCheck2, FileSpreadsheet, Plus, RefreshCw, Star, Trash2, Upload, X } from 'lucide-react';
import { ClienteAutocomplete } from '../components/ClienteAutocomplete';
import { ResumenMensualBar } from '../components/ResumenMensualBar';
import { PlantillaPersonalizada, useApp } from '../context/AppContext';
import { DIRECTORIO_EMPRESAS } from '../data/lgcData';
import {
  calcularLinea,
  calcularTotalItems,
  descargarArchivoTexto,
  descargarBlob,
  fmtCOP,
  formatearPesosCol,
  limpiarNumero,
  normalizarIvaTarifa,
  obtenerPrefijo,
} from '../lib/formatters';
import {
  construirFacturaAcap,
  cuadrarFruverAcap,
  extraerAcapDesdeRows,
  FacturaAcap,
  generarCsvSiigoTexto,
  generarXlsxSiigoBlob,
  recalcularRefrisFunzaSiigo,
  recalcularRppFunzaSiigo,
} from '../lib/siigo';
import { leerXlsxNativo, parsearTextoTabla } from '../lib/xlsxReader';

export const AcapFacturador: React.FC = () => {
  const {
    configSiigo,
    setConfigSiigo,
    facturasAcap,
    setFacturasAcap,
    directorioAcap,
    guardarDirectorioAcap,
    guardarFacturaAcapEnHistorial,
    enviarFacturasAcapAPazYSalvo,
    plantillasGuardadas,
    guardarPlantillaPersonalizada,
    eliminarPlantillaPersonalizada,
    clientesDirectorio,
    toast,
  } = useApp();

  const [clienteTxt, setClienteTxt] = useState('');
  const [nitInput, setNitInput] = useState('');
  const [tipoCanasta, setTipoCanasta] = useState('fruver_46');
  const [valorInput, setValorInput] = useState('');
  const [obsInput, setObsInput] = useState('');
  const [pasteTxt, setPasteTxt] = useState('');
  const [tplModalFacIdx, setTplModalFacIdx] = useState<number | null>(null);
  const [tplNombre, setTplNombre] = useState('');
  const [tplSoloActivos, setTplSoloActivos] = useState(true);
  const [addItemFacIdx, setAddItemFacIdx] = useState<number | null>(null);
  const [newCodigo, setNewCodigo] = useState('500');
  const [newDesc, setNewDesc] = useState('');
  const [newCant, setNewCant] = useState('1');
  const [newValor, setNewValor] = useState('');
  const [newIva, setNewIva] = useState('0');
  const [newGuardarCat, setNewGuardarCat] = useState(false);

  const abrirModalAgregarItem = (fIdx: number) => {
    setNewCodigo(configSiigo.codProducto || '500');
    setNewDesc('');
    setNewCant('1');
    setNewValor('');
    setNewIva('0');
    setNewGuardarCat(false);
    setAddItemFacIdx(fIdx);
  };

  const confirmarAgregarItemAcap = (e: React.FormEvent) => {
    e.preventDefault();
    if (addItemFacIdx === null) return;
    const desc = newDesc.trim();
    const cant = Math.max(0.01, Number(newCant) || 1);
    const vu = Math.max(0, limpiarNumero(newValor));
    const iva = normalizarIvaTarifa(newIva);
    const cod = newCodigo.trim() || configSiigo.codProducto || '500';
    if (!desc) { toast('Escribe la descripción del producto.', 'error'); return; }
    if (vu <= 0) { toast('Ingresa un Valor Unitario mayor a 0.', 'error'); return; }

    updateFac(addItemFacIdx, c => {
      c.items.push({
        activo: true,
        codigoProd: cod,
        prefijo: obtenerPrefijo(desc),
        descripcion: desc,
        unidad: 'KGM',
        cantidad: cant,
        valorUnitario: vu,
        ivaPct: iva,
      });
      c.granTotalExcel = calcularTotalItems(c.items);
    });

    if (newGuardarCat) {
      const existe = directorioAcap.some(p => p.descripcion.trim().toLowerCase() === desc.toLowerCase());
      if (!existe) {
        guardarDirectorioAcap([
          ...directorioAcap,
          {
            id: `acap_custom_${Date.now()}`,
            codigoProd: cod,
            descripcion: desc,
            cantBase: cant,
            valorUnitario: vu,
            ivaPct: iva,
            categoria: 'Personalizado',
            origenTipo: 'custom',
            origenIndice: -1,
          },
        ]);
      }
    }

    setAddItemFacIdx(null);
    toast(newGuardarCat ? `Ítem "${desc}" agregado y guardado en Productos ACAP` : `Ítem "${desc}" agregado a la factura`, 'success');
  };

  const siguienteConsecutivo = () => {
    if (!facturasAcap.length) return configSiigo.consecutivoIni;
    const maxC = facturasAcap.reduce((m, f) => Math.max(m, parseInt(String(f.consecutivo), 10) || 0), configSiigo.consecutivoIni - 1);
    return maxC + 1;
  };

  const agregarFactura = () => {
    const nit = nitInput.trim().replace(/[^0-9]/g, '');
    const valRaw = limpiarNumero(valorInput);
    if (!nit) { toast('Selecciona o escribe el NIT del tercero.', 'error'); return; }
    if (tipoCanasta === 'fruver_46' && (!valRaw || valRaw <= 0)) { toast('Ingresa el Valor Objetivo para ACAP Fruver.', 'error'); return; }
    const fac = construirFacturaAcap(nit, valRaw || 13928852, obsInput.trim(), tipoCanasta, siguienteConsecutivo(), configSiigo, directorioAcap, clienteTxt.trim());
    setFacturasAcap(prev => [...prev, fac]);
    guardarFacturaAcapEnHistorial(fac);
    setValorInput('');
    toast(`Factura Siigo #${fac.consecutivo} agregada`, 'success');
  };

  const cargarPreset = (preset: 'fruver_faca_anny' | 'rpp_funza_siigo' | 'refris_funza_siigo') => {
    const cfgMap = {
      fruver_faca_anny: { nit: '800136100', nom: 'ASOCIACION LOS OSITOS', tipo: 'fruver_46', val: 5226900, obs: 'ACAP FRUVER FACA ANNY NOVIEMBRE' },
      rpp_funza_siigo: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'rpp_funza_siigo', val: 13928852, obs: 'RPP FUNZA' },
      refris_funza_siigo: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'refris_funza_siigo', val: 432450, obs: 'REFRIGERIOS FUNZA NOVIEMBRE' },
    };
    const p = cfgMap[preset];
    const fac = construirFacturaAcap(p.nit, p.val, p.obs, p.tipo, siguienteConsecutivo(), configSiigo, directorioAcap, p.nom);
    setFacturasAcap(prev => [...prev, fac]);
    guardarFacturaAcapEnHistorial(fac);
    toast(`Preset ${p.obs} agregado`, 'success');
  };

  const nitFiltro = nitInput.trim().replace(/[^0-9]/g, '');
  const plantillasAcap = plantillasGuardadas
    .filter(p => p.empresa === 'acap')
    .slice()
    .sort((a, b) => {
      if (!nitFiltro) return 0;
      const aMatch = a.nit === nitFiltro ? 0 : 1;
      const bMatch = b.nit === nitFiltro ? 0 : 1;
      return aMatch - bMatch;
    });

  const usarPlantillaAcap = (tpl: PlantillaPersonalizada) => {
    const valRaw = limpiarNumero(valorInput);
    const itemsClon = tpl.items.map(it => ({
      ...it,
      cantBase: it.cantidad > 0 ? it.cantidad : (it.cantBase || 1),
    }));
    const totalGuardado = calcularTotalItems(itemsClon);
    const fac: FacturaAcap = {
      id: Date.now() + Math.floor(Math.random() * 10000),
      consecutivo: siguienteConsecutivo(),
      nit: tpl.nit,
      cliente: tpl.cliente,
      tipoCanasta: tpl.tipoCanasta || 'fruver_46',
      granTotalExcel: valRaw > 0 ? valRaw : totalGuardado,
      observaciones: obsInput.trim() || tpl.observaciones || '',
      items: itemsClon,
    };
    if (valRaw > 0) {
      cuadrarFruverAcap(fac, directorioAcap);
      setValorInput('');
    }
    setFacturasAcap(prev => [...prev, fac]);
    guardarFacturaAcapEnHistorial(fac);
    toast(
      valRaw > 0
        ? `Plantilla "${tpl.nombre}" ajustada a ${formatearPesosCol(valRaw)}`
        : `Plantilla "${tpl.nombre}" cargada (#${fac.consecutivo})`,
      'success'
    );
  };

  const abrirModalGuardarPlantilla = (fIdx: number) => {
    const fac = facturasAcap[fIdx];
    if (!fac) return;
    setTplNombre(`${fac.cliente.split(' ').slice(0, 2).join(' ')} (${fac.items.filter(i => i.activo).length} ítems)`);
    setTplSoloActivos(true);
    setTplModalFacIdx(fIdx);
  };

  const confirmarGuardarPlantilla = () => {
    if (tplModalFacIdx === null) return;
    const fac = facturasAcap[tplModalFacIdx];
    if (!fac) return;
    const itemsBase = tplSoloActivos ? fac.items.filter(i => i.activo) : fac.items;
    if (!itemsBase.length) {
      toast('No hay ítems para guardar en la plantilla.', 'error');
      return;
    }
    guardarPlantillaPersonalizada({
      empresa: 'acap',
      nombre: tplNombre.trim() || `Plantilla ${fac.nit}`,
      nit: fac.nit,
      cliente: fac.cliente,
      tipoCanasta: fac.tipoCanasta || 'fruver_46',
      observaciones: fac.observaciones || '',
      items: itemsBase.map(it => ({ ...it })),
    });
    setTplModalFacIdx(null);
  };

  const procesarArchivo = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      let cons = siguienteConsecutivo();
      const res: FacturaAcap[] = [];
      for (const f of Array.from(files)) {
        if (f.name.toLowerCase().endsWith('.xlsx')) {
          const hojas = await leerXlsxNativo(await f.arrayBuffer());
          hojas.forEach(rows => {
            const extr = extraerAcapDesdeRows(rows, f.name, configSiigo, cons, directorioAcap);
            cons += extr.length;
            res.push(...extr);
          });
        } else {
          const extr = extraerAcapDesdeRows(parsearTextoTabla(await f.text()), f.name, configSiigo, cons, directorioAcap);
          cons += extr.length;
          res.push(...extr);
        }
      }
      if (res.length) {
        res.forEach(guardarFacturaAcapEnHistorial);
        setFacturasAcap(prev => [...prev, ...res]);
        toast(`Importadas ${res.length} factura(s) Siigo`, 'success');
      } else {
        toast('No se detectaron ítems ACAP / Siigo en el archivo.', 'warning');
      }
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : 'Error leyendo archivo', 'error');
    }
  };

  const procesarPegado = () => {
    if (!pasteTxt.trim()) return;
    const res = extraerAcapDesdeRows(parsearTextoTabla(pasteTxt), 'Pegado ACAP', configSiigo, siguienteConsecutivo(), directorioAcap);
    if (res.length) {
      res.forEach(guardarFacturaAcapEnHistorial);
      setFacturasAcap(prev => [...prev, ...res]);
      setPasteTxt('');
      toast(`Extraídas ${res.length} factura(s) ACAP`, 'success');
    } else {
      toast('No se detectaron secciones FRUTAS/PERECEDEROS ni tabla Siigo.', 'warning');
    }
  };

  const updateFac = (idx: number, updater: (clone: FacturaAcap) => void) => {
    setFacturasAcap(prev => prev.map((f, i) => {
      if (i !== idx) return f;
      const clone: FacturaAcap = JSON.parse(JSON.stringify(f));
      updater(clone);
      return clone;
    }));
  };

  const exportarXlsxTodo = async (lista: FacturaAcap[], nombre: string) => {
    const blob = await generarXlsxSiigoBlob(lista, configSiigo);
    descargarBlob(blob, nombre);
    toast(`Excel Siigo descargado: ${nombre}`, 'success');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <ResumenMensualBar empresa="acap" />
      {/* Config Siigo + Export */}
      <div className="bg-white rounded-2xl border border-teal-200/80 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 m-0">🥦 ACAP · Facturador Siigo (31 Columnas Oficial)</h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">Genera plantillas exactas .xlsx y .csv listas para importar a Siigo Nube.</p>
          </div>
          {facturasAcap.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportarXlsxTodo(facturasAcap, `Siigo_ACAP_Lote_${facturasAcap.length}.xlsx`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Descargar Todo (.XLSX Siigo)
              </button>
              <button
                type="button"
                onClick={() => descargarArchivoTexto(generarCsvSiigoTexto(facturasAcap, configSiigo), `Siigo_ACAP_Lote_${facturasAcap.length}.csv`)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" /> CSV Siigo
              </button>
            </div>
          )}
        </div>

        {/* Parámetros Siigo */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2.5 bg-teal-50/50 border border-teal-100 p-3 rounded-xl">
          {[
            ['Tipo Comp.', 'tipoComp'],
            ['Consec. Ini', 'consecutivoIni'],
            ['Vendedor NIT', 'vendedor'],
            ['Cód. Prod.', 'codProducto'],
            ['Forma Pago', 'formaPago'],
            ['Cód IVA 5%', 'codIva5'],
          ].map(([lbl, key]) => (
            <div key={key}>
              <label className="block text-[10.5px] font-bold text-slate-600 mb-0.5">{lbl}</label>
              <input
                type="text"
                value={String(configSiigo[key as keyof typeof configSiigo])}
                onChange={e => setConfigSiigo(prev => ({
                  ...prev,
                  [key]: key === 'consecutivoIni' ? (parseInt(e.target.value, 10) || 2311) : e.target.value,
                }))}
                className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
          ))}
          <div>
            <label className="block text-[10.5px] font-bold text-slate-600 mb-0.5">Fecha Elab.</label>
            <input type="date" value={configSiigo.fechaElab} onChange={e => setConfigSiigo(p => ({ ...p, fechaElab: e.target.value }))} className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs" />
          </div>
          <div>
            <label className="block text-[10.5px] font-bold text-slate-600 mb-0.5">Fecha Venc.</label>
            <input type="date" value={configSiigo.fechaVenc} onChange={e => setConfigSiigo(p => ({ ...p, fechaVenc: e.target.value }))} className="w-full px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs" />
          </div>
        </div>

        {/* Creador Rápido ACAP */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Tercero / Asociación</label>
            <ClienteAutocomplete
              value={clienteTxt}
              onChange={setClienteTxt}
              onSelect={(n, nom) => { setNitInput(n); setClienteTxt(nom); }}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">NIT</label>
            <input
              type="text"
              value={nitInput}
              onChange={e => {
                const v = e.target.value;
                setNitInput(v);
                const digits = v.trim().replace(/[^0-9]/g, '');
                const encontrado = clientesDirectorio[digits];
                if (encontrado) setClienteTxt(encontrado);
              }}
              placeholder="900244596"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Plantilla ACAP</label>
            <select value={tipoCanasta} onChange={e => setTipoCanasta(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white">
              <option value="fruver_46">🥦 Fruver ACAP (46 Ítems)</option>
              <option value="rpp_funza_siigo">📦 RPP Funza (17 Ítems)</option>
              <option value="refris_funza_siigo">🥤 Refris Funza (4 Ítems)</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Valor Objetivo ($)</label>
            <input type="text" value={valorInput} onChange={e => setValorInput(e.target.value)} placeholder="Ej: 5226900" className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold text-teal-800" />
          </div>
          <div className="md:col-span-2">
            <button type="button" onClick={agregarFactura} className="w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" /> Crear Siigo
            </button>
          </div>
        </div>

        <input type="text" value={obsInput} onChange={e => setObsInput(e.target.value)} placeholder="Observaciones Siigo (opcional)..." className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs" />

        <div className="flex flex-wrap gap-1.5 items-center pt-1">
          <span className="text-[11px] font-bold text-slate-400 mr-1">PRESETS ACAP:</span>
          <button type="button" onClick={() => cargarPreset('fruver_faca_anny')} className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-bold text-teal-800 cursor-pointer">
            🥦 Fruver Faca Anny $5.226.900
          </button>
          <button type="button" onClick={() => cargarPreset('rpp_funza_siigo')} className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-bold text-teal-800 cursor-pointer">
            📦 RPP Funza $13.928.852
          </button>
          <button type="button" onClick={() => cargarPreset('refris_funza_siigo')} className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-bold text-teal-800 cursor-pointer">
            🥤 Refris Funza Nov $432.450
          </button>
        </div>

        {/* Plantillas Personalizadas por NIT */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-bold text-amber-600 inline-flex items-center gap-1 mr-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            PLANTILLAS POR NIT:
          </span>
          {plantillasAcap.length === 0 ? (
            <span className="text-[11px] text-slate-400">
              Edita una factura abajo y pulsa &quot;Plantilla&quot; para guardarla por NIT y reutilizarla aquí.
            </span>
          ) : (
            plantillasAcap.map(tpl => {
              const coincideNit = Boolean(nitFiltro && tpl.nit === nitFiltro);
              const totalTpl = calcularTotalItems(tpl.items);
              return (
                <div
                  key={tpl.id}
                  className={`inline-flex items-center rounded-lg border text-[11px] transition ${
                    coincideNit
                      ? 'bg-amber-50 border-amber-400 text-amber-900 ring-1 ring-amber-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => usarPlantillaAcap(tpl)}
                    title={`NIT ${tpl.nit} · ${tpl.cliente} · ${tpl.items.filter(i => i.activo).length} ítems · Clic para cargar${valorInput ? ` y cuadrar a ${valorInput}` : ''}`}
                    className="px-2.5 py-1 font-bold hover:text-teal-700 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>{tpl.nombre}</span>
                    <span className="font-mono text-[10px] opacity-75">NIT {tpl.nit}</span>
                    <span className="text-[10px] font-semibold opacity-75">({formatearPesosCol(totalTpl)})</span>
                    {coincideNit && (
                      <span className="px-1 py-0.2 rounded bg-amber-200/80 text-amber-950 text-[9px] font-extrabold">NIT</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => eliminarPlantillaPersonalizada(tpl.id)}
                    title="Eliminar plantilla"
                    className="pr-1.5 pl-0.5 py-1 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Importar Excel / Pegar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="border-2 border-dashed border-teal-300 hover:border-teal-500 rounded-2xl p-4 flex flex-col items-center justify-center text-center cursor-pointer bg-teal-50/30 transition">
          <Upload className="w-6 h-6 text-teal-600 mb-1.5" />
          <div className="text-xs font-extrabold text-slate-800">Subir Excel Siigo o Pedido Fruver (.xlsx / .csv)</div>
          <input type="file" accept=".xlsx,.csv,.tsv" multiple className="hidden" onChange={e => procesarArchivo(e.target.files)} />
        </label>
        <div className="flex flex-col gap-2">
          <textarea value={pasteTxt} onChange={e => setPasteTxt(e.target.value)} placeholder="Pega aquí tabla de FRUTAS / PERECEDEROS o plantilla Siigo..." className="w-full h-20 p-2.5 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50" />
          <button type="button" onClick={procesarPegado} className="self-end px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer">Procesar Tabla ACAP</button>
        </div>
      </div>

      {/* Facturas ACAP */}
      {facturasAcap.length > 0 && (
        <div className="space-y-4">
          <div className="bg-teal-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-extrabold">
              Mesa ACAP Siigo ({facturasAcap.length} factura/s)
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => enviarFacturasAcapAPazYSalvo(facturasAcap, 'NOVIEMBRE', '2026', '')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-extrabold cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" /> Paz y Salvo Lote ({facturasAcap.length})
              </button>
              <button type="button" onClick={() => setFacturasAcap([])} className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-red-500 text-xs font-bold cursor-pointer">Limpiar</button>
            </div>
          </div>

          <AnimatePresence>
            {facturasAcap.map((fac, fIdx) => {
              const tot = calcularTotalItems(fac.items);
              return (
                <motion.div
                  key={fac.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-2xl border border-teal-200 shadow-2xs overflow-hidden"
                >
                  <div className="p-4 bg-teal-50/50 border-b border-teal-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold text-teal-700">Consecutivo #{fac.consecutivo} · {fac.tipoCanasta}</div>
                      <h3 className="text-sm font-extrabold text-slate-900 m-0">{fac.cliente || DIRECTORIO_EMPRESAS[fac.nit]}</h3>
                      <div className="text-xs text-slate-500">NIT: <strong>{fac.nit}</strong> · {fac.observaciones}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {fac.tipoCanasta === 'rpp_funza_siigo' && (
                        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
                          <span>1-2 años:</span>
                          <input type="number" value={fac.paqFunza1 ?? 74} onChange={e => updateFac(fIdx, c => { c.paqFunza1 = Math.max(0, Number(e.target.value) || 0); recalcularRppFunzaSiigo(c, directorioAcap); })} className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-center font-bold" />
                          <span>Gestantes:</span>
                          <input type="number" value={fac.paqFunza2 ?? 18} onChange={e => updateFac(fIdx, c => { c.paqFunza2 = Math.max(0, Number(e.target.value) || 0); recalcularRppFunzaSiigo(c, directorioAcap); })} className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-center font-bold" />
                        </div>
                      )}
                      {fac.tipoCanasta === 'refris_funza_siigo' && (
                        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
                          <span>Paquetes Refri:</span>
                          <input type="number" value={fac.paqRefris ?? 93} onChange={e => updateFac(fIdx, c => { c.paqRefris = Math.max(1, Number(e.target.value) || 93); recalcularRefrisFunzaSiigo(c, directorioAcap); })} className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-center font-bold" />
                        </div>
                      )}

                      <div className="text-right">
                        <div className="text-sm font-black text-teal-800">{formatearPesosCol(tot)}</div>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateFac(fIdx, c => {
                          if (c.tipoCanasta === 'rpp_funza_siigo') recalcularRppFunzaSiigo(c, directorioAcap);
                          else if (c.tipoCanasta === 'refris_funza_siigo') recalcularRefrisFunzaSiigo(c, directorioAcap);
                          else cuadrarFruverAcap(c, directorioAcap);
                        })}
                        className="p-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 cursor-pointer"
                        title="Recalcular"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => exportarXlsxTodo([fac], `Siigo_ACAP_${fac.consecutivo}_NIT_${fac.nit}.xlsx`)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" /> .XLSX
                      </button>

                      <button
                        type="button"
                        onClick={() => enviarFacturasAcapAPazYSalvo([fac], 'NOVIEMBRE', '2026', '')}
                        className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                        title="Enviar a Paz y Salvo ACAP"
                      >
                        <FileCheck2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => abrirModalGuardarPlantilla(fIdx)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer"
                        title="Guardar ítems y precios como plantilla para este NIT"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" /> Plantilla
                      </button>

                      <button type="button" onClick={() => setFacturasAcap(prev => prev.filter((_, i) => i !== fIdx))} className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-80 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                        <tr>
                          <th className="p-2 text-center w-9">On</th>
                          <th className="p-2 w-20">Cód Siigo</th>
                          <th className="p-2">Descripción Producto</th>
                          <th className="p-2 text-right w-24">Cant.</th>
                          <th className="p-2 text-right w-28">V. Unitario</th>
                          <th className="p-2 text-center w-20">IVA %</th>
                          <th className="p-2 text-right w-28">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fac.items.map((it, iIdx) => (
                          <tr key={iIdx} className={`border-b border-slate-100 ${it.activo ? '' : 'opacity-45 bg-slate-50'}`}>
                            <td className="p-1.5 text-center">
                              <input type="checkbox" checked={it.activo} onChange={e => updateFac(fIdx, c => { c.items[iIdx].activo = e.target.checked; })} className="accent-teal-600" />
                            </td>
                            <td className="p-1.5 font-mono">{it.codigoProd || configSiigo.codProducto}</td>
                            <td className="p-1.5 font-medium">{it.descripcion}</td>
                            <td className="p-1.5">
                              <input type="number" value={it.cantidad} onChange={e => updateFac(fIdx, c => { c.items[iIdx].cantidad = Math.max(0, Number(e.target.value) || 0); })} className="w-full px-2 py-1 border border-slate-200 rounded text-right font-bold" />
                            </td>
                            <td className="p-1.5">
                              <input type="number" step="0.01" value={it.valorUnitario} onChange={e => updateFac(fIdx, c => { c.items[iIdx].valorUnitario = Math.max(0, Number(e.target.value) || 0); })} className="w-full px-2 py-1 border border-slate-200 rounded text-right font-semibold" />
                            </td>
                            <td className="p-1.5 text-center">
                              <select value={it.ivaPct} onChange={e => updateFac(fIdx, c => { c.items[iIdx].ivaPct = normalizarIvaTarifa(e.target.value); })} className="px-1.5 py-1 border border-slate-200 rounded text-[11px]">
                                <option value={0}>0%</option><option value={5}>5%</option><option value={19}>19%</option>
                              </select>
                            </td>
                            <td className="p-1.5 text-right font-bold">{fmtCOP(calcularLinea(it.cantidad, it.valorUnitario, it.ivaPct).total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {fac.items.filter(i => i.activo).length} de {fac.items.length} ítems activos
                    </span>
                    <button
                      type="button"
                      onClick={() => abrirModalAgregarItem(fIdx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar ítem
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Modal Guardar Plantilla por NIT */}
      <AnimatePresence>
        {tplModalFacIdx !== null && facturasAcap[tplModalFacIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.94 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <BookmarkPlus className="w-4 h-4 text-indigo-600" />
                    Guardar Plantilla por NIT
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    NIT <span className="font-mono font-bold">{facturasAcap[tplModalFacIdx].nit}</span> · {facturasAcap[tplModalFacIdx].cliente}
                  </p>
                </div>
                <button type="button" onClick={() => setTplModalFacIdx(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre de la plantilla</label>
                <input
                  type="text"
                  value={tplNombre}
                  onChange={e => setTplNombre(e.target.value)}
                  placeholder="Ej. Fruver Los Ositos sin cilantro..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={tplSoloActivos}
                  onChange={e => setTplSoloActivos(e.target.checked)}
                  className="accent-teal-600 rounded"
                />
                <span>
                  Guardar solo ítems activos ({facturasAcap[tplModalFacIdx].items.filter(i => i.activo).length} de {facturasAcap[tplModalFacIdx].items.length})
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTplModalFacIdx(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                  Cancelar
                </button>
                <button type="button" onClick={confirmarGuardarPlantilla} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer">
                  Guardar Plantilla
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Agregar Ítem Manual ACAP */}
      <AnimatePresence>
        {addItemFacIdx !== null && facturasAcap[addItemFacIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={confirmarAgregarItemAcap}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.94 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-teal-600" />
                    Agregar Ítem a Factura #{facturasAcap[addItemFacIdx].consecutivo}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{facturasAcap[addItemFacIdx].cliente}</p>
                </div>
                <button type="button" onClick={() => setAddItemFacIdx(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Cargar desde catálogo ACAP (opcional)</label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const found = directorioAcap.find(p => p.id === e.target.value);
                    if (found) {
                      setNewCodigo(found.codigoProd || '500');
                      setNewDesc(found.descripcion);
                      setNewValor(String(found.valorUnitario));
                      setNewIva(String(found.ivaPct));
                    }
                  }}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                >
                  <option value="">-- Elegir producto existente --</option>
                  {directorioAcap.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.descripcion} ({formatearPesosCol(p.valorUnitario)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-[100px_1fr] gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cód. Siigo</label>
                  <input
                    type="text"
                    value={newCodigo}
                    onChange={e => setNewCodigo(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción *</label>
                  <input
                    type="text"
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    placeholder="Ej: Mango Tommy / Cilantro..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Cantidad *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newCant}
                    onChange={e => setNewCant(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">V. Unitario ($) *</label>
                  <input
                    type="text"
                    value={newValor}
                    onChange={e => setNewValor(e.target.value)}
                    placeholder="4500"
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">IVA %</label>
                  <select
                    value={newIva}
                    onChange={e => setNewIva(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="19">19%</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={newGuardarCat}
                  onChange={e => setNewGuardarCat(e.target.checked)}
                  className="accent-teal-600 rounded"
                />
                <span>Guardar también en mi catálogo de Productos ACAP</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAddItemFacIdx(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer">
                  Agregar a Factura
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
