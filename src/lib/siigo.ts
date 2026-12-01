import JSZip from 'jszip';
import {
  PLANTILLA_ACAP_FRUVER_DEFAULT,
  PLANTILLA_ACAP_REFRIS_DEFAULT,
  ProductoDirectorioAcap,
  SIIGO_HEADERS,
} from '../data/acapData';
import { DIRECTORIO_EMPRESAS, PLANTILLAS_REFRIGERIOS_DEFAULT } from '../data/lgcData';
import {
  calcularLinea,
  calcularTotalItems,
  detectarUnidad,
  ItemFacturaComun,
  limpiarDesc,
  limpiarNumero,
  normalizarIvaTarifa,
  normalizarTextoComparacion,
  obtenerPrefijo,
} from './formatters';

export interface ConfigSiigo {
  tipoComp: string;
  consecutivoIni: number;
  vendedor: string;
  codProducto: string;
  formaPago: string;
  fechaElab: string;
  fechaVenc: string;
  codIva5: string;
  codIva19: string;
}

export interface FacturaAcap {
  id: number;
  consecutivo: number;
  nit: string;
  cliente: string;
  tipoCanasta: string;
  paqFunza1?: number;
  paqFunza2?: number;
  paqRefris?: number;
  granTotalExcel: number;
  observaciones: string;
  items: ItemFacturaComun[];
}

export function obtenerPlantillasAcapActivas(directorio: ProductoDirectorioAcap[]) {
  const fruver46 = PLANTILLA_ACAP_FRUVER_DEFAULT.map(x => ({ ...x }));
  const refrisFunza = PLANTILLA_ACAP_REFRIS_DEFAULT.map(x => ({ ...x }));
  const rppFunza = (PLANTILLAS_REFRIGERIOS_DEFAULT['rpp_funza_sin_barrera'] || []).map(x => ({ ...x }));

  directorio.forEach(p => {
    if (p.origenTipo === 'fruver' && fruver46[p.origenIndice]) {
      Object.assign(fruver46[p.origenIndice], {
        codigoProd: p.codigoProd || '500',
        descripcion: p.descripcion,
        cantBase: Number(p.cantBase) || 1,
        valorUnitario: Number(p.valorUnitario) || 0,
        ivaPct: Number(p.ivaPct) || 0,
      });
    } else if (p.origenTipo === 'refris_funza' && refrisFunza[p.origenIndice]) {
      Object.assign(refrisFunza[p.origenIndice], {
        codigoProd: p.codigoProd || '500',
        descripcion: p.descripcion,
        cantBase: Number(p.cantBase) || 1,
        valorUnitario: Number(p.valorUnitario) || 0,
        ivaPct: Number(p.ivaPct) || 0,
      });
    } else if (p.origenTipo === 'rpp_funza' && rppFunza[p.origenIndice]) {
      Object.assign(rppFunza[p.origenIndice], {
        descripcion: p.descripcion,
        cantBase: Number(p.cantBase) || 1,
        valorUnitario: Number(p.valorUnitario) || 0,
        ivaPct: Number(p.ivaPct) || 0,
      });
    }
  });
  return { fruver46, refrisFunza, rppFunza };
}

export function cuadrarFruverAcap(fac: FacturaAcap, directorio: ProductoDirectorioAcap[]) {
  const { fruver46 } = obtenerPlantillasAcapActivas(directorio);
  const activos = fac.items.filter(i => i.activo);
  if (!activos.length) return;
  const objetivo = Math.round(Number(fac.granTotalExcel) || 0);
  if (objetivo <= 0) return;

  let totBase = 0;
  activos.forEach(it => {
    const ref = fruver46.find(p => normalizarTextoComparacion(p.descripcion) === normalizarTextoComparacion(it.descripcion));
    const cb = it.cantBase || (ref ? ref.cantBase : 1);
    it.cantBase = cb;
    totBase += calcularLinea(cb, it.valorUnitario, it.ivaPct).total;
  });
  if (totBase <= 0) totBase = 1;
  const factor = objetivo / totBase;

  activos.forEach(it => {
    it.cantidad = it.esAjuste ? 1 : Math.max(1, Math.round((it.cantBase || 1) * factor));
  });

  const candidatos = activos.filter(i => !i.esAjuste && i.ivaPct === 0);
  const pool = candidatos.length ? candidatos : activos;
  for (let iter = 0; iter < 500; iter++) {
    const actual = calcularTotalItems(fac.items);
    const diff = objetivo - actual;
    if (Math.abs(diff) <= 4500) break;
    let mejor: ItemFacturaComun | null = null;
    let menorErr = Math.abs(diff);
    let mejorPaso = 0;
    const paso = diff > 0 ? 1 : -1;
    for (const it of pool) {
      if (it.cantidad + paso < 1) continue;
      const pu = calcularLinea(1, it.valorUnitario, it.ivaPct).total;
      const err = Math.abs(diff - paso * pu);
      if (err < menorErr) { menorErr = err; mejor = it; mejorPaso = paso; }
    }
    if (mejor) mejor.cantidad += mejorPaso;
    else break;
  }

  const remFinal = Math.round((objetivo - calcularTotalItems(fac.items)) * 100) / 100;
  if (Math.abs(remFinal) > 0.001) {
    const tomillo = activos.find(i => normalizarTextoComparacion(i.descripcion).includes('TOMILLO'))
      || activos.find(i => i.esAjuste && i.cantidad === 1)
      || activos.find(i => i.cantidad === 1 && i.ivaPct === 0)
      || activos[activos.length - 1];
    if (tomillo && tomillo.cantidad > 0 && tomillo.ivaPct === 0) {
      const nuevoVu = Math.round((tomillo.valorUnitario + remFinal / tomillo.cantidad) * 100) / 100;
      if (nuevoVu >= 500) tomillo.valorUnitario = nuevoVu;
    }
  }
}

export function recalcularRppFunzaSiigo(fac: FacturaAcap, directorio: ProductoDirectorioAcap[]) {
  const { rppFunza } = obtenerPlantillasAcapActivas(directorio);
  const n1 = Math.max(0, parseInt(String(fac.paqFunza1 ?? 74), 10) || 0);
  const n2 = Math.max(0, parseInt(String(fac.paqFunza2 ?? 18), 10) || 0);
  fac.paqFunza1 = n1;
  fac.paqFunza2 = n2;

  let totAlimentos = 0;
  fac.items.forEach((it, idx) => {
    const ref = rppFunza[idx];
    if (it.p1 === undefined && ref?.p1 !== undefined) it.p1 = ref.p1;
    if (it.p2 === undefined && ref?.p2 !== undefined) it.p2 = ref.p2;
    if (!it.rolFunza && ref?.rolFunza) it.rolFunza = ref.rolFunza;
    if (it.p1 !== undefined || it.p2 !== undefined) {
      const cant = (it.p1 || 0) * n1 + (it.p2 || 0) * n2;
      it.cantidad = cant;
      it.cantBase = cant;
      it.activo = cant > 0;
      if (it.activo) totAlimentos += calcularLinea(it.cantidad, it.valorUnitario, it.ivaPct).total;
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
  fac.observaciones = `RPP FUNZA (${n1} PAQ 1-2 AÑOS + ${n2} GESTANTES)`;
}

export function recalcularRefrisFunzaSiigo(fac: FacturaAcap, directorio: ProductoDirectorioAcap[]) {
  const { refrisFunza } = obtenerPlantillasAcapActivas(directorio);
  const np = Math.max(1, parseInt(String(fac.paqRefris ?? 93), 10) || 93);
  fac.paqRefris = np;
  fac.items.forEach((it, idx) => {
    const ref = refrisFunza[idx];
    const ratio = it.ratioPack || ref?.ratioPack || 1;
    it.ratioPack = ratio;
    it.cantidad = np * ratio;
    it.activo = true;
  });
  fac.granTotalExcel = calcularTotalItems(fac.items);
  fac.observaciones = `REFRIGERIOS FUNZA (${np} PAQ)`;
}

export function construirFacturaAcap(
  nit: string,
  valRaw: number,
  obs: string,
  tipo: string,
  consecutivo: number,
  cfg: ConfigSiigo,
  directorio: ProductoDirectorioAcap[],
  clienteCustom = ''
): FacturaAcap {
  const { fruver46, refrisFunza, rppFunza } = obtenerPlantillasAcapActivas(directorio);
  const nombreEmpresa = DIRECTORIO_EMPRESAS[nit] || clienteCustom || `TERCERO NIT ${nit}`;
  const fac: FacturaAcap = {
    id: Date.now() + Math.random(),
    consecutivo,
    nit: String(nit),
    cliente: nombreEmpresa,
    tipoCanasta: tipo,
    granTotalExcel: Math.round(Number(valRaw) || 0),
    observaciones: obs || '',
    items: [],
  };

  if (tipo === 'rpp_funza_siigo') {
    fac.paqFunza1 = 74;
    fac.paqFunza2 = 18;
    fac.observaciones = obs || 'RPP FUNZA';
    fac.items = rppFunza.map(it => ({
      ...it,
      codigoProd: cfg.codProducto,
      activo: true,
      cantidad: it.cantBase || 1,
    }));
    recalcularRppFunzaSiigo(fac, directorio);
  } else if (tipo === 'refris_funza_siigo') {
    fac.paqRefris = 93;
    fac.items = refrisFunza.map(it => ({
      activo: true,
      codigoProd: it.codigoProd || cfg.codProducto,
      prefijo: obtenerPrefijo(it.descripcion),
      descripcion: it.descripcion,
      unidad: '94',
      ratioPack: it.ratioPack,
      cantBase: it.cantBase,
      cantidad: it.cantBase,
      valorUnitario: it.valorUnitario,
      ivaPct: it.ivaPct || 0,
    }));
    recalcularRefrisFunzaSiigo(fac, directorio);
  } else {
    fac.observaciones = obs || `ACAP FRUVER ${nombreEmpresa.substring(0, 30)}`;
    fac.items = fruver46.map(it => ({
      activo: true,
      codigoProd: it.codigoProd || cfg.codProducto,
      prefijo: obtenerPrefijo(it.descripcion),
      descripcion: it.descripcion,
      unidad: 'KGM',
      cantBase: it.cantBase,
      cantidad: it.cantBase,
      valorUnitario: it.valorUnitario,
      ivaPct: it.ivaPct || 0,
      esAjuste: !!it.esAjuste,
    }));
    cuadrarFruverAcap(fac, directorio);
  }
  return fac;
}

export function construirFilasSiigo(lista: FacturaAcap[], cfg: ConfigSiigo): string[][] {
  const filas: string[][] = [];
  lista.forEach((f, fIdx) => {
    const cons = parseInt(String(f.consecutivo), 10) || (cfg.consecutivoIni + fIdx);
    const activos = f.items.filter(i => i.activo && i.cantidad > 0);
    const totalFac = Math.round(calcularTotalItems(activos));
    activos.forEach((it, idx) => {
      const row = new Array(31).fill('');
      row[0] = cfg.tipoComp;
      row[1] = String(cons);
      row[2] = String(f.nit);
      row[5] = cfg.fechaElab;
      row[13] = String(it.codigoProd || cfg.codProducto);
      row[14] = String(it.descripcion || '');
      row[15] = String(cfg.vendedor);
      row[17] = String(it.cantidad);
      row[18] = String(it.valorUnitario);
      if (it.ivaPct === 5) row[22] = String(cfg.codIva5);
      else if (it.ivaPct === 19) row[22] = String(cfg.codIva19);
      if (idx === 0) {
        row[27] = String(cfg.formaPago);
        row[28] = String(totalFac);
        row[29] = cfg.fechaVenc;
        row[30] = String(f.observaciones || '');
      }
      filas.push(row);
    });
  });
  return filas;
}

function escXml(s: string) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function excelSerialDesdeIso(iso: string): number | null {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const base = Date.UTC(1899, 11, 30);
  return Math.round((utc - base) / 86400000);
}

function colLetraExcel(idx0: number): string {
  let n = idx0 + 1, s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export async function generarXlsxSiigoBlob(lista: FacturaAcap[], cfg: ConfigSiigo): Promise<Blob> {
  const filas = construirFilasSiigo(lista, cfg);
  const numericCols = new Set([0, 1, 2, 13, 15, 17, 18, 22, 27, 28]);

  let sheetRowsXml = '<row r="1">' + SIIGO_HEADERS.map((h, c) =>
    `<c r="${colLetraExcel(c)}1" t="inlineStr" s="1"><is><t xml:space="preserve">${escXml(h)}</t></is></c>`
  ).join('') + '</row>';

  filas.forEach((row, rIdx) => {
    const rNum = rIdx + 2;
    const cellsXml: string[] = [];
    row.forEach((val, c) => {
      if (val === '' || val === null || val === undefined) return;
      const ref = `${colLetraExcel(c)}${rNum}`;
      if (c === 5 || c === 29) {
        const serial = excelSerialDesdeIso(val);
        if (serial !== null) {
          cellsXml.push(`<c r="${ref}" s="${c === 5 ? 2 : 3}"><v>${serial}</v></c>`);
          return;
        }
      }
      if (numericCols.has(c) && !isNaN(Number(val))) {
        cellsXml.push(`<c r="${ref}"><v>${Number(val)}</v></c>`);
      } else {
        cellsXml.push(`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escXml(val)}</t></is></c>`);
      }
    });
    sheetRowsXml += `<row r="${rNum}">${cellsXml.join('')}</row>`;
  });

  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>');
  zip.folder('_rels')!.file('.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>');
  const xl = zip.folder('xl')!;
  xl.file('workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets><sheet name="Hoja1" sheetId="1" r:id="rId1"/></sheets></workbook>');
  xl.folder('_rels')!.file('workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>');
  xl.file('styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/><numFmt numFmtId="165" formatCode="mm-dd-yy"/></numFmts>' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="4">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '</cellXfs></styleSheet>');
  xl.folder('worksheets')!.file('sheet1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${sheetRowsXml}</sheetData></worksheet>`);

  return await zip.generateAsync({ type: 'blob' });
}

export function generarCsvSiigoTexto(lista: FacturaAcap[], cfg: ConfigSiigo): string {
  const filas = construirFilasSiigo(lista, cfg);
  const escCsv = (v: unknown) => {
    const s = String(v ?? '');
    return (s.includes(',') || s.includes('"') || s.includes('\n')) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [SIIGO_HEADERS.map(escCsv).join(','), ...filas.map(r => r.map(escCsv).join(','))].join('\r\n');
}

export function extraerAcapDesdeRows(
  rows: unknown[][],
  origen: string,
  cfg: ConfigSiigo,
  nextConsecutivo: number,
  directorio: ProductoDirectorioAcap[]
): FacturaAcap[] {
  const { fruver46 } = obtenerPlantillasAcapActivas(directorio);
  const firstNonEmpty = rows.find(r => r && r.some(c => c !== null && String(c).trim() !== '')) || [];
  const hdrTxt = firstNonEmpty.map(c => String(c || '').toUpperCase()).join('|');

  if (hdrTxt.includes('TIPO DE COMPROBANTE') && hdrTxt.includes('IDENTIFICACI')) {
    const porCons = new Map<string, FacturaAcap>();
    rows.slice(1).forEach(r => {
      if (!r || !r.length) return;
      const cons = String(r[1] || '').trim() || String(nextConsecutivo);
      const nit = String(r[2] || '').trim().replace(/[^0-9]/g, '');
      const desc = String(r[14] || '').trim();
      if (!nit || !desc) return;
      if (!porCons.has(cons)) {
        porCons.set(cons, {
          id: Date.now() + Math.random(),
          consecutivo: parseInt(cons, 10) || nextConsecutivo,
          nit,
          cliente: DIRECTORIO_EMPRESAS[nit] || `TERCERO NIT ${nit}`,
          tipoCanasta: 'fruver_46',
          granTotalExcel: limpiarNumero(r[28]) || 0,
          observaciones: String(r[30] || '').trim() || `ACAP SIIGO (${origen})`,
          items: [],
        });
      }
      const fac = porCons.get(cons)!;
      const codImp = String(r[22] || '').trim();
      const ivaPct = codImp === cfg.codIva19 ? 19 : (codImp === cfg.codIva5 ? 5 : 0);
      fac.items.push({
        activo: true,
        codigoProd: String(r[13] || cfg.codProducto).trim(),
        prefijo: obtenerPrefijo(desc),
        descripcion: desc,
        unidad: 'KGM',
        cantBase: Math.max(1, Number(r[17]) || 1),
        cantidad: Math.max(1, Number(r[17]) || 1),
        valorUnitario: Number(r[18]) || 0,
        ivaPct,
      });
    });
    const res = Array.from(porCons.values());
    res.forEach(f => { if (!f.granTotalExcel) f.granTotalExcel = calcularTotalItems(f.items); });
    return res;
  }

  const buscarNombreSiigoFruver = (rawName: string) => {
    const n = normalizarTextoComparacion(rawName);
    const mapa: Record<string, string> = {
      'PLATANO': 'Plátano verde', 'TOMATE': 'Tomate chonto', 'BANANO': 'Banano común',
      'LECHUGA': 'Lechuga común', 'PAPA COMUN': 'Papa pastusa', 'PAPA PASTUSA': 'Papa pastusa',
      'PIMENTON': 'Pimentón rojo', 'CEBOLLA JUNCA': 'Cebolla junca (larga)', 'CEBOLLA LARGA': 'Cebolla junca (larga)',
      'ARVEJA VERDE': 'Arveja verde, cruda', 'YUCA': 'Yuca, cruda', 'ZANAHORIA': 'Zanahoria, cruda',
      'MANZANA': 'Manzana nacional', 'LIMON': 'Limón', 'MANGO': 'Mango comun',
      'TOMATE ARBOL': 'Tomate de árbol', 'MELON': 'Melón', 'MARACUYA': 'Maracuyá', 'PINA': 'Piña', 'PIÑA': 'Piña',
    };
    const buscado = mapa[n] || rawName;
    return fruver46.find(p => normalizarTextoComparacion(p.descripcion) === normalizarTextoComparacion(buscado)) || null;
  };

  const esMultiCol = rows.some(r => {
    if (!r) return false;
    const txt = r.map(x => String(x || '')).join(' ').toUpperCase();
    return txt.includes('PERECEDEROS') || (txt.includes('FRUTAS') && txt.includes('GRANOS'));
  });
  if (esMultiCol) {
    const seccionesFruver = ['PERECEDEROS', 'FRUTAS'];
    const otrasSecciones = ['GRANOS', 'LACTEOS', 'CARNES', 'PANES'];
    const secCol: Record<number, string> = {};
    const items: ItemFacturaComun[] = [];
    let objAcap = 0;

    rows.forEach(rawRow => {
      if (!rawRow || !rawRow.length) return;
      const vals = rawRow.map(c => (c === null || c === undefined) ? '' : String(c).trim());
      const rowUp = vals.join(' ').toUpperCase();
      if (rowUp.includes('ACAP') && !rowUp.includes('TOTAL')) {
        const nums = vals.map(limpiarNumero).filter(n => n > 10000);
        if (nums.length > 0) objAcap = nums[0];
      }
      for (let c = 0; c < vals.length; c++) {
        const h = vals[c].toUpperCase().trim();
        if (seccionesFruver.includes(h) || otrasSecciones.includes(h)) secCol[c] = h;
      }
      Object.entries(secCol).forEach(([cStr, sec]) => {
        if (!seccionesFruver.includes(sec)) return;
        const c = Number(cStr);
        const nom = (vals[c] || '').trim();
        const pres = (vals[c + 1] || '').trim();
        const cantRaw = limpiarNumero(vals[c + 2]);
        if (!nom || !cantRaw || cantRaw <= 0) return;
        const nomUp = nom.toUpperCase().trim();
        if (seccionesFruver.includes(nomUp) || otrasSecciones.includes(nomUp)) return;
        const ref = buscarNombreSiigoFruver(nom);
        const descFinal = ref ? ref.descripcion : nom;
        let cant = Math.round(cantRaw);
        if (pres.toUpperCase().includes('GRAM')) cant = Math.max(1, Math.round(cantRaw / 1000));
        items.push({
          activo: true,
          codigoProd: ref?.codigoProd || cfg.codProducto,
          prefijo: obtenerPrefijo(descFinal),
          descripcion: descFinal,
          unidad: 'KGM',
          cantBase: cant,
          cantidad: cant,
          valorUnitario: ref?.valorUnitario || 4000,
          ivaPct: normalizarIvaTarifa(ref?.ivaPct || 0),
          esAjuste: !!ref?.esAjuste,
        });
      });
    });
    if (!items.length) return [];
    const fac: FacturaAcap = {
      id: Date.now() + Math.random(),
      consecutivo: nextConsecutivo,
      nit: '800136100',
      cliente: 'ASOCIACION LOS OSITOS',
      tipoCanasta: 'fruver_46',
      granTotalExcel: objAcap || calcularTotalItems(items),
      observaciones: `ACAP FRUVER (${origen})`,
      items,
    };
    if (objAcap > 0) cuadrarFruverAcap(fac, directorio);
    return [fac];
  }

  // Parser general secuencial de tablas Excel/CSV (CLIENTE / NIT / CONTRATO / ALIMENTO... / GRAN TOTAL)
  const facturasSeq: FacturaAcap[] = [];
  let cons = nextConsecutivo;
  let nitActual: string | null = null;
  let clienteActual = '';
  let contratoActual = '';
  let enItems = false;
  let colAlimento = -1, colUnidad = -1, colCantidad = -1, colVunit = -1, colIva = -1;
  let headerExplicito = false;
  let itemsActuales: ItemFacturaComun[] = [];
  let granTotalExcel: number | null = null;

  const guardarSeqSiHay = () => {
    if (nitActual && itemsActuales.length > 0) {
      const tot = calcularTotalItems(itemsActuales);
      facturasSeq.push({
        id: Date.now() + Math.random(),
        consecutivo: cons++,
        nit: nitActual,
        cliente: DIRECTORIO_EMPRESAS[nitActual] || clienteActual || `TERCERO NIT ${nitActual}`,
        tipoCanasta: 'fruver_46',
        granTotalExcel: granTotalExcel || tot,
        observaciones: contratoActual || `ACAP SIIGO (${origen})`,
        items: itemsActuales,
      });
    }
    itemsActuales = [];
    granTotalExcel = null;
  };

  for (const rawRow of rows) {
    if (!rawRow || !rawRow.length) continue;
    const vals = rawRow.map(c => (c === null || c === undefined) ? '' : String(c).trim());
    const valsPrincipales = vals.slice(0, 9);
    const textoFila = valsPrincipales.join(' ').trim().toUpperCase();
    if (!textoFila) continue;

    const idxCliente = valsPrincipales.findIndex(x => (x || '').toUpperCase().includes('CLIENTE'));
    if (idxCliente !== -1 && idxCliente <= 5) {
      const resto = valsPrincipales.slice(idxCliente + 1).filter(x => x !== '');
      if (resto.length > 0) {
        if (itemsActuales.length > 0) guardarSeqSiHay();
        enItems = false;
        clienteActual = resto[0];
        continue;
      }
    }

    const mNit = textoFila.match(/NIT\s*[:.]?\s*(\d+)/i);
    if (mNit) {
      if (itemsActuales.length > 0) guardarSeqSiHay();
      nitActual = mNit[1];
      enItems = false;
      continue;
    }

    if (textoFila.includes('PARA FACTURAR') || textoFila.includes('RPP MES') || textoFila.startsWith('CONTRATO')) {
      if (itemsActuales.length > 0) guardarSeqSiHay();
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

    const idxAlim = valsPrincipales.findIndex(x => ['ALIMENTO', 'PRODUCTO', 'DESCRIPCION', 'DETALLE', 'ARTICULO', 'ITEM'].includes((x || '').trim().toUpperCase()));
    if (idxAlim !== -1) {
      colAlimento = idxAlim;
      colUnidad = -1; colCantidad = -1; colVunit = -1; colIva = -1;
      for (let c = idxAlim + 1; c < valsPrincipales.length; c++) {
        const h = (valsPrincipales[c] || '').toUpperCase();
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
      const rango = vals.slice(Math.max(0, colAlimento), Math.max(0, colAlimento) + 7);
      const nums = rango.map(limpiarNumero).filter(n => n > 0);
      if (nums.length > 0) granTotalExcel = nums[nums.length - 1];
      guardarSeqSiHay();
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

      if (!headerExplicito && cant === 0 && colAlimento + 2 < valsPrincipales.length) {
        const posibleCant = limpiarNumero(vals[colAlimento + 2]);
        const posibleVunit = limpiarNumero(vals[colAlimento + 3]);
        if (posibleCant > 0 && posibleVunit > 0) {
          unidadTxt = vals[colAlimento + 1];
          cant = posibleCant;
          vUnit = posibleVunit;
          ivaRaw = colAlimento + 4 < vals.length ? vals[colAlimento + 4] : 0;
        }
      }

      if (cant > 0 && vUnit > 0) {
        const descLimpia = limpiarDesc(nombreProd);
        const ref = buscarNombreSiigoFruver(descLimpia);
        itemsActuales.push({
          activo: true,
          codigoProd: ref?.codigoProd || cfg.codProducto,
          prefijo: obtenerPrefijo(descLimpia),
          descripcion: descLimpia,
          unidad: detectarUnidad(descLimpia, unidadTxt) || 'KGM',
          cantBase: cant,
          cantidad: cant,
          valorUnitario: Math.round(vUnit * 100) / 100,
          ivaPct: normalizarIvaTarifa(ivaRaw),
          esAjuste: !!ref?.esAjuste,
        });
      }
    }
  }

  guardarSeqSiHay();
  return facturasSeq;
}
