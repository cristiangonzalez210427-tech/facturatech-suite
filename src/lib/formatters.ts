import { CATALOGO_HISTORICO_FAMIS_DEFAULT, ProductoDirectorioLgc } from '../data/lgcData';

export function normalizarIvaTarifa(val: unknown): number {
  let raw = typeof val === 'number' ? val : limpiarNumero(val);
  if (raw > 0 && raw < 1) raw = raw * 100;
  const pct = Math.round(raw || 0);
  if (pct >= 18 && pct <= 20) return 19;
  if (pct >= 4 && pct <= 6) return 5;
  if (pct >= 15 && pct <= 16) return 16;
  return 0;
}

export function calcularLinea(cant: number, vUnit: number, ivaPct: number) {
  const pct = normalizarIvaTarifa(ivaPct);
  const base = Math.round(cant * vUnit * 100) / 100;
  const valIva = pct > 0 ? Math.round(base * (pct / 100) * 100) / 100 : 0;
  const total = Math.round((base + valIva) * 100) / 100;
  return { base, valIva, total };
}

export interface ItemFacturaComun {
  activo: boolean;
  prefijo: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
  cantBase?: number;
  valorUnitario: number;
  ivaPct: number;
  p1?: number;
  p2?: number;
  rolFunza?: string;
  codigoProd?: string;
  esAjuste?: boolean;
  ratioPack?: number;
}

export function calcularTotalItems(items: ItemFacturaComun[]): number {
  let sum = 0;
  for (const it of items) {
    if (!it.activo) continue;
    sum += calcularLinea(it.cantidad, it.valorUnitario, it.ivaPct).total;
  }
  return Math.round(sum * 100) / 100;
}

export function limpiarNumero(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  let s = String(val).trim().replace(/[$\s%]/g, '');
  if (s.includes('.') && s.includes(',')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

export function formatearNum(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

export function fmtCOP(val: number): string {
  return '$' + Math.round(Number(val) || 0).toLocaleString('es-CO');
}

export function formatearPesosCol(val: number): string {
  const n = Math.round((Number(val) || 0) * 100) / 100;
  return '$ ' + n.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatearNumeroPysAcap(n: number): string {
  return Math.round(Number(n) || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function limpiarDesc(desc: string): string {
  return String(desc || '').trim().toUpperCase().replace(/[,;"]/g, ' ').replace(/\s+/g, ' ');
}

export function normalizarTextoComparacion(txt: string): string {
  return String(txt || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function obtenerPrefijo(desc: string): string {
  const letras = desc.replace(/[^A-ZÁÉÍÓÚÑ]/gi, '').toUpperCase();
  return (letras.slice(0, 3) || 'PRD').padEnd(3, 'X');
}

export function detectarUnidad(desc: string, unidadCol = ''): string {
  const u = (unidadCol || '').trim().toUpperCase();
  if (['KILO', 'KILOS', 'KILOGRAMO', 'KGM', 'KG'].includes(u)) return 'KGM';
  if (['LITRO', 'LITROS', 'LTR', 'LT'].includes(u)) return 'LTR';
  if (['LIBRA', 'LIBRAS', 'LBR', 'LB'].includes(u)) return 'LBR';
  if (['PAQUETE', 'PAQUETES', 'PAQ', 'PA'].includes(u)) return 'PA';
  if (['UNIDAD', 'UNIDADES', 'UND', 'UN', '94', 'NIU'].includes(u)) return '94';
  if (['BOLSA', 'BOLSAS', 'CAJA', 'CAJAS'].includes(u)) return '94';

  const d = ` ${desc} `.toUpperCase();
  if ([' KILOS', ' KILO ', ' KGM', ' KG '].some(k => d.includes(k))) return 'KGM';
  if (d.includes('UNIDAD') || d.includes(' UND') || d.includes('CUBETA')) return '94';
  if ([' 1000 CC', ' 500 CC', ' LITRO', ' LTR', ' BOLSA X 1000'].some(k => d.includes(k))) return 'LTR';
  if ([' 500 GR', ' LIBRA', ' LIBRAS', ' LBR'].some(k => d.includes(k))) return 'LBR';
  if ([' PAQ ', ' PAQUETE'].some(k => d.includes(k))) return 'PA';
  return '94';
}

export function numeroALetras(numInput: number): string {
  let num = Math.round(Number(numInput) || 0);
  if (num === 0) return 'CERO PESOS';

  const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const especiales = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISEIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
  const veintes = ['VEINTE', 'VEINTIUN', 'VEINTIDOS', 'VEINTITRES', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISEIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  const decenas = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

  function menorMil(n: number): string {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    const c = Math.floor(n / 100);
    const r = n % 100;
    let txt = c > 0 ? centenas[c] : '';
    if (r > 0) {
      if (txt) txt += ' ';
      if (r < 10) txt += unidades[r];
      else if (r < 20) txt += especiales[r - 10];
      else if (r < 30) txt += veintes[r - 20];
      else {
        const d = Math.floor(r / 10);
        const u = r % 10;
        txt += decenas[d] + (u > 0 ? ' Y ' + unidades[u] : '');
      }
    }
    return txt;
  }

  const millones = Math.floor(num / 1000000);
  const miles = Math.floor((num % 1000000) / 1000);
  const resto = num % 1000;
  const partes: string[] = [];

  if (millones > 0) {
    partes.push(millones === 1 ? 'UN MILLON' : `${menorMil(millones)} MILLONES`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? 'MIL' : `${menorMil(miles)} MIL`);
  }
  if (resto > 0) {
    partes.push(menorMil(resto));
  }

  let res = partes.join(' ').trim();
  if (miles === 0 && resto === 0 && millones > 0) res += ' DE PESOS';
  else res += ' PESOS';
  return res;
}

export function numeroALetrasAcap(num: number): string {
  const base = numeroALetras(Math.round(Number(num) || 0)).toLowerCase();
  return base ? (base.charAt(0).toUpperCase() + base.slice(1) + ' m/cte') : 'Cero pesos m/cte';
}

export function buscarPrecioHistoricoFamis(
  desc: string,
  directorioLgc?: ProductoDirectorioLgc[]
): { pref?: string; vu: number; und: string; iva: number } | null {
  const dClean = desc.toUpperCase().replace(/[.,;:()]/g, '').replace(/\s+/g, ' ').trim();
  const catalogo: Record<string, { pref?: string; vu: number; und: string; iva: number }> = {
    ...CATALOGO_HISTORICO_FAMIS_DEFAULT,
  };
  if (directorioLgc?.length) {
    directorioLgc.forEach(p => {
      if (p.origenTipo === 'famis' && p.origenClave) {
        catalogo[p.origenClave] = { pref: p.prefijo, vu: p.valorUnitario, und: p.unidad, iva: p.ivaPct };
      }
    });
  }
  const keys = Object.keys(catalogo).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (dClean.includes(k)) return catalogo[k];
  }
  if (dClean.includes('QUESO') && dClean.includes('16')) return catalogo['QUESO DOBLE CREMA TAJADO 16'];
  if (dClean.includes('QUESO') && dClean.includes('35')) return catalogo['QUESO DOBLE CREMA TAJADO 35'];
  if (dClean.includes('LECHE') && !dClean.includes('PAN')) return catalogo['LECHE 200'];
  return null;
}

export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function descargarArchivoTexto(contenido: string, nombre: string, mime = 'text/csv;charset=utf-8;') {
  descargarBlob(new Blob([contenido], { type: mime }), nombre);
}
