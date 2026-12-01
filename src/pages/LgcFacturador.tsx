import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookmarkPlus,
  Calculator,
  CheckSquare,
  Download,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { ClienteAutocomplete } from '../components/ClienteAutocomplete';
import { ResumenMensualBar } from '../components/ResumenMensualBar';
import { PlantillaPersonalizada, useApp } from '../context/AppContext';
import { DIRECTORIO_EMPRESAS, UNIDADES_DIAN_CATALOGO } from '../data/lgcData';
import {
  construirFacturaProporcional,
  detectarPerfilAsociacion,
  extraerFacturasLgc,
  FacturaLgc,
  generarCSVFacturatech,
  generarZipFacturasBlob,
  obtenerNombreArchivoFactura,
  recalcularFacturaProporcional,
  recalcularRppFunzaSinBarrera,
} from '../lib/facturatech';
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
import { leerXlsxNativo, parsearTextoTabla } from '../lib/xlsxReader';

export const LgcFacturador: React.FC = () => {
  const {
    fechaVencLgc,
    setFechaVencLgc,
    facturasLgc,
    setFacturasLgc,
    directorioLgc,
    guardarDirectorioLgc,
    guardarFacturaLgcEnHistorial,
    enviarFacturasLgcAPazYSalvo,
    plantillasGuardadas,
    guardarPlantillaPersonalizada,
    eliminarPlantillaPersonalizada,
    clientesDirectorio,
    toast,
  } = useApp();

  const [clienteTxt, setClienteTxt] = useState('');
  const [nitInput, setNitInput] = useState('');
  const [tipoCanasta, setTipoCanasta] = useState('auto');
  const [valorInput, setValorInput] = useState('');
  const [contratoInput, setContratoInput] = useState('');
  const [badgePerfil, setBadgePerfil] = useState('');

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteLoteTxt, setPasteLoteTxt] = useState('');
  const [txtTabla, setTxtTabla] = useState('');
  const [consecPys, setConsecPys] = useState('LC871');
  const [mesPys, setMesPys] = useState('OCTUBRE');
  const [tplModalFacIdx, setTplModalFacIdx] = useState<number | null>(null);
  const [tplNombre, setTplNombre] = useState('');
  const [tplSoloActivos, setTplSoloActivos] = useState(true);
  const [addItemFacIdx, setAddItemFacIdx] = useState<number | null>(null);
  const [newDesc, setNewDesc] = useState('');
  const [newPrefijo, setNewPrefijo] = useState('PRO');
  const [newUnidad, setNewUnidad] = useState('94');
  const [newCant, setNewCant] = useState('1');
  const [newValor, setNewValor] = useState('');
  const [newIva, setNewIva] = useState('0');
  const [newGuardarCat, setNewGuardarCat] = useState(false);

  const abrirModalAgregarItemLgc = (fIdx: number) => {
    setNewDesc('');
    setNewPrefijo('PRO');
    setNewUnidad('94');
    setNewCant('1');
    setNewValor('');
    setNewIva('0');
    setNewGuardarCat(false);
    setAddItemFacIdx(fIdx);
  };

  const confirmarAgregarItemLgc = (e: React.FormEvent) => {
    e.preventDefault();
    if (addItemFacIdx === null) return;
    const desc = newDesc.trim().toUpperCase();
    const pref = (newPrefijo.trim().toUpperCase() || obtenerPrefijo(desc)).slice(0, 6);
    const cant = Math.max(0.01, Number(newCant) || 1);
    const vu = Math.max(0, limpiarNumero(newValor));
    const iva = normalizarIvaTarifa(newIva);
    if (!desc) { toast('Escribe la descripción del producto.', 'error'); return; }
    if (vu <= 0) { toast('Ingresa un Valor Unitario mayor a 0.', 'error'); return; }

    updateFac(addItemFacIdx, c => {
      c.items.push({
        activo: true,
        prefijo: pref,
        descripcion: desc,
        unidad: newUnidad || '94',
        cantidad: cant,
        valorUnitario: vu,
        ivaPct: iva,
        cantBase: cant,
      });
    });

    if (newGuardarCat) {
      const existe = directorioLgc.some(p => p.descripcion.trim().toUpperCase() === desc);
      if (!existe) {
        guardarDirectorioLgc([
          ...directorioLgc,
          {
            id: `lgc_custom_${Date.now()}`,
            prefijo: pref,
            descripcion: desc,
            unidad: newUnidad || '94',
            valorUnitario: vu,
            ivaPct: iva,
            cantBase: cant,
            categoria: 'Personalizado',
            origenTipo: 'custom',
            origenClave: null,
            origenIndice: -1,
          },
        ]);
      }
    }

    setAddItemFacIdx(null);
    toast(newGuardarCat ? `Ítem "${desc}" agregado y guardado en Productos LGC` : `Ítem "${desc}" agregado a la factura`, 'success');
  };

  const onSelectEmpresa = (nit: string, nombre: string) => {
    setClienteTxt(nombre);
    setNitInput(nit);
    const det = detectarPerfilAsociacion(nit, nombre);
    setTipoCanasta(det.tipo);
    setBadgePerfil(det.badge);
  };

  const agregarFactura = () => {
    const nit = nitInput.trim().replace(/[^0-9]/g, '');
    const val = limpiarNumero(valorInput);
    if (!nit) { toast('Ingresa el NIT del cliente.', 'error'); return; }
    if (!val || val <= 0) { toast('Ingresa un Valor Total mayor a 0.', 'error'); return; }
    const fac = construirFacturaProporcional(nit, val, contratoInput.trim(), tipoCanasta, directorioLgc, clienteTxt.trim());
    setFacturasLgc(prev => [...prev, fac]);
    guardarFacturaLgcEnHistorial(fac);
    setValorInput('');
    toast(`Factura creada para ${fac.cliente.slice(0, 32)}`, 'success');
  };

  const lanzarPreset = (preset: string) => {
    const map: Record<string, { nit: string; nom: string; tipo: string; val: number; con: string }> = {
      rpp_contrato: { nit: '800136100', nom: 'ASOCIACION LOS OSITOS', tipo: 'rpp', val: 3126710, con: 'CONTRATO RPP (113 PAQUETES)' },
      rpp_base: { nit: '800136100', nom: 'ASOCIACION LOS OSITOS', tipo: 'rpp', val: 2700700, con: 'CONTRATO RPP BASE ALIMENTOS (113 PAQUETES)' },
      cosecha_faca: { nit: '800136100', nom: 'ASOCIACION LOS OSITOS', tipo: 'cosecha_faca_anny', val: 10442600, con: 'COSECHA FACA ANNY (SIN FRUVER)' },
      refri_1075: { nit: '800141359', nom: DIRECTORIO_EMPRESAS['800141359'], tipo: 'refrigerios_1075', val: 1004512, con: 'CONTRATO 1075 LA MESA REFRIS' },
      refri_1077: { nit: '800231495', nom: DIRECTORIO_EMPRESAS['800231495'], tipo: 'refrigerios_1077', val: 1087943, con: 'CONTRATO 1077 GIRARDOT REFRIS' },
      rpp_sin_barrera: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'rpp_sin_barrera', val: 2214924, con: '12 RPP MES DE OCTUBRE CHOCONTA' },
      rpp_funza_sin_barrera: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'rpp_funza_sin_barrera', val: 13928852, con: 'RPP FUNZA SIN BARRERA (74 PAQ 1-2 AÑOS + 18 GESTANTES)' },
      viveres_sin_barrera: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'viveres_sin_barrera', val: 40762369, con: 'JHON BALAGUERA - VIVERES' },
      cosecha_sin_barrera: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'viveres_sin_barrera', val: 13725234, con: 'CONTRATO LA GRAN COSECHA' },
      refri_sin_barrera: { nit: '900244596', nom: 'FUNDACION SIN BARRERA', tipo: 'refrigerios_sin_barrera', val: 173537, con: 'REFRIGERIOS CHOCONTA OCTUBRE 52 REFRIGERIOS (MADRE 3)' },
    };
    const p = map[preset];
    if (!p) return;
    const fac = construirFacturaProporcional(p.nit, p.val, p.con, p.tipo, directorioLgc, p.nom);
    setFacturasLgc(prev => [...prev, fac]);
    guardarFacturaLgcEnHistorial(fac);
    toast(`Preset ${p.con} agregado`, 'success');
  };

  const nitFiltroLgc = nitInput.trim().replace(/[^0-9]/g, '');
  const plantillasLgc = plantillasGuardadas
    .filter(p => p.empresa === 'lgc')
    .slice()
    .sort((a, b) => {
      if (!nitFiltroLgc) return 0;
      return (a.nit === nitFiltroLgc ? 0 : 1) - (b.nit === nitFiltroLgc ? 0 : 1);
    });

  const usarPlantillaLgc = (tpl: PlantillaPersonalizada) => {
    const valRaw = limpiarNumero(valorInput);
    const itemsClon = tpl.items.map(it => ({
      ...it,
      cantBase: it.cantidad > 0 ? it.cantidad : (it.cantBase || 1),
    }));
    const totalGuardado = calcularTotalItems(itemsClon);
    const fac: FacturaLgc = {
      id: Date.now() + Math.floor(Math.random() * 10000),
      origen: `Plantilla: ${tpl.nombre}`,
      cliente: tpl.cliente,
      nit: tpl.nit,
      contrato: contratoInput.trim() || tpl.observaciones || '',
      granTotalExcel: valRaw > 0 ? valRaw : totalGuardado,
      tipoCanasta: valRaw > 0 ? 'general' : (tpl.tipoCanasta || 'general'),
      items: itemsClon,
    };
    if (valRaw > 0) {
      recalcularFacturaProporcional(fac, directorioLgc);
      setValorInput('');
    }
    setFacturasLgc(prev => [...prev, fac]);
    guardarFacturaLgcEnHistorial(fac);
    toast(
      valRaw > 0
        ? `Plantilla "${tpl.nombre}" ajustada a ${formatearPesosCol(valRaw)}`
        : `Plantilla "${tpl.nombre}" cargada (${formatearPesosCol(totalGuardado)})`,
      'success'
    );
  };

  const abrirModalGuardarPlantillaLgc = (fIdx: number) => {
    const fac = facturasLgc[fIdx];
    if (!fac) return;
    setTplNombre(`${fac.cliente.split(' ').slice(0, 2).join(' ')} (${fac.items.filter(i => i.activo).length} ítems)`);
    setTplSoloActivos(true);
    setTplModalFacIdx(fIdx);
  };

  const confirmarGuardarPlantillaLgc = () => {
    if (tplModalFacIdx === null) return;
    const fac = facturasLgc[tplModalFacIdx];
    if (!fac) return;
    const itemsBase = tplSoloActivos ? fac.items.filter(i => i.activo) : fac.items;
    if (!itemsBase.length) {
      toast('No hay ítems para guardar en la plantilla.', 'error');
      return;
    }
    guardarPlantillaPersonalizada({
      empresa: 'lgc',
      nombre: tplNombre.trim() || `Plantilla ${fac.nit}`,
      nit: fac.nit,
      cliente: fac.cliente,
      tipoCanasta: fac.tipoCanasta || 'general',
      observaciones: fac.contrato || '',
      items: itemsBase.map(it => ({ ...it })),
    });
    setTplModalFacIdx(null);
  };

  const procesarLotePegado = () => {
    const lineas = pasteLoteTxt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const nuevas: FacturaLgc[] = [];
    lineas.forEach(linea => {
      const partes = linea.split(/[,;\t]+/).map(x => x.trim());
      if (partes.length < 2) return;
      const cliOrNit = partes[0];
      const valNum = Number(partes[1].replace(/[^0-9]/g, ''));
      const con = partes[2] || '';
      if (valNum <= 0) return;
      let nitFinal = cliOrNit;
      if (!/^[0-9]+$/.test(cliOrNit)) {
        const busq = cliOrNit.toUpperCase();
        const found = Object.entries(DIRECTORIO_EMPRESAS).find(([, nom]) => nom.toUpperCase().includes(busq));
        if (found) nitFinal = found[0];
      }
      const fac = construirFacturaProporcional(nitFinal, valNum, con, null, directorioLgc);
      nuevas.push(fac);
      guardarFacturaLgcEnHistorial(fac);
    });
    if (nuevas.length) {
      setFacturasLgc(prev => [...prev, ...nuevas]);
      setPasteLoteTxt('');
      setPasteOpen(false);
      toast(`${nuevas.length} facturas creadas en la mesa`, 'success');
    } else {
      toast('No se encontraron líneas válidas (Formato: Nombre o NIT, Valor)', 'warning');
    }
  };

  const procesarArchivosExcel = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const cargadas: FacturaLgc[] = [];
      for (const file of Array.from(files)) {
        if (file.name.toLowerCase().endsWith('.xlsx')) {
          const buf = await file.arrayBuffer();
          const hojas = await leerXlsxNativo(buf);
          hojas.forEach(rows => cargadas.push(...extraerFacturasLgc(rows, file.name, directorioLgc)));
        } else {
          const txt = await file.text();
          cargadas.push(...extraerFacturasLgc(parsearTextoTabla(txt), file.name, directorioLgc));
        }
      }
      if (cargadas.length) {
        cargadas.forEach(guardarFacturaLgcEnHistorial);
        setFacturasLgc(prev => [...prev, ...cargadas]);
        toast(`Cargadas ${cargadas.length} factura(s) desde archivo`, 'success');
      } else {
        toast('No se detectaron tablas de factura en el archivo.', 'warning');
      }
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Error leyendo archivo', 'error');
    }
  };

  const procesarTablaManual = () => {
    if (!txtTabla.trim()) return;
    const res = extraerFacturasLgc(parsearTextoTabla(txtTabla), 'Pegado manual', directorioLgc);
    if (res.length) {
      res.forEach(guardarFacturaLgcEnHistorial);
      setFacturasLgc(prev => [...prev, ...res]);
      setTxtTabla('');
      toast(`Extraídas ${res.length} factura(s)`, 'success');
    } else {
      toast('No se detectaron facturas válidas en el texto.', 'warning');
    }
  };

  const updateFac = (idx: number, updater: (clone: FacturaLgc) => void) => {
    setFacturasLgc(prev => prev.map((f, i) => {
      if (i !== idx) return f;
      const clone: FacturaLgc = JSON.parse(JSON.stringify(f));
      updater(clone);
      return clone;
    }));
  };

  const totalGeneral = facturasLgc.reduce((s, f) => s + calcularTotalItems(f.items), 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
      className="space-y-5"
    >
      <ResumenMensualBar empresa="lgc" />
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 m-0">Facturador FacturaTech (73 Columnas DIAN)</h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Cálculo proporcional exacto con cantidades enteras, RPP, Refrigerios y Canastas La Gran Cosecha.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label className="block text-[10.5px] font-bold text-slate-500 mb-0.5">Fecha Emisión / Vencimiento</label>
            <input
              type="date"
              value={fechaVencLgc}
              onChange={e => setFechaVencLgc(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold"
            />
          </div>
          {facturasLgc.length > 0 && (
            <>
              <button
                type="button"
                onClick={async () => {
                  const { blob, filename } = await generarZipFacturasBlob(facturasLgc, fechaVencLgc);
                  descargarBlob(blob, filename);
                  toast(`ZIP descargado: ${filename}`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition"
              >
                <FileArchive className="w-4 h-4" /> Descargar Todo (.ZIP)
              </button>
              <button
                type="button"
                onClick={() => {
                  const nom = facturasLgc.length === 1
                    ? obtenerNombreArchivoFactura(facturasLgc[0], fechaVencLgc)
                    : `FacturaTech_Lote_${facturasLgc.length}_${fechaVencLgc}.csv`;
                  descargarArchivoTexto(generarCSVFacturatech(facturasLgc, fechaVencLgc), nom);
                  toast('CSV consolidado descargado', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer transition"
              >
                <Download className="w-4 h-4" /> CSV Consolidado
              </button>
            </>
          )}
        </div>
      </div>

      {/* Card A: Creador Proporcional */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
            <Calculator className="w-4 h-4 text-emerald-600" /> A. Crear Factura Proporcional por Valor Total
          </h2>
          <button
            type="button"
            onClick={() => setPasteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer transition"
          >
            <Zap className="w-3.5 h-3.5" /> Cargar Lote Rápido (Excel)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Asociación / Cliente</label>
            <ClienteAutocomplete value={clienteTxt} onChange={setClienteTxt} onSelect={onSelectEmpresa} />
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
                if (encontrado) {
                  setClienteTxt(encontrado);
                  const det = detectarPerfilAsociacion(digits, encontrado);
                  setTipoCanasta(det.tipo);
                  setBadgePerfil(det.badge);
                }
              }}
              placeholder="Ej: 800136100"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Tipo Canasta</label>
            <select
              value={tipoCanasta}
              onChange={e => setTipoCanasta(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
            >
              <option value="auto">🤖 Auto-detectar por NIT</option>
              <option value="completo">🛒 Canasta Completa (39)</option>
              <option value="viveres_sin_barrera">🛒 Víveres Sin Barrera (39)</option>
              <option value="cosecha_faca_anny">🌾 Cosecha Faca Anny (42)</option>
              <option value="rpp_sin_barrera">📦 RPP Chocontá (12 Paq)</option>
              <option value="rpp_funza_sin_barrera">📦 RPP Funza (74 + 18 Paq)</option>
              <option value="rpp">📦 RPP General (113 Paq)</option>
              <option value="refrigerios_sin_barrera">🥤 Refris Chocontá (30)</option>
              <option value="refrigerios_1075">🥤 Refris 1075 La Mesa</option>
              <option value="refrigerios_1077">🥤 Refris 1077 Girardot</option>
              <option value="solo_carnes">🥩 Solo Carnes</option>
              <option value="sin_huevos">🥚 Sin Huevos</option>
              <option value="sin_arepas">🌽 Sin Arepas</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-bold text-slate-700 mb-1">Valor Objetivo ($)</label>
            <input
              type="text"
              value={valorInput}
              onChange={e => setValorInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') agregarFactura(); }}
              placeholder="Ej: 13725234"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold text-emerald-800"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={agregarFactura}
              className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition"
            >
              <Plus className="w-4 h-4" /> Calcular
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={contratoInput}
            onChange={e => setContratoInput(e.target.value)}
            placeholder="Contrato / Referencia opcional (ej: 12 RPP MES DE OCTUBRE CHOCONTA)"
            className="flex-1 min-w-[240px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
          {badgePerfil && <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">{badgePerfil}</span>}
        </div>

        {/* Presets Rápidos */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-bold text-slate-400 mr-1">PRESETS RÁPIDOS:</span>
          {[
            ['rpp_contrato', 'RPP Los Ositos $3.126.710'],
            ['cosecha_faca', 'Cosecha Faca Anny $10.442.600'],
            ['viveres_sin_barrera', 'Víveres Sin Barrera $40.762.369'],
            ['cosecha_sin_barrera', 'Cosecha Sin Barrera $13.725.234'],
            ['rpp_sin_barrera', 'RPP Chocontá $2.214.924'],
            ['rpp_funza_sin_barrera', 'RPP Funza $13.928.852'],
            ['refri_sin_barrera', 'Refris Chocontá $173.537'],
            ['refri_1075', 'Refris 1075 $1.004.512'],
            ['refri_1077', 'Refris 1077 $1.087.943'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => lanzarPreset(k)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200 border border-slate-200 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Plantillas Personalizadas por NIT */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-bold text-amber-600 inline-flex items-center gap-1 mr-1">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            PLANTILLAS POR NIT:
          </span>
          {plantillasLgc.length === 0 ? (
            <span className="text-[11px] text-slate-400">
              Edita una factura abajo y pulsa &quot;Plantilla&quot; para guardarla por NIT y reutilizarla aquí.
            </span>
          ) : (
            plantillasLgc.map(tpl => {
              const coincideNit = Boolean(nitFiltroLgc && tpl.nit === nitFiltroLgc);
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
                    onClick={() => usarPlantillaLgc(tpl)}
                    title={`NIT ${tpl.nit} · ${tpl.cliente} · ${tpl.items.filter(i => i.activo).length} ítems · Clic para cargar${valorInput ? ` y cuadrar a ${valorInput}` : ''}`}
                    className="px-2.5 py-1 font-bold hover:text-emerald-700 cursor-pointer inline-flex items-center gap-1.5"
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

      {/* Card B: Importar Excel o Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-5 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 hover:bg-emerald-50/30 transition">
          <Upload className="w-7 h-7 text-emerald-600 mb-2" />
          <div className="text-xs font-extrabold text-slate-800">Subir Excel (.xlsx) o CSV</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Soporta tablas multi-columna (Granos/Carnes/Lácteos/Panes) y liquidaciones</div>
          <input type="file" accept=".xlsx,.csv,.tsv,.txt" multiple className="hidden" onChange={e => procesarArchivosExcel(e.target.files)} />
        </label>

        <div className="flex flex-col gap-2">
          <textarea
            value={txtTabla}
            onChange={e => setTxtTabla(e.target.value)}
            placeholder="O pega aquí una tabla copiada directo de Excel..."
            className="w-full h-24 p-2.5 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50"
          />
          <button
            type="button"
            onClick={procesarTablaManual}
            className="self-end px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            Procesar Tabla Pegada
          </button>
        </div>
      </div>

      {/* Facturas en Mesa de Trabajo */}
      {facturasLgc.length > 0 && (
        <div className="space-y-4">
          <div className="bg-emerald-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div>
              <div className="text-xs text-emerald-200 font-semibold">MESA DE TRABAJO FACTURATECH</div>
              <div className="text-base font-extrabold">
                {facturasLgc.length} factura(s) · Total: {fmtCOP(totalGeneral)}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="text" value={consecPys} onChange={e => setConsecPys(e.target.value)} placeholder="LC871" className="w-20 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-bold text-white placeholder-white/60" />
              <input type="text" value={mesPys} onChange={e => setMesPys(e.target.value.toUpperCase())} placeholder="MES" className="w-28 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs font-bold text-white" />
              <button
                type="button"
                onClick={() => enviarFacturasLgcAPazYSalvo(facturasLgc, consecPys, mesPys, '')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-extrabold cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" /> Generar Paz y Salvos ({facturasLgc.length})
              </button>
              <button
                type="button"
                onClick={() => setFacturasLgc([])}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-red-500 text-xs font-bold cursor-pointer transition"
              >
                Limpiar Todo
              </button>
            </div>
          </div>

          <AnimatePresence>
            {facturasLgc.map((fac, fIdx) => {
              const total = calcularTotalItems(fac.items);
              const diff = fac.granTotalExcel ? Math.round((total - fac.granTotalExcel) * 100) / 100 : 0;
              return (
                <motion.div
                  key={fac.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
                >
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold text-emerald-700">{fac.origen}</div>
                      <h3 className="text-sm font-extrabold text-slate-900 m-0">{fac.cliente}</h3>
                      <div className="text-xs text-slate-500 font-medium">
                        NIT: <strong className="text-slate-700">{fac.nit}</strong> · {fac.contrato}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {fac.tipoCanasta === 'rpp_funza_sin_barrera' && (
                        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
                          <span>1-2 años:</span>
                          <input
                            type="number"
                            value={fac.paqFunza1 ?? 74}
                            onChange={e => updateFac(fIdx, c => { c.paqFunza1 = Math.max(0, Number(e.target.value) || 0); recalcularRppFunzaSinBarrera(c, directorioLgc); })}
                            className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-center font-bold"
                          />
                          <span>Gestantes:</span>
                          <input
                            type="number"
                            value={fac.paqFunza2 ?? 18}
                            onChange={e => updateFac(fIdx, c => { c.paqFunza2 = Math.max(0, Number(e.target.value) || 0); recalcularRppFunzaSinBarrera(c, directorioLgc); })}
                            className="w-14 px-1.5 py-0.5 border border-slate-300 rounded text-center font-bold"
                          />
                        </div>
                      )}

                      <div className="text-right">
                        <div className="text-sm font-black text-emerald-800">{formatearPesosCol(total)}</div>
                        <div className={`text-[10.5px] font-bold ${Math.abs(diff) <= 1 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          Dif. objetivo: {formatearPesosCol(diff)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateFac(fIdx, c => recalcularFacturaProporcional(c, directorioLgc))}
                        className="p-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        title="Recalcular al objetivo"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nom = obtenerNombreArchivoFactura(fac, fechaVencLgc);
                          descargarArchivoTexto(generarCSVFacturatech([fac], fechaVencLgc), nom);
                          toast(`CSV descargado: ${nom}`, 'success');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
                      </button>

                      <button
                        type="button"
                        onClick={() => abrirModalGuardarPlantillaLgc(fIdx)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer"
                        title="Guardar ítems y precios como plantilla para este NIT"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" /> Plantilla
                      </button>

                      <button
                        type="button"
                        onClick={() => setFacturasLgc(prev => prev.filter((_, i) => i !== fIdx))}
                        className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        title="Quitar de la mesa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-96 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
                        <tr>
                          <th className="p-2 text-center w-9"><CheckSquare className="w-3.5 h-3.5 mx-auto" /></th>
                          <th className="p-2 w-16">Prefijo</th>
                          <th className="p-2">Descripción Producto</th>
                          <th className="p-2 w-20">Und</th>
                          <th className="p-2 text-right w-24">Cant.</th>
                          <th className="p-2 text-right w-28">V. Unitario</th>
                          <th className="p-2 text-center w-20">IVA %</th>
                          <th className="p-2 text-right w-28">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fac.items.map((it, iIdx) => {
                          const { total: linTot } = calcularLinea(it.cantidad, it.valorUnitario, it.ivaPct);
                          return (
                            <tr key={iIdx} className={`border-b border-slate-100 ${it.activo ? 'hover:bg-slate-50' : 'opacity-45 bg-slate-50'}`}>
                              <td className="p-1.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={it.activo}
                                  onChange={e => updateFac(fIdx, c => { c.items[iIdx].activo = e.target.checked; })}
                                  className="accent-emerald-600 cursor-pointer"
                                />
                              </td>
                              <td className="p-1.5 font-mono font-bold text-slate-600">{it.prefijo}</td>
                              <td className="p-1.5">
                                <input
                                  type="text"
                                  value={it.descripcion}
                                  onChange={e => updateFac(fIdx, c => {
                                    c.items[iIdx].descripcion = e.target.value.toUpperCase();
                                    c.items[iIdx].prefijo = obtenerPrefijo(e.target.value);
                                  })}
                                  className="w-full px-2 py-1 bg-transparent hover:bg-white focus:bg-white border border-transparent focus:border-slate-300 rounded text-xs font-medium"
                                />
                              </td>
                              <td className="p-1.5">
                                <select
                                  value={it.unidad}
                                  onChange={e => updateFac(fIdx, c => { c.items[iIdx].unidad = e.target.value; })}
                                  className="px-1.5 py-1 bg-white border border-slate-200 rounded text-[11px] font-semibold"
                                >
                                  {UNIDADES_DIAN_CATALOGO.map(u => <option key={u} value={u}>{u}</option>)}
                                </select>
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="number"
                                  value={it.cantidad}
                                  onChange={e => updateFac(fIdx, c => { c.items[iIdx].cantidad = Math.max(0, Number(e.target.value) || 0); })}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-right font-bold"
                                />
                              </td>
                              <td className="p-1.5">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={it.valorUnitario}
                                  onChange={e => updateFac(fIdx, c => { c.items[iIdx].valorUnitario = Math.max(0, Number(e.target.value) || 0); })}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-right font-semibold"
                                />
                              </td>
                              <td className="p-1.5 text-center">
                                <select
                                  value={it.ivaPct}
                                  onChange={e => updateFac(fIdx, c => { c.items[iIdx].ivaPct = normalizarIvaTarifa(e.target.value); })}
                                  className="px-1.5 py-1 bg-white border border-slate-200 rounded text-[11px]"
                                >
                                  <option value={0}>0%</option>
                                  <option value={5}>5%</option>
                                  <option value={19}>19%</option>
                                </select>
                              </td>
                              <td className="p-1.5 text-right font-bold text-slate-800">{fmtCOP(linTot)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {fac.items.filter(i => i.activo).length} de {fac.items.length} ítems activos
                    </span>
                    <button
                      type="button"
                      onClick={() => abrirModalAgregarItemLgc(fIdx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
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

      {/* Modal Lote Pegado */}
      <AnimatePresence>
        {pasteOpen && (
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
              className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200"
            >
              <h3 className="text-base font-extrabold text-slate-900 mb-1">⚡ Cargar Lote de Facturas Proporcionales</h3>
              <p className="text-xs text-slate-500 mb-3">
                Pega una por línea en formato: <strong>Nombre o NIT, Valor Objetivo</strong>
              </p>
              <textarea
                value={pasteLoteTxt}
                onChange={e => setPasteLoteTxt(e.target.value)}
                placeholder={'Fundacion Sin Barrera, 24500000\nChaparral, 11200000\n901753677, 16979205'}
                className="w-full h-40 p-3 border border-slate-300 rounded-xl text-xs font-mono mb-4"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPasteOpen(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">Cancelar</button>
                <button type="button" onClick={procesarLotePegado} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Calcular Todas</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Guardar Plantilla por NIT */}
      <AnimatePresence>
        {tplModalFacIdx !== null && facturasLgc[tplModalFacIdx] && (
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
                    NIT <span className="font-mono font-bold">{facturasLgc[tplModalFacIdx].nit}</span> · {facturasLgc[tplModalFacIdx].cliente}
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
                  placeholder="Ej. Cosecha Sin Barrera personalizada..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={tplSoloActivos}
                  onChange={e => setTplSoloActivos(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span>
                  Guardar solo ítems activos ({facturasLgc[tplModalFacIdx].items.filter(i => i.activo).length} de {facturasLgc[tplModalFacIdx].items.length})
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTplModalFacIdx(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                  Cancelar
                </button>
                <button type="button" onClick={confirmarGuardarPlantillaLgc} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                  Guardar Plantilla
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Agregar Ítem Manual LGC */}
      <AnimatePresence>
        {addItemFacIdx !== null && facturasLgc[addItemFacIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={confirmarAgregarItemLgc}
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.94 }}
              className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-200 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    Agregar Ítem a Factura
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[330px]">{facturasLgc[addItemFacIdx].cliente}</p>
                </div>
                <button type="button" onClick={() => setAddItemFacIdx(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Cargar desde catálogo LGC (opcional)</label>
                <select
                  defaultValue=""
                  onChange={e => {
                    const found = directorioLgc.find(p => p.id === e.target.value);
                    if (found) {
                      setNewDesc(found.descripcion);
                      setNewPrefijo(found.prefijo);
                      setNewUnidad(found.unidad);
                      setNewValor(String(found.valorUnitario));
                      setNewIva(String(found.ivaPct));
                    }
                  }}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                >
                  <option value="">-- Elegir producto existente --</option>
                  {directorioLgc.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.descripcion} ({formatearPesosCol(p.valorUnitario)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción Producto *</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={e => {
                    const v = e.target.value;
                    setNewDesc(v);
                    setNewPrefijo(obtenerPrefijo(v));
                  }}
                  placeholder="Ej: LECHE DESLACTOSADA / AVENA..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Prefijo</label>
                  <input
                    type="text"
                    value={newPrefijo}
                    onChange={e => setNewPrefijo(e.target.value.toUpperCase().slice(0, 6))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Unidad DIAN</label>
                  <select
                    value={newUnidad}
                    onChange={e => setNewUnidad(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    {UNIDADES_DIAN_CATALOGO.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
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
                    placeholder="3500"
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
                  className="accent-emerald-600 rounded"
                />
                <span>Guardar también en mi catálogo de Productos LGC</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAddItemFacIdx(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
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
