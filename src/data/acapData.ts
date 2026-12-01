import { PLANTILLAS_REFRIGERIOS_DEFAULT } from './lgcData';

export interface ItemAcapBase {
  codigoProd: string;
  descripcion: string;
  cantBase: number;
  valorUnitario: number;
  ivaPct: number;
  esAjuste?: boolean;
  ratioPack?: number;
}

export interface ProductoDirectorioAcap {
  id: string;
  codigoProd: string;
  descripcion: string;
  cantBase: number;
  valorUnitario: number;
  ivaPct: number;
  categoria: string;
  origenTipo: 'fruver' | 'rpp_funza' | 'refris_funza' | 'custom';
  origenIndice: number;
}

export const SIIGO_HEADERS: string[] = [
      'Tipo de comprobante', 'Consecutivo', 'Identificación tercero', 'Sucursal',
      'Código centro/subcentro de costos', 'Fecha de elaboración  ', 'Sigla Moneda', 'Tasa de cambio',
      'Nombre contacto', 'Email Contacto', 'Orden de compra', 'Orden de entrega',
      'Fecha orden de entrega', 'Código producto', 'Descripción producto', 'Identificación vendedor',
      'Código de Bodega', 'Cantidad producto', 'Valor unitario', 'Valor Descuento',
      'Base AIU', 'Identificación ingreso para terceros', 'Código impuesto cargo', 'Código impuesto cargo dos',
      'Código impuesto retención', 'Código ReteICA', 'Código ReteIVA', 'Código forma de pago',
      'Valor Forma de Pago', 'Fecha Vencimiento', 'Observaciones'
    ];

export const PLANTILLA_ACAP_FRUVER_DEFAULT: ItemAcapBase[] = [
      { codigoProd: '500', descripcion: 'Acelga', cantBase: 3, valorUnitario: 2900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Aguacate', cantBase: 2, valorUnitario: 12000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Ahuyama', cantBase: 8, valorUnitario: 4000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Ajo', cantBase: 1, valorUnitario: 19507, ivaPct: 0, esAjuste: true },
      { codigoProd: '500', descripcion: 'Apio', cantBase: 5, valorUnitario: 3900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Arracacha amarilla', cantBase: 4, valorUnitario: 5400, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Arveja verde, cruda', cantBase: 4, valorUnitario: 16000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Banano común', cantBase: 58, valorUnitario: 3900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Calabaza', cantBase: 4, valorUnitario: 2600, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Cebolla cabezona', cantBase: 18, valorUnitario: 3700, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Cebolla junca (larga)', cantBase: 16, valorUnitario: 7300, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Cilantro', cantBase: 2, valorUnitario: 8000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Coliflor', cantBase: 4, valorUnitario: 7800, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Curuba', cantBase: 32, valorUnitario: 4950, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Espinaca', cantBase: 10, valorUnitario: 6751, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Fresa', cantBase: 20, valorUnitario: 8700, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Guascas', cantBase: 1, valorUnitario: 7607, ivaPct: 0, esAjuste: true },
      { codigoProd: '500', descripcion: 'Guayaba', cantBase: 38, valorUnitario: 4900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Lechuga común', cantBase: 9, valorUnitario: 9900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Limón', cantBase: 2, valorUnitario: 8915, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Lulo', cantBase: 33, valorUnitario: 3500, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Maíz tierno', cantBase: 3, valorUnitario: 6800, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Mandarina', cantBase: 34, valorUnitario: 7800, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Mango comun', cantBase: 17, valorUnitario: 9796, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Mango Tommy', cantBase: 23, valorUnitario: 9000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Manzana nacional', cantBase: 38, valorUnitario: 5700, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Maracuyá', cantBase: 38, valorUnitario: 8100, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Melón', cantBase: 41, valorUnitario: 7400, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Mora', cantBase: 40, valorUnitario: 5300, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Naranja', cantBase: 50, valorUnitario: 8900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Papa pastusa', cantBase: 72, valorUnitario: 6000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Papa criolla', cantBase: 23, valorUnitario: 8811, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Papaya', cantBase: 40, valorUnitario: 4475, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Pepino cohombro', cantBase: 9, valorUnitario: 3260, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Pepino de guiso', cantBase: 6, valorUnitario: 5109, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Perejil', cantBase: 1, valorUnitario: 12000, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Pimentón rojo', cantBase: 1, valorUnitario: 8095, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Piña', cantBase: 62, valorUnitario: 4900, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Plátano maduro', cantBase: 33, valorUnitario: 7266, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Plátano verde', cantBase: 34, valorUnitario: 8200, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Remolacha', cantBase: 8, valorUnitario: 8002, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Tomate chonto', cantBase: 41, valorUnitario: 7450, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Tomate de árbol', cantBase: 48, valorUnitario: 3500, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Tomillo', cantBase: 1, valorUnitario: 7794, ivaPct: 0, esAjuste: true },
      { codigoProd: '500', descripcion: 'Yuca, cruda', cantBase: 16, valorUnitario: 7600, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'Zanahoria, cruda', cantBase: 19, valorUnitario: 7567, ivaPct: 0 }
    ];

export const PLANTILLA_ACAP_REFRIS_DEFAULT: ItemAcapBase[] = [
      { codigoProd: '500', descripcion: 'PAN X 25 G.', ratioPack: 1, cantBase: 93, valorUnitario: 400, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'BANANO', ratioPack: 1, cantBase: 93, valorUnitario: 650, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'NARANJA', ratioPack: 1, cantBase: 93, valorUnitario: 600, ivaPct: 0 },
      { codigoProd: '500', descripcion: 'LECHE X 200 ML', ratioPack: 2, cantBase: 186, valorUnitario: 1500, ivaPct: 0 }
    ];

export function construirDirectorioAcapDefault(): ProductoDirectorioAcap[] {
  const lista: ProductoDirectorioAcap[] = [];
  PLANTILLA_ACAP_FRUVER_DEFAULT.forEach((it, idx) => {
    lista.push({
      id: `acap_fruver_${idx}`,
      codigoProd: it.codigoProd || '500',
      descripcion: it.descripcion,
      cantBase: it.cantBase || 1,
      valorUnitario: Number(it.valorUnitario) || 0,
      ivaPct: Number(it.ivaPct) || 0,
      categoria: 'Fruver ACAP 46',
      origenTipo: 'fruver',
      origenIndice: idx
    });
  });
  (PLANTILLAS_REFRIGERIOS_DEFAULT['rpp_funza_sin_barrera'] || []).forEach((it, idx) => {
    lista.push({
      id: `acap_rpp_${idx}`,
      codigoProd: '500',
      descripcion: it.descripcion,
      cantBase: it.cantBase || 1,
      valorUnitario: Number(it.valorUnitario) || 0,
      ivaPct: Number(it.ivaPct) || 0,
      categoria: 'RPP Funza Siigo',
      origenTipo: 'rpp_funza',
      origenIndice: idx
    });
  });
  PLANTILLA_ACAP_REFRIS_DEFAULT.forEach((it, idx) => {
    lista.push({
      id: `acap_refri_${idx}`,
      codigoProd: it.codigoProd || '500',
      descripcion: it.descripcion,
      cantBase: it.cantBase || 1,
      valorUnitario: Number(it.valorUnitario) || 0,
      ivaPct: Number(it.ivaPct) || 0,
      categoria: 'Refris Funza Siigo',
      origenTipo: 'refris_funza',
      origenIndice: idx
    });
  });
  return lista;
}

export function combinarDirectorioAcapConDefault(lista: ProductoDirectorioAcap[] | null | undefined): ProductoDirectorioAcap[] {
  const defaults = construirDirectorioAcapDefault();
  if (!Array.isArray(lista) || !lista.length) return defaults;
  const porId = new Map(lista.map(p => [String(p.id), p]));
  const resultado = defaults.map(d => porId.has(String(d.id)) ? { ...d, ...porId.get(String(d.id)) } : d);
  const defaultIds = new Set(defaults.map(d => String(d.id)));
  lista.forEach(p => { if (!defaultIds.has(String(p.id))) resultado.push(p); });
  return resultado;
}
