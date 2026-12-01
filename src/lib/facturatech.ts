import JSZip from 'jszip';
import {
  DIRECTORIO_EMPRESAS,
  PLANTILLA_39_DEFAULT,
  PLANTILLAS_REFRIGERIOS_DEFAULT,
  ProductoDirectorioLgc,
} from '../data/lgcData';
import {
  buscarPrecioHistoricoFamis,
  calcularLinea,
  calcularTotalItems,
  detectarUnidad,
  formatearNum,
  ItemFacturaComun,
  limpiarDesc,
  limpiarNumero,
  normalizarIvaTarifa,
  obtenerPrefijo,
} from './formatters';

export interface FacturaLgc {
  id: number;
  fechaCreacion?: string;
  origen: string;
  cliente: string;
  nit: string;
  contrato: string;
  granTotalExcel: number;
  tipoCanasta: string;
  paqFunza1?: number;
  paqFunza2?: number;
  items: ItemFacturaComun[];
}

export function obtenerPlantillasActivasLgc(directorio: ProductoDirectorioLgc[]) {
  const base39 = PLANTILLA_39_DEFAULT.map(x => ({ ...x }));
  const refris: Record<string, typeof base39> = {};
  Object.entries(PLANTILLAS_REFRIGERIOS_DEFAULT).forEach(([k, arr]) => {
    refris[k] = arr.map(x => ({ ...x }));
  });

  directorio.forEach(p => {
    if (p.origenTipo === 'base39' && base39[p.origenIndice]) {
      Object.assign(base39[p.origenIndice], {
        prefijo: p.prefijo,
        descripcion: p.descripcion,
        unidad: p.unidad,
        valorUnitario: p.valorUnitario,
        ivaPct: p.ivaPct,
        cantBase: p.cantBase,
      });
    } else if (p.origenTipo === 'refri' && p.origenClave && refris[p.origenClave]?.[p.origenIndice]) {
      Object.assign(refris[p.origenClave][p.origenIndice], {
        prefijo: p.prefijo,
        descripcion: p.descripcion,
        unidad: p.unidad,
        valorUnitario: p.valorUnitario,
        ivaPct: p.ivaPct,
        cantBase: p.cantBase,
      });
    }
  });
  return { base39, refris };
}

export function detectarPerfilAsociacion(nit: string, nombre: string): { tipo: string; badge: string } {
  const nom = (nombre || '').toUpperCase();
  if (nom.includes('VERBENAL') || nom.includes('REFUGIO') || nom.includes('VERVENAL') || nit === '800229362' || nit === '800138259') {
    return { tipo: 'solo_carnes', badge: '🥩 Regla auto-detectada: Solo Carnes / Proteínas' };
  }
  if (nit === '901753677' || nom.includes('APOSENTO')) {
    return { tipo: 'sin_arepas', badge: '🌽 Regla auto-detectada: Canasta Sin Arepas (38 ítems)' };
  }
  if (nit === '800136100' || nom.includes('OSITOS')) {
    return { tipo: 'cosecha_faca_anny', badge: '🌾 Regla auto-detectada: Cosecha Faca Anny / Los Ositos (Sin Fruver)' };
  }
  if (nit === '900244596' || nom.includes('SIN BARRERA')) {
    return { tipo: 'viveres_sin_barrera', badge: '🛒 Regla auto-detectada: Víveres Sin Barrera (39 ítems)' };
  }
  if (nit === '800141359' || nom.includes('CHAPARRAL')) {
    return { tipo: 'refrigerios_1075', badge: '🥤 Contrato 1075 La Mesa: Pan, Galleta, Mantecada, Fruta y Lácteos' };
  }
  if (nit === '800231495' || nom.includes('SANTA TERESITA')) {
    return { tipo: 'refrigerios_1077', badge: '🥤 Contrato 1077 Girardot: Solo Pan (sin galleta/mantecada), Fruta y Lácteos' };
  }
  return { tipo: 'completo', badge: '🛒 Canasta completa estándar (39 ítems)' };
}

export function recalcularRppFunzaSinBarrera(fac: FacturaLgc, directorio: ProductoDirectorioLgc[]) {
  const { refris } = obtenerPlantillasActivasLgc(directorio);
  const n1 = Math.max(0, parseInt(String(fac.paqFunza1 ?? 74), 10) || 0);
  const n2 = Math.max(0, parseInt(String(fac.paqFunza2 ?? 18), 10) || 0);
  fac.paqFunza1 = n1;
  fac.paqFunza2 = n2;

  const tpl = refris['rpp_funza_sin_barrera'] || [];
  let totAlimentos = 0;
  fac.items.forEach((it, idx) => {
    const ref = tpl[idx] || {};
    if (it.p1 === undefined && ref.p1 !== undefined) it.p1 = ref.p1;
    if (it.p2 === undefined && ref.p2 !== undefined) it.p2 = ref.p2;
    if (!it.rolFunza && ref.rolFunza) it.rolFunza = ref.rolFunza;

    if (it.p1 !== undefined || it.p2 !== undefined) {
      const cant = (it.p1 || 0) * n1 + (it.p2 || 0) * n2;
      it.cantidad = cant;
      it.cantBase = cant;
      it.activo = cant > 0;
      if (it.activo) {
        totAlimentos += calcularLinea(it.cantidad, it.valorUnitario, it.ivaPct).total;
      }
    }
  });
  totAlimentos = Math.round(totAlimentos * 100) / 100;

  const itEmp1 = fac.items.find(i => i.rolFunza === 'emp1' || i.descripcion.toUpperCase().includes('EMPAQUE PRIMARIO'));
  const itEmp2 = fac.items.find(i => i.rolFunza === 'emp2' || i.descripcion.toUpperCase().includes('EMPAQUE SECUNDARIO'));
  const itTrans = fac.items.find(i => i.rolFunza === 'trans' || i.descripcion.toUpperCase().includes('TRANSPORTE'));

  const objetivo = Number(fac.granTotalExcel) || 0;
  const gap = objetivo > 0 ? Math.round((objetivo - totAlimentos) * 100) / 100 : 0;

  let vEmp1 = 0, vEmp2 = 0, vTrans = 0;
  if (gap > 0) {
    if (Math.abs(gap - 2982250.4) < 1) {
      vEmp1 = 600000;
      vEmp2 = 380000;
      vTrans = Math.round((gap - 980000) * 100) / 100;
    } else if (gap >= 100000) {
      vEmp1 = Math.round((gap * 0.20) / 1000) * 1000;
      vEmp2 = Math.round((gap * 0.13) / 1000) * 1000;
      vTrans = Math.round((gap - vEmp1 - vEmp2) * 100) / 100;
    } else {
      vTrans = gap;
    }
  }

  [[itEmp1, vEmp1], [itEmp2, vEmp2], [itTrans, vTrans]].forEach(([item, val]) => {
    if (!item) return;
    (item as ItemFacturaComun).cantidad = 1;
    (item as ItemFacturaComun).cantBase = 1;
    (item as ItemFacturaComun).valorUnitario = (val as number) > 0 ? (val as number) : 0;
    (item as ItemFacturaComun).activo = (val as number) > 0;
  });

  fac.contrato = `RPP FUNZA SIN BARRERA (${n1} PAQ 1-2 AÑOS + ${n2} GESTANTES)`;
}

export function cuadrarRefrigeriosSinBarrera(items: ItemFacturaComun[], valRaw: number) {
  if (!items.length) return;
  items.forEach(it => {
    it.activo = true;
    if (it.cantBase) it.cantidad = it.cantBase;
  });
  if (Math.abs(valRaw - 173537) <= 10) {
    const pQ16 = items.find(i => i.descripcion.toUpperCase().includes('QUESO') && i.descripcion.includes('16'));
    if (pQ16) pQ16.valorUnitario = 750;
    const pPera70 = items.find(i => i.descripcion.toUpperCase().includes('PERA CRIOLLA 70'));
    if (pPera70) pPera70.valorUnitario = 749.26;
    return;
  }
  if (Math.abs(valRaw - 116804) <= 10) {
    if (items.length === 23) {
      const cant35 = [11, 5, 3, 3, 5, 17, 10, 3, 3, 5, 4, 3, 5, 4, 3, 5, 9, 3, 4, 5, 3, 4, 5];
      items.forEach((it, idx) => { if (cant35[idx]) it.cantidad = cant35[idx]; });
    }
    const pQ16 = items.find(i => i.descripcion.toUpperCase().includes('QUESO') && i.descripcion.includes('16'));
    if (pQ16) pQ16.valorUnitario = 803;
    const pPera55 = items.find(i => i.descripcion.toUpperCase().includes('PERA CRIOLLA 55'));
    if (pPera55) pPera55.valorUnitario = 750.02;
    return;
  }
  const totActual = calcularTotalItems(items);
  if (valRaw > 0 && totActual > 0 && Math.abs(totActual - valRaw) > 0.05) {
    const factor = valRaw / totActual;
    items.forEach(it => {
      it.valorUnitario = Math.max(1, Math.round((it.valorUnitario * factor) * 100) / 100);
    });
    const diffP = valRaw - calcularTotalItems(items);
    if (Math.abs(diffP) > 0.001) {
      const itAdj = items.find(i => i.ivaPct === 0 && i.cantidad > 0) || items[0];
      if (itAdj && itAdj.cantidad > 0) {
        itAdj.valorUnitario = Math.round((itAdj.valorUnitario + (diffP / itAdj.cantidad)) * 100) / 100;
      }
    }
  }
}

export function recalcularFacturaProporcional(fac: FacturaLgc, directorio: ProductoDirectorioLgc[]) {
  const valRaw = Number(fac.granTotalExcel) || 0;
  if (valRaw <= 0) return;

  if (fac.tipoCanasta === 'rpp_funza_sin_barrera') {
    recalcularRppFunzaSinBarrera(fac, directorio);
    return;
  }

  if (fac.tipoCanasta === 'rpp_sin_barrera') {
    fac.items.forEach(it => { it.cantidad = it.cantBase || 1; });
    if (Math.abs(valRaw - 2214924) <= 5) {
      const pPasta = fac.items.find(i => i.prefijo === 'PAS' || i.descripcion.includes('PASTA'));
      const pTransp = fac.items.find(i => i.prefijo === 'TRA' || i.descripcion.includes('TRANSPORTE'));
      if (pPasta) pPasta.valorUnitario = 6152.71;
      if (pTransp) pTransp.valorUnitario = 15498.16;
      const diffP = 2214924 - calcularTotalItems(fac.items);
      if (Math.abs(diffP) > 0.001) {
        const itAdj = fac.items.find(i => i.prefijo === 'AHU' || i.descripcion.includes('AHUYAMA')) || fac.items[0];
        if (itAdj && itAdj.cantidad > 0) {
          itAdj.valorUnitario = Math.round((itAdj.valorUnitario + (diffP / itAdj.cantidad)) * 100) / 100;
        }
      }
      return;
    }
  }

  if (fac.tipoCanasta === 'refrigerios_sin_barrera' || (fac.nit === '900244596' && (Math.abs(valRaw - 116804) <= 10 || Math.abs(valRaw - 173537) <= 10))) {
    cuadrarRefrigeriosSinBarrera(fac.items, valRaw);
    return;
  }

  if (fac.tipoCanasta === 'viveres_sin_barrera' || (fac.nit === '900244596' && (Math.abs(valRaw - 40762369) <= 10 || Math.abs(valRaw - 13725234) <= 10))) {
    if (Math.abs(valRaw - 40762369) <= 10) {
      const cantOficiales = [886, 1326, 847, 423, 2115, 847, 1692, 1268, 34, 34, 425, 5035, 759, 185, 34, 23, 185, 99, 63, 14, 14, 104, 136, 34, 732, 34, 271, 34, 34, 31, 68, 68, 68, 169, 68, 202, 68, 75, 36];
      fac.items.forEach((it, idx) => { it.activo = true; it.cantidad = cantOficiales[idx] || it.cantidad; });
      return;
    }
    if (Math.abs(valRaw - 13725234) <= 10) {
      const cantCosechaSB = [300, 436, 285, 142, 717, 285, 570, 427, 11, 11, 143, 1685, 256, 64, 11, 8, 62, 33, 9, 5, 5, 35, 46, 11, 246, 11, 99, 11, 11, 10, 23, 23, 23, 57, 29, 72, 23, 25, 14];
      fac.items.forEach((it, idx) => { it.activo = true; it.cantidad = cantCosechaSB[idx] || it.cantidad; });
      return;
    }
  }

  if (fac.tipoCanasta === 'cosecha_faca_anny' && Math.abs(valRaw - 10442600) <= 10) {
    fac.items.forEach(it => {
      it.activo = true;
      if (it.cantBase) it.cantidad = it.cantBase;
    });
    return;
  }

  if (fac.tipoCanasta === 'rpp') {
    let numPaquetes = 113;
    const mPaq = (fac.contrato || '').match(/(\d+)\s*(?:PAQ|PAQUETE|RPP)/i);
    if (mPaq) {
      numPaquetes = parseInt(mPaq[1], 10);
    } else if (valRaw) {
      if (Math.abs(valRaw - 3126710) < 100 || Math.abs(valRaw - 2700700) < 100) {
        numPaquetes = 113;
      } else if (valRaw > 100000) {
        const p27 = Math.round(valRaw / 27670);
        const p23 = Math.round(valRaw / 23900);
        numPaquetes = Math.abs(valRaw - p27 * 27670) < Math.abs(valRaw - p23 * 23900) ? p27 : p23;
      }
    }
    if (!numPaquetes || numPaquetes <= 0) numPaquetes = 113;

    fac.items.forEach(it => {
      const ratio = it.prefijo === 'HUE' || it.descripcion.includes('HUEVO') ? 15 : 1;
      it.cantidad = numPaquetes * ratio;
    });

    if (numPaquetes === 113 && Math.abs(valRaw - 3126710) <= 5) {
      const setVu = (pred: (i: ItemFacturaComun) => boolean, v: number) => {
        const found = fac.items.find(pred);
        if (found) found.valorUnitario = v;
      };
      setVu(i => i.prefijo === 'ARR' || i.descripcion.includes('ARROZ'), 2670);
      setVu(i => i.prefijo === 'LEC' || i.descripcion.includes('LECHE'), 6040);
      setVu(i => i.prefijo === 'ARE' || i.descripcion.includes('AREPA'), 2670);
      setVu(i => i.prefijo === 'SPA' || i.descripcion.includes('SPAGUETTI'), 2370);
      setVu(i => i.prefijo === 'ARV' || i.descripcion.includes('ARVERJA'), 2670);
      setVu(i => i.prefijo === 'HUE' || i.descripcion.includes('HUEVO'), 750);
      return;
    }

    if (numPaquetes === 113 && Math.abs(valRaw - 2700700) <= 5) {
      const setVu = (pred: (i: ItemFacturaComun) => boolean, v: number) => {
        const found = fac.items.find(pred);
        if (found) found.valorUnitario = v;
      };
      setVu(i => i.prefijo === 'ARR' || i.descripcion.includes('ARROZ'), 2300);
      setVu(i => i.prefijo === 'LEC' || i.descripcion.includes('LECHE'), 5200);
      setVu(i => i.prefijo === 'ARE' || i.descripcion.includes('AREPA'), 2300);
      setVu(i => i.prefijo === 'SPA' || i.descripcion.includes('SPAGUETTI'), 2050);
      setVu(i => i.prefijo === 'ARV' || i.descripcion.includes('ARVERJA'), 2300);
      setVu(i => i.prefijo === 'HUE' || i.descripcion.includes('HUEVO'), 650);
      return;
    }

    const totalBase = calcularTotalItems(fac.items);
    const factor = valRaw / (totalBase || 1);
    fac.items.forEach(it => { it.valorUnitario = Math.round(it.valorUnitario * factor); });
    const diff = valRaw - calcularTotalItems(fac.items);
    if (diff !== 0) {
      const itAj = fac.items.find(i => i.prefijo === 'LEC' || i.descripcion.includes('LECHE')) || fac.items[0];
      if (itAj && itAj.cantidad > 0) {
        itAj.valorUnitario = Math.round((itAj.valorUnitario + diff / itAj.cantidad) * 100) / 100;
      }
    }
    return;
  }

  // Algoritmo proporcional entero general (3 pasos)
  const indicesActivos: number[] = [];
  fac.items.forEach((it, idx) => { if (it.activo) indicesActivos.push(idx); });
  if (!indicesActivos.length) return;

  let totalBaseActivos = 0;
  indicesActivos.forEach(idx => {
    const it = fac.items[idx];
    totalBaseActivos += calcularLinea(it.cantBase || 10, it.valorUnitario, it.ivaPct).total;
  });
  if (totalBaseActivos <= 0) totalBaseActivos = 1;
  const factor = valRaw / totalBaseActivos;

  indicesActivos.forEach(idx => {
    const it = fac.items[idx];
    it.cantidad = Math.max(1, Math.round((it.cantBase || 10) * factor));
  });

  const candidatos = indicesActivos.slice().sort((a, b) => {
    const puA = fac.items[a].valorUnitario * (1 + fac.items[a].ivaPct / 100);
    const puB = fac.items[b].valorUnitario * (1 + fac.items[b].ivaPct / 100);
    return puA - puB;
  });

  for (let iter = 0; iter < 500; iter++) {
    const actual = calcularTotalItems(fac.items);
    const diff = valRaw - actual;
    if (Math.abs(diff) < 50) break;
    let mejorIdx = -1, mejorPaso = 0, menorErr = Math.abs(diff);
    for (const idx of candidatos) {
      const pu = fac.items[idx].valorUnitario * (1 + fac.items[idx].ivaPct / 100);
      const paso = diff > 0 ? 1 : -1;
      if (fac.items[idx].cantidad + paso < 1) continue;
      const err = Math.abs(diff - paso * pu);
      if (err < menorErr) { menorErr = err; mejorIdx = idx; mejorPaso = paso; }
    }
    if (mejorIdx !== -1) fac.items[mejorIdx].cantidad += mejorPaso;
    else break;
  }

  const rem = valRaw - calcularTotalItems(fac.items);
  if (Math.abs(rem) >= 1 && Math.abs(rem) <= 25000 && candidatos.length >= 2) {
    const bajos = candidatos.slice(0, Math.min(4, candidatos.length));
    let bestDelta: Record<number, number> | null = null;
    let bestErr = Math.abs(rem);

    for (let d0 = -8; d0 <= 8; d0++) {
      if (fac.items[bajos[0]].cantidad + d0 < 1) continue;
      const p0 = fac.items[bajos[0]].valorUnitario * (1 + fac.items[bajos[0]].ivaPct / 100);
      for (let d1 = -6; d1 <= 6; d1++) {
        if (fac.items[bajos[1]].cantidad + d1 < 1) continue;
        const p1 = fac.items[bajos[1]].valorUnitario * (1 + fac.items[bajos[1]].ivaPct / 100);
        if (bajos.length >= 3) {
          for (let d2 = -6; d2 <= 6; d2++) {
            if (fac.items[bajos[2]].cantidad + d2 < 1) continue;
            const p2 = fac.items[bajos[2]].valorUnitario * (1 + fac.items[bajos[2]].ivaPct / 100);
            const sub = d0 * p0 + d1 * p1 + d2 * p2;
            const falta = rem - sub;
            if (bajos.length >= 4) {
              const p3 = fac.items[bajos[3]].valorUnitario * (1 + fac.items[bajos[3]].ivaPct / 100);
              const d3 = Math.round(falta / p3);
              if (Math.abs(d3) <= 10 && fac.items[bajos[3]].cantidad + d3 >= 1) {
                const err = Math.abs(rem - (sub + d3 * p3));
                if (err < bestErr) {
                  bestErr = err;
                  bestDelta = { [bajos[0]]: d0, [bajos[1]]: d1, [bajos[2]]: d2, [bajos[3]]: d3 };
                }
              }
            } else {
              const err = Math.abs(rem - sub);
              if (err < bestErr) {
                bestErr = err;
                bestDelta = { [bajos[0]]: d0, [bajos[1]]: d1, [bajos[2]]: d2 };
              }
            }
          }
        } else {
          const sub = d0 * p0 + d1 * p1;
          const err = Math.abs(rem - sub);
          if (err < bestErr) {
            bestErr = err;
            bestDelta = { [bajos[0]]: d0, [bajos[1]]: d1 };
          }
        }
      }
    }
    if (bestDelta) {
      for (const [idxStr, delta] of Object.entries(bestDelta)) {
        fac.items[Number(idxStr)].cantidad += delta;
      }
    }
  }

  const diffFinal = valRaw - calcularTotalItems(fac.items);
  if (Math.abs(diffFinal) >= 0.01 && Math.abs(diffFinal) <= 5000) {
    const idxAjustable = indicesActivos.slice().reverse().find(idx => (fac.items[idx].ivaPct || 0) === 0 && fac.items[idx].cantidad > 0);
    if (idxAjustable !== undefined) {
      const it = fac.items[idxAjustable];
      let sumaOtros = 0;
      indicesActivos.forEach(idx => {
        if (idx !== idxAjustable) {
          sumaOtros += calcularLinea(fac.items[idx].cantidad, fac.items[idx].valorUnitario, fac.items[idx].ivaPct).total;
        }
      });
      const nuevoVu = Math.round(((valRaw - sumaOtros) / it.cantidad) * 100) / 100;
      if (nuevoVu > 100) it.valorUnitario = nuevoVu;
    }
  }
}

export function construirFacturaProporcional(
  nit: string,
  valRaw: number,
  contrato: string,
  tipoCanastaInput: string | null,
  directorio: ProductoDirectorioLgc[],
  clienteNombreCustom = ''
): FacturaLgc {
  const { base39, refris } = obtenerPlantillasActivasLgc(directorio);
  const nombreEmpresa = DIRECTORIO_EMPRESAS[nit] || clienteNombreCustom || `CLIENTE NIT ${nit}`;
  const nomUpper = nombreEmpresa.toUpperCase();
  const contraUpper = (contrato || '').toUpperCase();

  let tipoCanasta = tipoCanastaInput || 'auto';
  if (tipoCanasta === 'auto') {
    if (contraUpper.includes('RPP') || nomUpper.includes('RPP')) {
      if (contraUpper.includes('FUNZA') || contraUpper.includes('FUSA')) tipoCanasta = 'rpp_funza_sin_barrera';
      else if (nit === '900244596' || nomUpper.includes('SIN BARRERA') || contraUpper.includes('CHOCONTA')) tipoCanasta = 'rpp_sin_barrera';
      else tipoCanasta = 'rpp';
    } else if (contraUpper.includes('REFRI') || nomUpper.includes('REFRI') || contraUpper.includes('REFRIGERIO')) {
      if (contraUpper.includes('1075') || nit === '800141359' || nomUpper.includes('CHAPARRAL')) tipoCanasta = 'refrigerios_1075';
      else if (contraUpper.includes('1077') || nit === '800231495' || nomUpper.includes('SANTA TERESITA')) tipoCanasta = 'refrigerios_1077';
      else if (nit === '900244596' || nomUpper.includes('SIN BARRERA')) tipoCanasta = 'refrigerios_sin_barrera';
      else if (nit === '800062616' || nomUpper.includes('LUMED')) tipoCanasta = 'refrigerios_lumed';
      else tipoCanasta = 'refrigerios_base';
    } else if (nit === '800229362' || nit === '800138259' || nomUpper.includes('VERBENAL') || nomUpper.includes('REFUGIO') || nomUpper.includes('VERVENAL')) {
      tipoCanasta = 'solo_carnes';
    } else if (nit === '900244596' || nomUpper.includes('SIN BARRERA')) {
      tipoCanasta = (contraUpper.includes('SIN HUEVOS') || contraUpper.includes('NO FACTURAR HUEVOS')) ? 'sin_huevos' : 'viveres_sin_barrera';
    } else if (nit === '901753677' || nomUpper.includes('APOSENTO')) {
      tipoCanasta = 'sin_arepas';
    } else if (nit === '800136100' || nomUpper.includes('OSITOS')) {
      tipoCanasta = 'cosecha_faca_anny';
    } else {
      tipoCanasta = 'completo';
    }
  }

  let items: ItemFacturaComun[] = [];
  let origenTexto = '🛒 Canasta 39 Ítems';

  if (tipoCanasta === 'rpp_funza_sin_barrera') {
    items = (refris['rpp_funza_sin_barrera'] || []).map(it => ({ ...it, activo: true, cantidad: it.cantBase ?? 1 }));
    origenTexto = '📦 RPP Funza Sin Barrera (74 Paq. 1-2 años + 18 Gestantes)';
  } else if (tipoCanasta === 'rpp_sin_barrera') {
    items = (refris['rpp_sin_barrera'] || []).map(it => ({ ...it, activo: true, cantidad: it.cantBase ?? 1 }));
    origenTexto = '📦 RPP Sin Barrera Chocontá (12 Paquetes)';
  } else if (tipoCanasta === 'cosecha_faca_anny') {
    items = (refris['cosecha_faca_anny'] || []).map(it => ({ ...it, activo: true, cantidad: it.cantBase || 1 }));
    origenTexto = '🌾 Cosecha Faca Anny / Los Ositos (42 Ítems Excel + Precios LC1113 - Sin Fruver)';
  } else if (tipoCanasta === 'rpp') {
    items = (refris['rpp'] || []).map(it => ({ ...it, activo: true, cantidad: 0 }));
    origenTexto = '📦 RPP (Ración para Preparar)';
  } else if (tipoCanasta === 'refrigerios_1075') {
    items = (refris['1075'] || []).map(it => ({ ...it, activo: true, cantidad: 0 }));
    origenTexto = '🥤 Refrigerios 1075 La Mesa (Chaparral)';
  } else if (tipoCanasta === 'refrigerios_1077') {
    items = (refris['1077'] || []).map(it => ({ ...it, activo: true, cantidad: 0 }));
    origenTexto = '🥤 Refrigerios 1077 Girardot (Santa Teresita - Solo Pan)';
  } else if (tipoCanasta === 'refrigerios_sin_barrera') {
    items = (refris['sin_barrera'] || []).map(it => ({ ...it, activo: true, cantidad: it.cantBase || 0 }));
    origenTexto = '🥤 Refrigerios Chocontá Sin Barrera (52 Refris - 30 Ítems Oficiales)';
  } else if (tipoCanasta === 'refrigerios_lumed') {
    items = (refris['lumed'] || []).map(it => ({ ...it, activo: true, cantidad: 0 }));
    origenTexto = '🥤 Refrigerios LUMED';
  } else if (tipoCanasta === 'refrigerios_base') {
    items = (refris['general'] || []).map(it => ({ ...it, activo: true, cantidad: 0 }));
    origenTexto = '🥤 Refrigerios General';
  } else {
    items = base39.map(it => {
      let activo = true;
      const desc = it.descripcion.toUpperCase();
      const esCarne = desc.includes('CARNE') || desc.includes('HIGADO') || desc.includes('MOLLEJA') || desc.includes('POLLO') || desc.includes('RES') || desc.includes('CERDO') || desc.includes('QUESO');
      if (tipoCanasta === 'solo_carnes') activo = esCarne;
      else if (tipoCanasta === 'sin_huevos' && desc.includes('HUEVO')) activo = false;
      else if (tipoCanasta === 'sin_arepas' && desc.includes('AREPA')) activo = false;
      return {
        activo,
        prefijo: it.prefijo,
        descripcion: it.descripcion,
        unidad: it.unidad,
        cantidad: 0,
        cantBase: it.cantBase,
        valorUnitario: it.valorUnitario,
        ivaPct: it.ivaPct,
      };
    });
    origenTexto = tipoCanasta === 'viveres_sin_barrera'
      ? '🛒 Víveres Fundación Sin Barrera (39 Ítems Oficiales)'
      : tipoCanasta === 'solo_carnes'
        ? '🥩 Solo Carnes / Proteínas'
        : tipoCanasta === 'sin_huevos'
          ? '🥚 Abarrotes Sin Huevos'
          : tipoCanasta === 'sin_arepas'
            ? '🌽 Abarrotes Sin Arepas'
            : '🛒 Canasta 39 Ítems';
  }

  const fac: FacturaLgc = {
    id: Date.now() + Math.random(),
    fechaCreacion: new Date().toISOString().slice(0, 10),
    origen: origenTexto,
    cliente: nombreEmpresa,
    nit,
    contrato: contrato || `${tipoCanasta.startsWith('refrigerios') ? 'REFRIGERIOS ' : (tipoCanasta === 'solo_carnes' ? 'CARNES ' : 'PROPORCIONAL ')}$${valRaw.toLocaleString('es-CO')}`,
    granTotalExcel: valRaw,
    tipoCanasta,
    items,
  };
  if (tipoCanasta === 'rpp_funza_sin_barrera') {
    fac.paqFunza1 = 74;
    fac.paqFunza2 = 18;
  }

  recalcularFacturaProporcional(fac, directorio);
  return fac;
}

export function generarCSVFacturatech(facturas: FacturaLgc[], fechaVenc: string): string {
  const lineas: string[] = [];
  for (const fac of facturas) {
    const itemsActivos = fac.items.filter(it => it.activo);
    itemsActivos.forEach((it, idx) => {
      const row = new Array(73).fill('');
      if (idx === 0) {
        row[0] = String(fac.nit);
        row[2] = '10';
        row[3] = 'INVOIC';
        row[4] = '01';
        row[7] = fechaVenc;
        row[9] = 'credito';
        row[10] = '30';
        row[11] = fechaVenc;
      }
      row[12] = formatearNum(it.cantidad);
      row[13] = it.prefijo || obtenerPrefijo(it.descripcion);
      row[14] = it.descripcion;
      row[15] = it.unidad || detectarUnidad(it.descripcion);
      row[17] = formatearNum(it.valorUnitario);
      row[18] = '999';
      row[19] = '10101706';

      const tarifaIva = normalizarIvaTarifa(it.ivaPct);
      if (tarifaIva > 0) {
        const { base, valIva } = calcularLinea(it.cantidad, it.valorUnitario, tarifaIva);
        row[26] = '01';
        row[27] = formatearNum(base);
        row[28] = String(tarifaIva);
        row[31] = formatearNum(valIva);
      }
      lineas.push(row.join(','));
    });
  }
  return lineas.join('\r\n');
}

export function obtenerNombreLimpioAsociacion(fac: { nit?: string; cliente?: string }): string {
  const nit = fac.nit || '';
  const nombre = (fac.cliente || DIRECTORIO_EMPRESAS[nit] || '').toUpperCase();
  let corto = nombre
    .replace(/ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE USUARIOS DEL PROGRAMA HOGARES DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE PADRES USUARIOS DE LOS HOGARES DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE PADRES DE HOGARES COMUNITARIOS DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE PADRES DE HOGARES DE BIENESTAR /g, '')
    .replace(/ASOCIACION DE PADRES DE FAMILIA /g, '')
    .replace(/ASOCIACION DE PADRES /g, '')
    .replace(/ASOCIACION /g, '')
    .replace(/FUNDACION /g, '')
    .trim();

  if (!corto) corto = nombre ? nombre.substring(0, 25) : `NIT_${nit}`;
  return corto.replace(/[^A-Z0-9áéíóúÁÉÍÓÚñÑ]+/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 32);
}

export function obtenerNombreArchivoFactura(fac: FacturaLgc, fecha: string): string {
  const nit = fac.nit || 'NIT';
  const asoc = obtenerNombreLimpioAsociacion(fac);
  let detalle = '';
  const contraUpper = (fac.contrato || '').toUpperCase();
  if (fac.tipoCanasta === 'rpp_funza_sin_barrera') detalle = `RPP_FUNZA_${fac.paqFunza1 ?? 74}N_${fac.paqFunza2 ?? 18}G`;
  else if (fac.tipoCanasta === 'rpp_sin_barrera' || (contraUpper.includes('RPP') && (contraUpper.includes('CHOCONTA') || contraUpper.includes('BARRERA')))) detalle = 'RPP_12_PAQ_CHOCONTA';
  else if (fac.tipoCanasta === 'refrigerios_sin_barrera' || (contraUpper.includes('REFRI') && (contraUpper.includes('CHOCONTA') || contraUpper.includes('BARRERA')))) detalle = 'REFRI_CHOCONTA_35_REFRIS';
  else if (fac.nit === '900244596' && Math.abs((fac.granTotalExcel || 0) - 13725234) <= 100) detalle = 'COSECHA_13725234';
  else if (fac.tipoCanasta === 'viveres_sin_barrera' || (contraUpper.includes('VIVERES') && contraUpper.includes('BARRERA'))) detalle = 'VIVERES_39_ITEMS';
  else if (fac.tipoCanasta === 'cosecha_faca_anny') detalle = 'COSECHA_FACA_ANNY_SIN_FRUVER';
  else if (fac.tipoCanasta === 'rpp' || contraUpper.includes('RPP')) detalle = 'RPP_113_PAQ';
  else if (fac.tipoCanasta === 'refrigerios_1075' || contraUpper.includes('1075')) detalle = 'REFRI_1075_LA_MESA';
  else if (fac.tipoCanasta === 'refrigerios_1077' || contraUpper.includes('1077')) detalle = 'REFRI_1077_GIRARDOT';
  else if (contraUpper.includes('REFRIS') || contraUpper.includes('REFRIGERIO')) detalle = 'REFRIGERIOS';
  else if (contraUpper.includes('COSECHA')) detalle = 'COSECHA';
  else if (contraUpper.includes('ACAP')) detalle = 'ACAP';
  else if (fac.tipoCanasta === 'solo_carnes') detalle = 'CARNES';
  else if (fac.tipoCanasta === 'sin_huevos') detalle = 'SIN_HUEVOS';
  else if (fac.tipoCanasta === 'sin_arepas') detalle = 'SIN_AREPAS';
  else detalle = (fac.contrato || 'FACTURA').replace(/PROPORCIONAL/gi, '').replace(/[^A-Z0-9]+/gi, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 20);

  return ['FacturaTech', asoc, `NIT_${nit}`, detalle, fecha || ''].filter(Boolean).join('_').replace(/__+/g, '_') + '.csv';
}

export async function generarZipFacturasBlob(facturas: FacturaLgc[], fecha: string): Promise<{ blob: Blob; filename: string }> {
  const zip = new JSZip();
  facturas.forEach((fac, idx) => {
    const csv = generarCSVFacturatech([fac], fecha);
    const fileName = `${idx + 1}_${obtenerNombreArchivoFactura(fac, fecha)}`;
    zip.file(fileName, csv);
  });
  const nitsUnicos = [...new Set(facturas.map(f => f.nit))];
  const filename = nitsUnicos.length === 1
    ? `Facturas_ZIP_${obtenerNombreLimpioAsociacion(facturas[0])}_NIT_${nitsUnicos[0]}_${fecha}.zip`
    : `Facturas_ZIP_LOTE_(${facturas.length}_Asociaciones)_${fecha}.zip`;
  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, filename };
}

export function extraerFacturasLgc(rows: unknown[][], origen: string, directorio: ProductoDirectorioLgc[]): FacturaLgc[] {
  const esTablaMultiColumnaCosecha = rows.some(r => {
    if (!r) return false;
    const txt = (Array.isArray(r) ? r.join(' ') : String(r)).toUpperCase();
    return txt.includes('GRANOS') && (txt.includes('LACTEOS') || txt.includes('CARNES') || txt.includes('PANES'));
  });

  if (esTablaMultiColumnaCosecha) {
    const { refris } = obtenerPlantillasActivasLgc(directorio);
    const tplFaca = refris['cosecha_faca_anny'] || [];
    const buscarItemPlantillaCosechaFaca = (nomUp: string) => {
      if (nomUp.includes('ESPINACA') || nomUp.includes('ACELGA') || nomUp.includes('APIO') || nomUp.includes('CILANTRO') || nomUp.includes('COLIFLOR') || nomUp.includes('CEBOLLA') || nomUp.includes('TOMATE') || nomUp.includes('PIMENTON') || nomUp.includes('ZANAHORIA') || nomUp.includes('REMOLACHA') || nomUp.includes('HABICHUELA') || nomUp.includes('PEPINO') || nomUp.includes('LECHUGA') || nomUp.includes('CALABAZA') || nomUp.includes('AHUYAMA') || nomUp.includes('PAPA') || nomUp.includes('PLATANO') || nomUp.includes('YUCA') || nomUp.includes('BANANO') || nomUp.includes('CURUBA') || nomUp.includes('FRESA') || nomUp.includes('GUAYABA') || nomUp.includes('LIMON') || nomUp.includes('LULO') || nomUp.includes('MANGO') || nomUp.includes('MANZANA') || nomUp.includes('MARACUYA') || nomUp.includes('MELON') || nomUp.includes('MORA') || nomUp.includes('NARANJA') || nomUp.includes('PAPAYA') || nomUp.includes('PINA') || nomUp.includes('PIÑA')) {
        if (!nomUp.includes('GELATINA') && !nomUp.includes('SALSA') && !nomUp.includes('JUGO') && !nomUp.includes('GALLETA') && !nomUp.includes('YOGURT') && !nomUp.includes('AVENA')) return null;
      }
      if (nomUp.includes('ARROZ')) return tplFaca.find(p => p.descripcion.includes('ARROZ'));
      if (nomUp.includes('AZUCAR')) return tplFaca.find(p => p.descripcion.includes('AZUCAR'));
      if (nomUp.includes('AVENA EN HOJUELAS')) return tplFaca.find(p => p.descripcion.includes('AVENA EN HOJUELAS'));
      if (nomUp.includes('AVENA MOLIDA')) return tplFaca.find(p => p.descripcion.includes('AVENA MOLIDA'));
      if (nomUp.includes('HARINA DE MAIZ') || nomUp.includes('AREPA')) return tplFaca.find(p => p.descripcion.includes('AREPA'));
      if (nomUp.includes('HARINA DE TRIGO')) return tplFaca.find(p => p.descripcion.includes('TRIGO'));
      if (nomUp.includes('LENTEJA')) return tplFaca.find(p => p.descripcion.includes('LENTEJA'));
      if (nomUp.includes('FRIJOL')) return tplFaca.find(p => p.descripcion.includes('FRIJOL'));
      if (nomUp.includes('GARBANZO')) return tplFaca.find(p => p.descripcion.includes('GARBANZO'));
      if (nomUp.includes('MAIZ PIRA')) return tplFaca.find(p => p.descripcion.includes('MAIZ PIRA'));
      if (nomUp.includes('PANELA')) return tplFaca.find(p => p.descripcion.includes('PANELA'));
      if (nomUp.includes('SPAGUETTI')) return tplFaca.find(p => p.descripcion.includes('SPAGUETTI'));
      if (nomUp.includes('TALLARIN')) return tplFaca.find(p => p.descripcion.includes('TALLARIN'));
      if (nomUp.includes('CHOCOLATE')) return tplFaca.find(p => p.descripcion.includes('CHOCOLATE'));
      if (nomUp.includes('SAL')) return tplFaca.find(p => p.descripcion.includes('SAL REFINADA'));
      if (nomUp.includes('FECULA') || nomUp.includes('MAICENA')) return tplFaca.find(p => p.descripcion.includes('FECULA'));
      if (nomUp.includes('GELATINA')) return tplFaca.find(p => p.descripcion.includes('GELATINA'));
      if (nomUp.includes('ACEITE')) return tplFaca.find(p => p.descripcion.includes('ACEITE'));
      if (nomUp.includes('MAYONESA')) return tplFaca.find(p => p.descripcion.includes('MAYONESA'));
      if (nomUp.includes('SALSA DE TOMATE')) return tplFaca.find(p => p.descripcion.includes('SALSA DE TOMATE'));
      if (nomUp.includes('HUEVO')) return tplFaca.find(p => p.descripcion.includes('HUEVO'));
      if (nomUp.includes('MANTEQUILLA')) return tplFaca.find(p => p.descripcion.includes('MANTEQUILLA'));
      if (nomUp.includes('CREMA DE LECHE')) return tplFaca.find(p => p.descripcion.includes('CREMA DE LECHE'));
      if (nomUp.includes('LECHE EN POLVO')) return tplFaca.find(p => p.descripcion.includes('LECHE EN POLVO'));
      if (nomUp.includes('LECHE ENTERA')) return tplFaca.find(p => p.descripcion.includes('LECHE ENTERA'));
      if (nomUp.includes('YOGURT') || nomUp.includes('KUMIS')) return tplFaca.find(p => p.descripcion.includes('YOGURTH'));
      if (nomUp.includes('QUESO CAMPESINO')) return tplFaca.find(p => p.descripcion.includes('QUESO CAMPESINO'));
      if (nomUp.includes('QUESO DOBLE CREMA')) return tplFaca.find(p => p.descripcion.includes('QUESO DOBLE CREMA'));
      if (nomUp.includes('CARNE DE CERDO')) return tplFaca.find(p => p.descripcion.includes('CARNE DE CERDO'));
      if (nomUp.includes('CARNE DE RES')) return tplFaca.find(p => p.descripcion.includes('CARNE DE RES'));
      if (nomUp.includes('HIGADO DE RES')) return tplFaca.find(p => p.descripcion.includes('HIGADO'));
      if (nomUp.includes('MOLLEJAS')) return tplFaca.find(p => p.descripcion.includes('MOLLEJAS'));
      if (nomUp.includes('PECHUGA')) return tplFaca.find(p => p.descripcion.includes('PECHUGA'));
      if (nomUp.includes('POLLO ENTERO')) return tplFaca.find(p => p.descripcion.includes('POLLO ENTERO'));
      if (nomUp.includes('BIZCOCHO') || nomUp.includes('ACHIRA')) return tplFaca.find(p => p.descripcion.includes('ACHIRA'));
      if (nomUp.includes('GALLETA')) return tplFaca.find(p => p.descripcion.includes('GALLETA'));
      if (nomUp.includes('MANTECADA')) return tplFaca.find(p => p.descripcion.includes('MANTECADA'));
      if (nomUp.includes('MOJICON')) return tplFaca.find(p => p.descripcion.includes('MOJICON'));
      if (nomUp.includes('PAN DE SAL')) return tplFaca.find(p => p.descripcion.includes('PAN DE SAL'));
      if (nomUp.includes('PONQUE')) return tplFaca.find(p => p.descripcion.includes('PONQUE'));
      if (nomUp.includes('ROSCON')) return tplFaca.find(p => p.descripcion.includes('ROSCON'));
      if (nomUp.includes('TOSTADA')) return tplFaca.find(p => p.descripcion.includes('TOSTADA'));
      return tplFaca.find(p => nomUp.includes(p.descripcion));
    };

    const seccionesValidas = ['GRANOS', 'LACTEOS', 'CARNES', 'PANES'];
    const secCol: Record<number, string> = {};
    const items: ItemFacturaComun[] = [];
    let totalObjetivo = 0;

    rows.forEach(rawRow => {
      if (!rawRow || !rawRow.length) return;
      const vals = rawRow.map(c => (c === null || c === undefined) ? '' : String(c).trim());
      const rowTxt = vals.join(' ').toUpperCase();
      if (rowTxt.includes('GRAN COSECHA') && !rowTxt.includes('SUBTOTAL')) {
        const nums = vals.map(limpiarNumero).filter(n => n > 100000);
        if (nums.length > 0) totalObjetivo = nums[0];
      }
      for (let c = 0; c < vals.length; c++) {
        const h = vals[c].toUpperCase().trim();
        if (['GRANOS', 'LACTEOS', 'CARNES', 'PANES', 'PERECEDEROS', 'FRUTAS'].includes(h)) secCol[c] = h;
      }
      Object.entries(secCol).forEach(([cStr, sec]) => {
        if (!seccionesValidas.includes(sec)) return;
        const c = Number(cStr);
        const nombre = (vals[c] || '').trim();
        const pres = (vals[c + 1] || '').trim();
        const cantRaw = limpiarNumero(vals[c + 2]);
        if (!nombre || !cantRaw || cantRaw <= 0) return;
        const nomUp = nombre.toUpperCase().trim();
        if (['GRANOS', 'LACTEOS', 'CARNES', 'PANES', 'PERECEDEROS', 'FRUTAS'].includes(nomUp)) return;
        const ref = buscarItemPlantillaCosechaFaca(nomUp);
        if (!ref) return;
        const presUp = pres.toUpperCase();
        let cantFact = Math.round(cantRaw);
        if (presUp.includes('GRAM')) {
          if (nomUp.includes('MAYONESA')) cantFact = Math.max(1, Math.round(cantRaw / 320));
          else if (nomUp.includes('CREMA DE LECHE')) cantFact = Math.max(1, Math.round(cantRaw / 250));
          else if (nomUp.includes('PANELA')) cantFact = Math.max(1, Math.round(cantRaw / 500));
          else cantFact = Math.max(1, Math.round(cantRaw / 1000));
        } else if (presUp.includes('500 CC')) {
          cantFact = Math.max(1, Math.round(cantRaw * 0.5));
        } else if (presUp.includes('KILO') && ref.unidad === 'LBR') {
          cantFact = Math.max(1, Math.round(cantRaw * 2));
        }
        items.push({
          activo: true,
          prefijo: ref.prefijo,
          descripcion: ref.descripcion,
          unidad: ref.unidad,
          cantidad: cantFact,
          cantBase: ref.cantBase || cantFact,
          valorUnitario: ref.valorUnitario,
          ivaPct: ref.ivaPct,
        });
      });
    });

    if (!items.length) return [];
    const fac: FacturaLgc = {
      id: Date.now() + Math.random(),
      fechaCreacion: new Date().toISOString().slice(0, 10),
      origen: `${origen} (Cosecha Faca Anny - Sin Fruver)`,
      cliente: 'ASOCIACION LOS OSITOS',
      nit: '800136100',
      contrato: 'COSECHA FACA ANNY (SIN FRUVER)',
      granTotalExcel: totalObjetivo || 10442600,
      tipoCanasta: 'cosecha_faca_anny',
      items,
    };
    if (Math.abs((totalObjetivo || 10442600) - 10442600) <= 10 && items.length === 42) {
      recalcularFacturaProporcional(fac, directorio);
    }
    return [fac];
  }

  // Parser general secuencial de tablas de Excel/CSV
  const facturas: FacturaLgc[] = [];
  let nitActual: string | null = null;
  let clienteActual = '';
  let contratoActual = '';
  let enItems = false;
  let colAlimento = -1, colUnidad = -1, colCantidad = -1, colVunit = -1, colIva = -1;
  let headerExplicito = false;
  let itemsActuales: ItemFacturaComun[] = [];
  let granTotalExcel: number | null = null;

  const guardarSiHay = () => {
    if (nitActual && itemsActuales.length > 0) {
      const tot = calcularTotalItems(itemsActuales);
      facturas.push({
        id: Date.now() + Math.random(),
        origen,
        cliente: DIRECTORIO_EMPRESAS[nitActual] || clienteActual || `NIT ${nitActual}`,
        nit: nitActual,
        contrato: contratoActual || `CONTRATO NIT ${nitActual}`,
        granTotalExcel: granTotalExcel || tot,
        tipoCanasta: 'excel',
        items: itemsActuales,
      });
    }
    itemsActuales = [];
    granTotalExcel = null;
  };

  for (const rawRow of rows) {
    if (!rawRow || !rawRow.length) continue;
    const vals = rawRow.map(c => (c === null || c === undefined) ? '' : String(c).trim());
    const textoFila = vals.join(' ').trim().toUpperCase();
    if (!textoFila) continue;

    const idxCliente = vals.findIndex(x => (x || '').toUpperCase().includes('CLIENTE'));
    if (idxCliente !== -1 && idxCliente <= 5) {
      const resto = vals.slice(idxCliente + 1).filter(x => x !== '');
      if (resto.length > 0) {
        if (itemsActuales.length > 0) guardarSiHay();
        enItems = false;
        clienteActual = resto[0];
        continue;
      }
    }

    const mNit = textoFila.match(/NIT\s*[:.]?\s*(\d+)/i);
    if (mNit) {
      if (itemsActuales.length > 0) guardarSiHay();
      nitActual = mNit[1];
      enItems = false;
      continue;
    }

    if (textoFila.includes('PARA FACTURAR') || textoFila.includes('RPP MES') || textoFila.startsWith('CONTRATO')) {
      if (itemsActuales.length > 0) guardarSiHay();
      contratoActual = textoFila;
      if (textoFila.includes('CHOCONTA') || textoFila.includes('SIN BARRERA')) {
        nitActual = '900244596';
        clienteActual = 'FUNDACION SIN BARRERA';
      } else if (textoFila.includes('FACA') || textoFila.includes('OSITOS')) {
        nitActual = '800136100';
        clienteActual = 'ASOCIACION LOS OSITOS';
      }
      enItems = false;
      continue;
    }

    const idxAlim = vals.findIndex(x => ['ALIMENTO', 'PRODUCTO', 'DESCRIPCION', 'DETALLE', 'ARTICULO', 'ITEM'].includes((x || '').trim().toUpperCase()));
    if (idxAlim !== -1) {
      colAlimento = idxAlim;
      colUnidad = -1; colCantidad = -1; colVunit = -1; colIva = -1;
      for (let c = idxAlim + 1; c < vals.length; c++) {
        const h = (vals[c] || '').toUpperCase();
        if (h.includes('UNIDAD') || h.includes('MEDIDA') || h.includes('PRESENTACION')) colUnidad = c;
        else if (h.includes('CANT') || h.includes('COMPRAR')) colCantidad = c;
        else if ((h.includes('UNIT') || h.includes('PRECIO') || h.includes('VALOR')) && !h.includes('FINAL')) { if (colVunit === -1) colVunit = c; }
        else if (colIva === -1 && h.includes('IVA') && !h.includes('TOTAL') && !h.includes('MAS IVA') && !h.includes('VALOR')) colIva = c;
      }
      headerExplicito = colCantidad !== -1 && colVunit !== -1;
      if (colCantidad === -1) colCantidad = colAlimento + 1;
      if (colVunit === -1) colVunit = colCantidad + 1;
      if (colIva === -1) colIva = colVunit + 1;
      enItems = true;
      continue;
    }

    if (textoFila.includes('GRAN TOTAL') || textoFila.includes('TOTAL FACTURA') || textoFila.includes('VALOR FACTURA')) {
      const nums = vals.map(limpiarNumero).filter(n => n > 0);
      if (nums.length > 0) granTotalExcel = nums[nums.length - 1];
      guardarSiHay();
      enItems = false;
      continue;
    }

    if (enItems && colAlimento !== -1) {
      const nombreProd = vals[colAlimento] || '';
      if (!nombreProd || nombreProd.toUpperCase().includes('GRAN TOTAL') || nombreProd.toUpperCase().includes('TOTAL')) continue;
      let cant = colCantidad < vals.length ? limpiarNumero(vals[colCantidad]) : 0;
      let vUnit = colVunit < vals.length ? limpiarNumero(vals[colVunit]) : 0;
      let ivaRaw: unknown = (colIva !== -1 && colIva < vals.length) ? vals[colIva] : 0;
      let unidadTxt = (colUnidad !== -1 && colUnidad < vals.length) ? vals[colUnidad] : '';

      if (!headerExplicito && cant === 0 && colAlimento + 2 < vals.length) {
        const posibleCant = limpiarNumero(vals[colAlimento + 2]);
        const posibleVunit = limpiarNumero(vals[colAlimento + 3]);
        if (posibleCant > 0 && posibleVunit > 0) {
          unidadTxt = vals[colAlimento + 1];
          cant = posibleCant;
          vUnit = posibleVunit;
          ivaRaw = colAlimento + 4 < vals.length ? vals[colAlimento + 4] : 0;
        }
      }

      if (cant > 0 && (vUnit > 0 || (!headerExplicito && buscarPrecioHistoricoFamis(limpiarDesc(nombreProd), directorio)))) {
        const descLimpia = limpiarDesc(nombreProd);
        const hist = vUnit <= 0 ? buscarPrecioHistoricoFamis(descLimpia, directorio) : null;
        itemsActuales.push({
          activo: true,
          prefijo: hist?.pref || obtenerPrefijo(descLimpia),
          descripcion: descLimpia,
          unidad: hist?.und || detectarUnidad(descLimpia, unidadTxt),
          cantidad: cant,
          valorUnitario: Math.round((vUnit > 0 ? vUnit : (hist?.vu || 500)) * 100) / 100,
          ivaPct: vUnit > 0 ? normalizarIvaTarifa(ivaRaw) : (hist?.iva || 0),
        });
      }
    }
  }

  guardarSiHay();
  return facturas;
}
