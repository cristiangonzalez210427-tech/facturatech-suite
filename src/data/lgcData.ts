export interface ItemBaseLgc {
  prefijo: string;
  descripcion: string;
  unidad: string;
  cantBase?: number;
  pesoRelativo?: number;
  ratioPack?: number;
  valorUnitario: number;
  ivaPct: number;
  p1?: number;
  p2?: number;
  rolFunza?: string;
}

export interface ProductoDirectorioLgc {
  id: string;
  prefijo: string;
  descripcion: string;
  unidad: string;
  valorUnitario: number;
  ivaPct: number;
  cantBase: number;
  categoria: string;
  origenTipo: string;
  origenClave: string | null;
  origenIndice: number;
}

export const DIRECTORIO_EMPRESAS: Record<string, string> = {"800141359": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR CHAPARRAL LA LLANURITA", "800231495": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR SANTA TERESITA", "901753677": "ASOCIACION CAMPESINA APOSENTOS BOJACA A.C.A.B", "900244596": "FUNDACION SIN BARRERA", "800062616": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR", "800061516": "ASOCIACION DE USUARIOS DEL PROGRAMA DE HOGARES DE BIENESTAR EL BARRIO EL CODITO", "800063373": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES DE BIENESTAR DEL BARRIO PINARES DE SAN CRISTOBAL", "800063693": "ASOCIACION DE PADRES DE FAMILIA Y MADRES COMUNITARIAS DE LOS HOGARES DE BIENESTAR DEL BARRIO LA GLORIA Y SAN JACINTO", "800063694": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES DE BIENESTAR LA YE", "900191343": "ASOCIACION DE PADRES USUARIOS Y MADRES COMUNITARIAS DESPERTAR DEL MAÑANA MULTIPLE -ASDEMA", "800183178": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES DE LOS HOGARES DE BIENESTAR GENERACION 2000", "800229362": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR DE LOS BARRIOS VERBENAL Y REFUGIO", "800145628": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES DE HOGARES DE BIENESTAR NUEVA SANTAFE", "800142623": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR ASONUTRIDEN", "800145094": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR NUEVO RENACER", "800141256": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR ZONA 11", "830036389": "ASOCIACION DE PADRES DE FAMILIA USUARIOS DE LOS HOGARES COMUNITARIOS DE BIENESTAR NIÑOS SIGLO XXI", "800087934": "ASOCIACION DE PADRES DE HOGARES COMUNITARIOS DE BIENESTAR COSTA AZUL", "900259369": "ASOCIACION DE PADRES USUARIOS Y MADRES COMUNITARIAS ANGELES DEL FUTURO GAITANA 4", "800143399": "ASOCIACION DE PADRES DE HOGARES COMUNITARIOS DE BIENESTAR PUERTA DEL SOL", "800071858": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR FAMILIAR JUGRACACIS", "800061953": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR DEL BARRIO NUEVA ZELANDIA", "800146001": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR EL HIJO FELIZ", "800137234": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR PANTANITOS Y JARDIN", "800124288": "ASOCIACION DE PADRES USUARIOS DE LOS HOGARES DE BIENESTAR BRISAS DE BUENAVISTA", "800060957": "ASOCIACION DE PADRES DE FAMILIA HOGARES DE BIENESTAR BARRIO CANAIMA", "800060961": "ASOCIACION DE USUARIOS DEL PROGRAMA HOGARES DE BIENESTAR DEL BARRIO BUENAVISTA", "800143030": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR PROGRESO INFANTIL", "800110619": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE LA ASOCIACION BARRIOS UNIDOS", "800144385": "ASOCIACION DE PADRES USUARIOS COMUNITARIOS DE BIENESTAR DELICIAS DEL CARMEN", "800112895": "ASOCIACION DE PADRES USUARIOS DE LOS HOGARES DE BIENESTAR BARRIOS UNIDOS DEL NORTE SAN CRISTOBAL", "800116709": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR BENEFAT", "800177785": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR VIDA Y FUTURO DE LA NIÑEZ", "804017278": "FUNDACION PARA EL FOMENTO, DESARROLLO Y BIENESTAR DE LA C", "800230854": "ASOCIACION DE PADRES DE FAMILIA USUARIOS DE HOGARES DE BIENESTAR EDUCAR Y FORMAR", "830029334": "ASOCIACION DE USUARIOS DEL PROGRAMA HOGARES DE BIENESTAR SECTOR CASALOMA RINCON DE GALICIA Y PORVENIR DE LA ESTANCIA", "901121493": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR DEJANDO HUELLA", "800062544": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES DE BIENESTAR POTOSI", "800062890": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR EL ENSUEÑO", "830031443": "ASOCIACION DE PADRES DE HOGARES DE BIENESTAR FAMILIAR FUTUROS DE COLOMBIA", "800063330": "ASOCIACION DE PADRES USUARIOS DE HOGARES DE BIENESTAR LOS LACHES", "800143402": "ASOCIACION DE AGENTES EDUCATIVAS Y MADRES COMUNITARIAS FUTURO DE LA PLAYA", "901018058": "ASOCIACION DE MADRES COMUNITARIAS Y PADRES USUARIOS DE HOGARES AGRUPADOS UN MUNDO DE AMOR", "800061872": "ASOCIACION DE PADRES HOGARES DE BIENESTAR INFANCIA FELIZ SECTOR VILLA SUAITA", "800082246": "ASOCIACION DE PADRES USUARIOS DE LOS HOGARES DE BIENESTAR LA ISLA DEL SOL", "800177555": "ASOCIACION DE PADRES USUARIOS DE LOS HOGARES DE BIENESTAR FAMILIAR MALVINAS SAN MARTIN DE LOBA II SECTOR", "800137279": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR TOBERIN", "800138259": "ASOCIACION DE PADRES USUARIOS DE HOGARES COMUNITARIOS DE BIENESTAR EL VERBENAL II", "800136100": "ASOCIACION LOS OSITOS", "800146527": "ASOCIACION DE PADRES DE USUARIOS DE HOGARES DE BIENESTAR NUEVO DESPERTAR", "901137853": "ASOCIACION ANGELES DE DIOS"};

export const PLANTILLA_39_DEFAULT: ItemBaseLgc[] = [
      { cantBase: 394, prefijo: 'GAL', descripcion: 'GALLETA DE COCO', unidad: '94', valorUnitario: 870, ivaPct: 0 },
      { cantBase: 587, prefijo: 'MAN', descripcion: 'MANTECADA', unidad: '94', valorUnitario: 650, ivaPct: 0 },
      { cantBase: 375, prefijo: 'HOJ', descripcion: 'HOJALDRE', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 187, prefijo: 'MOJ', descripcion: 'MOJICON', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 936, prefijo: 'PAN', descripcion: 'PAN BLANDITO', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 375, prefijo: 'PAN', descripcion: 'PAN', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 749, prefijo: 'PAN', descripcion: 'PAN QUESO', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 561, prefijo: 'MOG', descripcion: 'MOGOLLA', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 15,  prefijo: 'TOS', descripcion: 'TOSTADA', unidad: 'PA', valorUnitario: 3900, ivaPct: 0 },
      { cantBase: 15,  prefijo: 'PAN', descripcion: 'PAN TAJADO', unidad: 'PA', valorUnitario: 4600, ivaPct: 0 },
      { cantBase: 188, prefijo: 'CRO', descripcion: 'CROISSANT', unidad: '94', valorUnitario: 390, ivaPct: 0 },
      { cantBase: 2229,prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 750, ivaPct: 0 },
      { cantBase: 336, prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA', unidad: 'LTR', valorUnitario: 8100, ivaPct: 0 },
      { cantBase: 82,  prefijo: 'YOG', descripcion: 'YOGURTH', unidad: 'LTR', valorUnitario: 16383.2, ivaPct: 19 },
      { cantBase: 15,  prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA X 200ML', unidad: '94', valorUnitario: 1848.74, ivaPct: 19 },
      { cantBase: 10,  prefijo: 'CAR', descripcion: 'CARNE DE CERDO', unidad: 'KGM', valorUnitario: 29800, ivaPct: 0 },
      { cantBase: 82,  prefijo: 'CAR', descripcion: 'CARNE DE POLLO', unidad: 'KGM', valorUnitario: 24800, ivaPct: 0 },
      { cantBase: 44,  prefijo: 'CAR', descripcion: 'CARNE DE RES', unidad: 'KGM', valorUnitario: 35700, ivaPct: 0 },
      { cantBase: 28,  prefijo: 'CAR', descripcion: 'CARNE DE RES MAGRA', unidad: 'KGM', valorUnitario: 31900, ivaPct: 0 },
      { cantBase: 6,   prefijo: 'HIG', descripcion: 'HIGADO DE RES', unidad: 'KGM', valorUnitario: 25100, ivaPct: 0 },
      { cantBase: 6,   prefijo: 'MOL', descripcion: 'MOLLEJA DE POLLO', unidad: 'KGM', valorUnitario: 19450, ivaPct: 0 },
      { cantBase: 46,  prefijo: 'QUE', descripcion: 'QUESO DOBLE CREMA TAJADO', unidad: 'KGM', valorUnitario: 18900, ivaPct: 0 },
      { cantBase: 60,  prefijo: 'ACE', descripcion: 'ACEITE', unidad: 'LTR', valorUnitario: 10504.2, ivaPct: 19 },
      { cantBase: 15,  prefijo: 'AJO', descripcion: 'AJONJOLI', unidad: 'PA', valorUnitario: 2478.99, ivaPct: 19 },
      { cantBase: 324, prefijo: 'ARR', descripcion: 'ARROZ', unidad: 'LBR', valorUnitario: 2900, ivaPct: 0 },
      { cantBase: 15,  prefijo: 'ARV', descripcion: 'ARVEJA', unidad: 'LBR', valorUnitario: 2950, ivaPct: 0 },
      { cantBase: 120, prefijo: 'AZU', descripcion: 'AZUCAR', unidad: 'LBR', valorUnitario: 2809.52, ivaPct: 5 },
      { cantBase: 15,  prefijo: 'CHO', descripcion: 'CHOCOLATE', unidad: '94', valorUnitario: 9190.48, ivaPct: 5 },
      { cantBase: 15,  prefijo: 'FEC', descripcion: 'FECULA DE MAIZ', unidad: 'LBR', valorUnitario: 6816.81, ivaPct: 19 },
      { cantBase: 14,  prefijo: 'FRI', descripcion: 'FRIJOL', unidad: 'LBR', valorUnitario: 11500, ivaPct: 0 },
      { cantBase: 30,  prefijo: 'HAR', descripcion: 'HARINA DE MAIZ', unidad: 'LBR', valorUnitario: 4666.67, ivaPct: 5 },
      { cantBase: 30,  prefijo: 'HAR', descripcion: 'HARINA DE TRIGO', unidad: 'LBR', valorUnitario: 4476.19, ivaPct: 5 },
      { cantBase: 30,  prefijo: 'LEN', descripcion: 'LENTEJA', unidad: 'LBR', valorUnitario: 5200, ivaPct: 0 },
      { cantBase: 75,  prefijo: 'PAN', descripcion: 'PANELA', unidad: '94', valorUnitario: 4800, ivaPct: 0 },
      { cantBase: 30,  prefijo: 'FID', descripcion: 'FIDEOS CABELLO DE ANGEL', unidad: 'PA', valorUnitario: 2333.33, ivaPct: 5 },
      { cantBase: 90,  prefijo: 'SPA', descripcion: 'SPAGUETTI', unidad: 'PA', valorUnitario: 3190.47, ivaPct: 5 },
      { cantBase: 30,  prefijo: 'PAS', descripcion: 'PASTA ALIMENTICIA', unidad: 'PA', valorUnitario: 2269.52, ivaPct: 5 },
      { cantBase: 33,  prefijo: 'SAL', descripcion: 'SAL', unidad: 'LBR', valorUnitario: 1528, ivaPct: 0 },
      { cantBase: 15,  prefijo: 'VIN', descripcion: 'VINAGRE', unidad: 'VI', valorUnitario: 3193.47, ivaPct: 19 }
    ];

export const PLANTILLAS_REFRIGERIOS_DEFAULT: Record<string, ItemBaseLgc[]> = {
      '1075': [
        { prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA X 200ML', unidad: '94', valorUnitario: 1177.67, ivaPct: 19, pesoRelativo: 0.45, cantBase: 430 },
        { prefijo: 'GAL', descripcion: 'GALLETA INDIVIDUAL', unidad: 'PA', valorUnitario: 529.41, ivaPct: 19, pesoRelativo: 0.20, cantBase: 430 },
        { prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 590, ivaPct: 0, pesoRelativo: 0.20, cantBase: 425 },
        { prefijo: 'MAN', descripcion: 'MANZANA', unidad: 'KGM', valorUnitario: 2047.30, ivaPct: 0, pesoRelativo: 0.15, cantBase: 77 }
      ],
      '1077': [
        { prefijo: 'YOG', descripcion: 'YOGURTH ENTERO X200 ML', unidad: '94', valorUnitario: 1176.57, ivaPct: 19, pesoRelativo: 0.45, cantBase: 454 },
        { prefijo: 'PAN', descripcion: 'PAN BLANDITO', unidad: 'PA', valorUnitario: 630, ivaPct: 0, pesoRelativo: 0.22, cantBase: 454 },
        { prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 590, ivaPct: 0, pesoRelativo: 0.20, cantBase: 454 },
        { prefijo: 'MAN', descripcion: 'MANZANA', unidad: 'KGM', valorUnitario: 6845.27, ivaPct: 0, pesoRelativo: 0.13, cantBase: 50 }
      ],
      'sin_barrera': [
        { prefijo: 'QUE', descripcion: 'QUESO DOBLE CREMA TAJADO 16 GR', unidad: '94', valorUnitario: 750, ivaPct: 0, cantBase: 16 },
        { prefijo: 'QUE', descripcion: 'QUESO DOBLE CREMA TAJADO 35 GR', unidad: '94', valorUnitario: 1750, ivaPct: 0, cantBase: 12 },
        { prefijo: 'PER', descripcion: 'PERA CRIOLLA 55 GRS', unidad: '94', valorUnitario: 750, ivaPct: 0, cantBase: 3 },
        { prefijo: 'PER', descripcion: 'PERA CRIOLLA 70 GRS', unidad: '94', valorUnitario: 749.26, ivaPct: 0, cantBase: 4 },
        { prefijo: 'PER', descripcion: 'PERA CRIOLLA 100 GRS', unidad: '94', valorUnitario: 750, ivaPct: 0, cantBase: 6 },
        { prefijo: 'LEC', descripcion: 'LECHE 200 ml', unidad: '94', valorUnitario: 1600, ivaPct: 0, cantBase: 20 },
        { prefijo: 'MNI', descripcion: 'MANI SIN SAL 35 grs', unidad: '94', valorUnitario: 1260.50, ivaPct: 19, cantBase: 12 },
        { prefijo: 'GAL', descripcion: 'GALLETA DULCE SIN RELLENO 15 GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 3 },
        { prefijo: 'GAL', descripcion: 'GALLETA DULCE SIN RELLENO 20 GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 4 },
        { prefijo: 'GAL', descripcion: 'GALLETA DULCE SIN RELLENO 40GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 6 },
        { prefijo: 'MAN', descripcion: 'MANTECADA 15 GRS', unidad: '94', valorUnitario: 700, ivaPct: 0, cantBase: 3 },
        { prefijo: 'MAN', descripcion: 'MANTECADA 20 GRS', unidad: '94', valorUnitario: 700, ivaPct: 0, cantBase: 4 },
        { prefijo: 'MAN', descripcion: 'MANTECADA 40 GRS', unidad: '94', valorUnitario: 700, ivaPct: 0, cantBase: 6 },
        { prefijo: 'MAN', descripcion: 'MANDARINA 55 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 3 },
        { prefijo: 'MAN', descripcion: 'MANDARINA 70 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 4 },
        { prefijo: 'MAN', descripcion: 'MANDARINA 100 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 6 },
        { prefijo: 'YOG', descripcion: 'YOGURT 200 ml', unidad: '94', valorUnitario: 1344.54, ivaPct: 19, cantBase: 10 },
        { prefijo: 'KUM', descripcion: 'KUMIS 200 ml', unidad: '94', valorUnitario: 1402.52, ivaPct: 19, cantBase: 10 },
        { prefijo: 'BAN', descripcion: 'BANANO COMUN 55 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 3 },
        { prefijo: 'BAN', descripcion: 'BANANO COMUN 70 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 4 },
        { prefijo: 'BAN', descripcion: 'BANANO COMUN 100 GRS', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 6 },
        { prefijo: 'MOJ', descripcion: 'MOJICON 15 GR', unidad: '94', valorUnitario: 500, ivaPct: 0, cantBase: 3 },
        { prefijo: 'MOJ', descripcion: 'MOJICON 20 GR', unidad: '94', valorUnitario: 500, ivaPct: 0, cantBase: 4 },
        { prefijo: 'MOJ', descripcion: 'MOJICON 40 GR', unidad: '94', valorUnitario: 500, ivaPct: 0, cantBase: 6 },
        { prefijo: 'PAN', descripcion: 'PAN DE LECHE 15 GRS', unidad: '94', valorUnitario: 400, ivaPct: 0, cantBase: 3 },
        { prefijo: 'PAN', descripcion: 'PAN DE LECHE 20 GRS', unidad: '94', valorUnitario: 400, ivaPct: 0, cantBase: 4 },
        { prefijo: 'PAN', descripcion: 'PAN DE LECHE 40 GRS', unidad: '94', valorUnitario: 400, ivaPct: 0, cantBase: 6 },
        { prefijo: 'MNG', descripcion: 'MANGO 55 GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 3 },
        { prefijo: 'MNG', descripcion: 'MANGO 70 GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 4 },
        { prefijo: 'MNG', descripcion: 'MANGO 100 GRS', unidad: '94', valorUnitario: 450, ivaPct: 0, cantBase: 6 }
      ],
      'lumed': [
        { prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA X 200ML', unidad: '94', valorUnitario: 1300, ivaPct: 0, pesoRelativo: 0.49, cantBase: 2478 },
        { prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 650, ivaPct: 0, pesoRelativo: 0.21, cantBase: 2145 },
        { prefijo: 'PAN', descripcion: 'PAN UNIDAD 40 GR', unidad: '94', valorUnitario: 850, ivaPct: 0, pesoRelativo: 0.30, cantBase: 2271 }
      ],
      'rpp_sin_barrera': [
        { prefijo: 'ARR', descripcion: 'ARROZ', unidad: 'LBR', valorUnitario: 2950, ivaPct: 0, cantBase: 31 },
        { prefijo: 'PAS', descripcion: 'PASTA ALIMENTICIA', unidad: 'LBR', valorUnitario: 6152.71, ivaPct: 0, cantBase: 17 },
        { prefijo: 'HAR', descripcion: 'HARINA DE MAIZ', unidad: 'LBR', valorUnitario: 4100, ivaPct: 0, cantBase: 17 },
        { prefijo: 'HAR', descripcion: 'HARINA DE TRIGO', unidad: 'LBR', valorUnitario: 4477, ivaPct: 0, cantBase: 10 },
        { prefijo: 'AVE', descripcion: 'AVENA EN OJUELAS', unidad: 'LBR', valorUnitario: 7714, ivaPct: 0, cantBase: 5 },
        { prefijo: 'PER', descripcion: 'PERA', unidad: 'LBR', valorUnitario: 11000, ivaPct: 0, cantBase: 17 },
        { prefijo: 'PLA', descripcion: 'PLATANO', unidad: 'LBR', valorUnitario: 8800, ivaPct: 0, cantBase: 17 },
        { prefijo: 'AHU', descripcion: 'AHUYAMA', unidad: 'LBR', valorUnitario: 6600, ivaPct: 0, cantBase: 17 },
        { prefijo: 'LEC', descripcion: 'LECHE EN POLVO 900 GRS', unidad: '94', valorUnitario: 38500, ivaPct: 0, cantBase: 5 },
        { prefijo: 'LEC', descripcion: 'LECHE LIQUIDA', unidad: '94', valorUnitario: 5100, ivaPct: 0, cantBase: 38 },
        { prefijo: 'QUE', descripcion: 'QUESO DOBLE CREMA 250 GR', unidad: '94', valorUnitario: 9900, ivaPct: 0, cantBase: 9 },
        { prefijo: 'HUE', descripcion: 'HUEVO DE GALLINA AA', unidad: '94', valorUnitario: 600, ivaPct: 0, cantBase: 315 },
        { prefijo: 'FRI', descripcion: 'FRIJOLES', unidad: 'LBR', valorUnitario: 7900, ivaPct: 0, cantBase: 14 },
        { prefijo: 'LEN', descripcion: 'LENTEJA', unidad: 'LBR', valorUnitario: 5200, ivaPct: 0, cantBase: 22 },
        { prefijo: 'GAR', descripcion: 'GARBANZO', unidad: 'LBR', valorUnitario: 5600, ivaPct: 0, cantBase: 5 },
        { prefijo: 'ACE', descripcion: 'ACEITE DE SOJA 1 LITRO', unidad: '94', valorUnitario: 15072, ivaPct: 0, cantBase: 5 },
        { prefijo: 'ACE', descripcion: 'ACEITE DE SOJA DE 500 CC', unidad: '94', valorUnitario: 6500, ivaPct: 0, cantBase: 7 },
        { prefijo: 'PAN', descripcion: 'PANELA DE 500 GR', unidad: '94', valorUnitario: 6000, ivaPct: 0, cantBase: 5 },
        { prefijo: 'PAN', descripcion: 'PANELA 250 GR', unidad: '94', valorUnitario: 4700, ivaPct: 0, cantBase: 4 },
        { prefijo: 'TRA', descripcion: 'TRANSPORTE Y LOGISTICA', unidad: '94', valorUnitario: 15498.17, ivaPct: 0, cantBase: 12 },
        { prefijo: 'EMP', descripcion: 'EMPAQUES Y STIKERS', unidad: '94', valorUnitario: 12000, ivaPct: 0, cantBase: 12 }
      ],
      'rpp_funza_sin_barrera': [
        { prefijo: 'ARR', descripcion: 'ARROZ BLANCO', unidad: 'LBR', valorUnitario: 2300, ivaPct: 0, cantBase: 330, p1: 3, p2: 6 },
        { prefijo: 'HAR', descripcion: 'HARINA DE MAIZ AREPA', unidad: 'LBR', valorUnitario: 2238.1, ivaPct: 5, cantBase: 294, p1: 3, p2: 4 },
        { prefijo: 'PLA', descripcion: 'PLATANO VERDE', unidad: 'LBR', valorUnitario: 2100, ivaPct: 0, cantBase: 74, p1: 1, p2: 0 },
        { prefijo: 'PLA', descripcion: 'PLATANO VERDE', unidad: 'KGM', valorUnitario: 4200, ivaPct: 0, cantBase: 18, p1: 0, p2: 1 },
        { prefijo: 'BAN', descripcion: 'BANANO', unidad: 'LBR', valorUnitario: 1800, ivaPct: 0, cantBase: 74, p1: 1, p2: 0 },
        { prefijo: 'BAN', descripcion: 'BANANO', unidad: 'KGM', valorUnitario: 3600, ivaPct: 0, cantBase: 18, p1: 0, p2: 1 },
        { prefijo: 'CEB', descripcion: 'CEBOLLA CABEZONA', unidad: 'LBR', valorUnitario: 2750, ivaPct: 0, cantBase: 74, p1: 1, p2: 0 },
        { prefijo: 'CEB', descripcion: 'CEBOLLA CABEZONA', unidad: 'KGM', valorUnitario: 5500, ivaPct: 0, cantBase: 18, p1: 0, p2: 1 },
        { prefijo: 'LEC', descripcion: 'LECHE DE VACA ENTERA EN POLVO X 900', unidad: '94', valorUnitario: 24500, ivaPct: 0, cantBase: 110, p1: 1, p2: 2 },
        { prefijo: 'QUE', descripcion: 'QUESO COSTENO PESLAC', unidad: 'KGM', valorUnitario: 29500, ivaPct: 0, cantBase: 92, p1: 1, p2: 1 },
        { prefijo: 'HUE', descripcion: 'HUEVO DE GALLINA AA', unidad: '94', valorUnitario: 550, ivaPct: 0, cantBase: 3300, p1: 30, p2: 60 },
        { prefijo: 'LEN', descripcion: 'LENTEJA', unidad: 'LBR', valorUnitario: 3300, ivaPct: 0, cantBase: 110, p1: 1, p2: 2 },
        { prefijo: 'ACE', descripcion: 'ACEITE X 1000', unidad: 'LTR', valorUnitario: 7647.06, ivaPct: 19, cantBase: 92, p1: 1, p2: 1 },
        { prefijo: 'PAN', descripcion: 'PANELA', unidad: 'LBR', valorUnitario: 3100, ivaPct: 0, cantBase: 110, p1: 1, p2: 2 },
        { prefijo: 'EMP', descripcion: 'EMPAQUE PRIMARIO', unidad: '94', valorUnitario: 600000, ivaPct: 0, cantBase: 1, rolFunza: 'emp1' },
        { prefijo: 'EMP', descripcion: 'EMPAQUE SECUNDARIO', unidad: '94', valorUnitario: 380000, ivaPct: 0, cantBase: 1, rolFunza: 'emp2' },
        { prefijo: 'TRA', descripcion: 'TRANSPORTE Y LOGISTICA', unidad: '94', valorUnitario: 2002250.4, ivaPct: 0, cantBase: 1, rolFunza: 'trans' }
      ],
      'rpp': [
        { prefijo: 'ARR', descripcion: 'ARROZ', unidad: 'LBR', valorUnitario: 2300, ivaPct: 0, pesoRelativo: 0.10, cantBase: 113, ratioPack: 1 },
        { prefijo: 'LEC', descripcion: 'LECHE LIQUIDA', unidad: 'LTR', valorUnitario: 5200, ivaPct: 0, pesoRelativo: 0.22, cantBase: 113, ratioPack: 1 },
        { prefijo: 'ARE', descripcion: 'AREPA AREPA', unidad: 'LBR', valorUnitario: 2300, ivaPct: 0, pesoRelativo: 0.10, cantBase: 113, ratioPack: 1 },
        { prefijo: 'SPA', descripcion: 'SPAGUETTI', unidad: 'PA', valorUnitario: 2050, ivaPct: 0, pesoRelativo: 0.08, cantBase: 113, ratioPack: 1 },
        { prefijo: 'ARV', descripcion: 'ARVERJA VERDE SECA', unidad: 'LBR', valorUnitario: 2300, ivaPct: 0, pesoRelativo: 0.10, cantBase: 113, ratioPack: 1 },
        { prefijo: 'HUE', descripcion: 'HUEVO', unidad: '94', valorUnitario: 650, ivaPct: 0, pesoRelativo: 0.40, cantBase: 1695, ratioPack: 15 }
      ],
      'general': [
        { prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA X 200ML', unidad: '94', valorUnitario: 1177.67, ivaPct: 19, pesoRelativo: 0.35, cantBase: 350 },
        { prefijo: 'YOG', descripcion: 'YOGURTH ENTERO X200 ML', unidad: '94', valorUnitario: 1176.57, ivaPct: 19, pesoRelativo: 0.25, cantBase: 350 },
        { prefijo: 'PAN', descripcion: 'PAN BLANDITO', unidad: 'PA', valorUnitario: 630, ivaPct: 0, pesoRelativo: 0.15, cantBase: 350 },
        { prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 590, ivaPct: 0, pesoRelativo: 0.15, cantBase: 350 },
        { prefijo: 'MAN', descripcion: 'MANZANA', unidad: 'KGM', valorUnitario: 2047.30, ivaPct: 0, pesoRelativo: 0.10, cantBase: 60 }
      ],
      'cosecha_faca_anny': [
        // GRANOS (21 ítems; Avena = 0 excluida)
        { prefijo: 'ACE', descripcion: 'ACEITE', unidad: 'LTR', valorUnitario: 10504.2, ivaPct: 19, cantBase: 18 },
        { prefijo: 'ARR', descripcion: 'ARROZ', unidad: 'LBR', valorUnitario: 2900, ivaPct: 0, cantBase: 97 },
        { prefijo: 'AZU', descripcion: 'AZUCAR', unidad: 'LBR', valorUnitario: 2809.52, ivaPct: 5, cantBase: 27 },
        { prefijo: 'PAN', descripcion: 'PANELA', unidad: '94', valorUnitario: 4800, ivaPct: 0, cantBase: 8 },
        { prefijo: 'BOC', descripcion: 'BOCADILLO', unidad: '94', valorUnitario: 3400, ivaPct: 0, cantBase: 4 },
        { prefijo: 'CAN', descripcion: 'CANELA', unidad: 'PA', valorUnitario: 2689.08, ivaPct: 19, cantBase: 16 },
        { prefijo: 'CHO', descripcion: 'CHOCOLATE', unidad: '94', valorUnitario: 9190.48, ivaPct: 5, cantBase: 6 },
        { prefijo: 'FRI', descripcion: 'FRIJOL', unidad: 'LBR', valorUnitario: 11500, ivaPct: 0, cantBase: 12 },
        { prefijo: 'GAL', descripcion: 'GALLETA SALTIN', unidad: 'PA', valorUnitario: 5798.32, ivaPct: 19, cantBase: 27 },
        { prefijo: 'GAL', descripcion: 'GALLETA DE LECHE', unidad: 'PA', valorUnitario: 5294.12, ivaPct: 19, cantBase: 12 },
        { prefijo: 'GAL', descripcion: 'GALLETA DULCE', unidad: 'PA', valorUnitario: 7058.82, ivaPct: 19, cantBase: 9 },
        { prefijo: 'HAR', descripcion: 'HARINA DE MAIZ', unidad: 'LBR', valorUnitario: 4666.67, ivaPct: 5, cantBase: 12 },
        { prefijo: 'HAR', descripcion: 'HARINA DE TRIGO', unidad: 'LBR', valorUnitario: 4476.19, ivaPct: 5, cantBase: 7 },
        { prefijo: 'LEN', descripcion: 'LENTEJA', unidad: 'LBR', valorUnitario: 5200, ivaPct: 0, cantBase: 12 },
        { prefijo: 'MAR', descripcion: 'MARGARINA', unidad: 'KGM', valorUnitario: 2100.84, ivaPct: 19, cantBase: 5 },
        { prefijo: 'MAY', descripcion: 'MAYONESA', unidad: '94', valorUnitario: 1848.74, ivaPct: 19, cantBase: 1 },
        { prefijo: 'SPA', descripcion: 'SPAGUETTI', unidad: 'PA', valorUnitario: 3190.47, ivaPct: 5, cantBase: 24 },
        { prefijo: 'PAS', descripcion: 'PASTA ALIMENTICIA', unidad: 'PA', valorUnitario: 2269.52, ivaPct: 5, cantBase: 12 },
        { prefijo: 'FID', descripcion: 'FIDEOS CABELLO DE ANGEL', unidad: 'PA', valorUnitario: 2333.33, ivaPct: 5, cantBase: 8 },
        { prefijo: 'COL', descripcion: 'COLOR', unidad: 'PA', valorUnitario: 1900, ivaPct: 0, cantBase: 4 },
        { prefijo: 'SAL', descripcion: 'SAL', unidad: 'LBR', valorUnitario: 1528, ivaPct: 0, cantBase: 6 },
        // LACTEOS (5 ítems)
        { prefijo: 'LEC', descripcion: 'LECHE UHT LARGA VIDA', unidad: 'LTR', valorUnitario: 8100, ivaPct: 0, cantBase: 461 },
        { prefijo: 'QUE', descripcion: 'QUESO DOBLE CREMA TAJADO', unidad: 'KGM', valorUnitario: 18900, ivaPct: 0, cantBase: 26 },
        { prefijo: 'KUM', descripcion: 'KUMIS', unidad: 'LTR', valorUnitario: 765.7, ivaPct: 19, cantBase: 17 },
        { prefijo: 'YOG', descripcion: 'YOGURTH', unidad: 'LTR', valorUnitario: 16383.2, ivaPct: 19, cantBase: 16 },
        { prefijo: 'CRE', descripcion: 'CREMA DE LECHE', unidad: 'PA', valorUnitario: 3067.23, ivaPct: 19, cantBase: 1 },
        // CARNES (5 ítems)
        { prefijo: 'HUE', descripcion: 'HUEVOS', unidad: '94', valorUnitario: 750, ivaPct: 0, cantBase: 1132 },
        { prefijo: 'CAR', descripcion: 'CARNE DE POLLO', unidad: 'KGM', valorUnitario: 24800, ivaPct: 0, cantBase: 45 },
        { prefijo: 'CAR', descripcion: 'CARNE DE RES MAGRA', unidad: 'KGM', valorUnitario: 31900, ivaPct: 0, cantBase: 27 },
        { prefijo: 'HIG', descripcion: 'HIGADO DE RES', unidad: 'KGM', valorUnitario: 25100, ivaPct: 0, cantBase: 10 },
        { prefijo: 'CAR', descripcion: 'CARNE MOLIDA', unidad: 'KGM', valorUnitario: 25500, ivaPct: 0, cantBase: 16 },
        // PANES (11 ítems)
        { prefijo: 'MOJ', descripcion: 'MOJICON', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 422 },
        { prefijo: 'PAN', descripcion: 'PAN TAJADO', unidad: 'PA', valorUnitario: 4600, ivaPct: 0, cantBase: 24 },
        { prefijo: 'MAN', descripcion: 'MANTECADA', unidad: '94', valorUnitario: 650, ivaPct: 0, cantBase: 213 },
        { prefijo: 'TOS', descripcion: 'TOSTADA', unidad: 'PA', valorUnitario: 3900, ivaPct: 0, cantBase: 14 },
        { prefijo: 'PAN', descripcion: 'PAN BLANCO', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 211 },
        { prefijo: 'PAN', descripcion: 'PAN DULCE', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 104 },
        { prefijo: 'PAN', descripcion: 'PAN QUESO', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 104 },
        { prefijo: 'MOG', descripcion: 'MOGOLLA', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 106 },
        { prefijo: 'TOR', descripcion: 'TORTA', unidad: '94', valorUnitario: 650, ivaPct: 0, cantBase: 104 },
        { prefijo: 'PAN', descripcion: 'PAN INTEGRAL', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 104 },
        { prefijo: 'PAN', descripcion: 'PAN BLANDITO', unidad: '94', valorUnitario: 390, ivaPct: 0, cantBase: 213 }
      ]
    };

export const CATALOGO_HISTORICO_FAMIS_DEFAULT: Record<string, { pref?: string; vu: number; und: string; iva: number }> = {
      'QUESO DOBLE CREMA TAJADO 16 GR': { vu: 750, iva: 0, und: '94', pref: 'QUE' },
      'QUESO DOBLE CREMA TAJADO 35 GR': { vu: 1750, iva: 0, und: '94', pref: 'QUE' },
      'PERA CRIOLLA 55 GRS': { vu: 750, iva: 0, und: '94', pref: 'PER' },
      'PERA CRIOLLA 70 GRS': { vu: 750, iva: 0, und: '94', pref: 'PER' },
      'PERA CRIOLLA 100 GRS': { vu: 750, iva: 0, und: '94', pref: 'PER' },
      'PERA CRIOLLA': { vu: 750, iva: 0, und: '94', pref: 'PER' },
      'LECHE 200 ML': { vu: 1600, iva: 0, und: '94', pref: 'LEC' },
      'LECHE 200ML': { vu: 1600, iva: 0, und: '94', pref: 'LEC' },
      'LECHE': { vu: 1600, iva: 0, und: '94', pref: 'LEC' },
      'MANI SIN SAL 35 GRS': { vu: 1260.50, iva: 19, und: '94', pref: 'MNI' },
      'MANI SIN SAL': { vu: 1260.50, iva: 19, und: '94', pref: 'MNI' },
      'GALLETA DULCE SIN RELLENO 15 GRS': { vu: 450, iva: 0, und: '94', pref: 'GAL' },
      'GALLETA DULCE SIN RELLENO 20 GRS': { vu: 450, iva: 0, und: '94', pref: 'GAL' },
      'GALLETA DULCE SIN RELLENO 40GRS': { vu: 450, iva: 0, und: '94', pref: 'GAL' },
      'GALLETA DULCE SIN RELLENO 40 GRS': { vu: 450, iva: 0, und: '94', pref: 'GAL' },
      'GALLETA DULCE SIN RELLENO': { vu: 450, iva: 0, und: '94', pref: 'GAL' },
      'MANTECADA 15 GRS': { vu: 700, iva: 0, und: '94', pref: 'MAN' },
      'MANTECADA 20 GRS': { vu: 700, iva: 0, und: '94', pref: 'MAN' },
      'MANTECADA 40 GRS': { vu: 700, iva: 0, und: '94', pref: 'MAN' },
      'MANTECADA': { vu: 700, iva: 0, und: '94', pref: 'MAN' },
      'MANDARINA 55 GRS': { vu: 600, iva: 0, und: '94', pref: 'MAN' },
      'MANDARINA 70 GRS': { vu: 600, iva: 0, und: '94', pref: 'MAN' },
      'MANDARINA 100 GRS': { vu: 600, iva: 0, und: '94', pref: 'MAN' },
      'MANDARINA': { vu: 600, iva: 0, und: '94', pref: 'MAN' },
      'YOGURT 200 ML': { vu: 1344.54, iva: 19, und: '94', pref: 'YOG' },
      'YOGURT 200ML': { vu: 1344.54, iva: 19, und: '94', pref: 'YOG' },
      'YOGURT 150 ML': { vu: 1344.54, iva: 19, und: '94', pref: 'YOG' },
      'YOGURT': { vu: 1344.54, iva: 19, und: '94', pref: 'YOG' },
      'YOGURTH': { vu: 1344.54, iva: 19, und: '94', pref: 'YOG' },
      'KUMIS 200 ML': { vu: 1402.52, iva: 19, und: '94', pref: 'KUM' },
      'KUMIS 200ML': { vu: 1402.52, iva: 19, und: '94', pref: 'KUM' },
      'KUMIS': { vu: 1402.52, iva: 19, und: '94', pref: 'KUM' },
      'BANANO COMUN 55 GRS': { vu: 600, iva: 0, und: '94', pref: 'BAN' },
      'BANANO COMUN 70 GRS': { vu: 600, iva: 0, und: '94', pref: 'BAN' },
      'BANANO COMUN 100 GRS': { vu: 600, iva: 0, und: '94', pref: 'BAN' },
      'BANANO COMUN': { vu: 600, iva: 0, und: '94', pref: 'BAN' },
      'MOJICON 15 GR': { vu: 500, iva: 0, und: '94', pref: 'MOJ' },
      'MOJICON 20 GR': { vu: 500, iva: 0, und: '94', pref: 'MOJ' },
      'MOJICON 40 GR': { vu: 500, iva: 0, und: '94', pref: 'MOJ' },
      'MOJICON': { vu: 500, iva: 0, und: '94', pref: 'MOJ' },
      'PAN DE LECHE 15 GRS': { vu: 400, iva: 0, und: '94', pref: 'PAN' },
      'PAN DE LECHE 20 GRS': { vu: 400, iva: 0, und: '94', pref: 'PAN' },
      'PAN DE LECHE 40 GRS': { vu: 400, iva: 0, und: '94', pref: 'PAN' },
      'PAN DE LECHE': { vu: 400, iva: 0, und: '94', pref: 'PAN' },
      'MANGO 55 GRS': { vu: 450, iva: 0, und: '94', pref: 'MNG' },
      'MANGO 70 GRS': { vu: 450, iva: 0, und: '94', pref: 'MNG' },
      'MANGO 100 GRS': { vu: 450, iva: 0, und: '94', pref: 'MNG' },
      'MANGO': { vu: 450, iva: 0, und: '94', pref: 'MNG' },
      'NARANJA': { vu: 650, iva: 0, und: '94', pref: 'NAR' }
    };

export const ETIQUETAS_CATEGORIA_REFRI: Record<string, string> = {
      '1075': 'Refris 1075',
      '1077': 'Refris 1077',
      'sin_barrera': 'Refris Sin Barrera',
      'lumed': 'Refris LUMED',
      'rpp_sin_barrera': 'RPP Sin Barrera',
      'rpp_funza_sin_barrera': 'RPP Funza Sin Barrera',
      'rpp': 'RPP Faca/Ositos',
      'general': 'Refris General',
      'cosecha_faca_anny': 'Cosecha Faca Anny (Sin Fruver)'
    };

export const UNIDADES_DIAN_CATALOGO: string[] = ['94', 'LBR', 'LTR', 'KGM', 'PA', 'VI'];

export function construirDirectorioLgcDefault(): ProductoDirectorioLgc[] {
  const lista: ProductoDirectorioLgc[] = [];
  PLANTILLA_39_DEFAULT.forEach((it, idx) => {
    lista.push({
      id: `base39_${idx}`,
      prefijo: it.prefijo,
      descripcion: it.descripcion,
      unidad: it.unidad,
      valorUnitario: Number(it.valorUnitario) || 0,
      ivaPct: Number(it.ivaPct) || 0,
      cantBase: Number(it.cantBase) || 1,
      categoria: 'Canasta 39 Ítems',
      origenTipo: 'base39',
      origenClave: null,
      origenIndice: idx
    });
  });
  Object.entries(PLANTILLAS_REFRIGERIOS_DEFAULT).forEach(([clave, arr]) => {
    const cat = ETIQUETAS_CATEGORIA_REFRI[clave] || clave;
    arr.forEach((it, idx) => {
      lista.push({
        id: `refri_${clave}_${idx}`,
        prefijo: it.prefijo,
        descripcion: it.descripcion,
        unidad: it.unidad,
        valorUnitario: Number(it.valorUnitario) || 0,
        ivaPct: Number(it.ivaPct) || 0,
        cantBase: Number(it.cantBase) || 1,
        categoria: cat,
        origenTipo: 'refri',
        origenClave: clave,
        origenIndice: idx
      });
    });
  });
  Object.entries(CATALOGO_HISTORICO_FAMIS_DEFAULT).forEach(([clave, it], idx) => {
    lista.push({
      id: `famis_${idx}`,
      prefijo: it.pref || 'PRD',
      descripcion: clave,
      unidad: it.und || '94',
      valorUnitario: Number(it.vu) || 0,
      ivaPct: Number(it.iva) || 0,
      cantBase: 1,
      categoria: 'Histórico FAMIS / Refrigerios',
      origenTipo: 'famis',
      origenClave: clave,
      origenIndice: idx
    });
  });
  return lista;
}

export function combinarDirectorioLgcConDefault(guardado: ProductoDirectorioLgc[] | null | undefined): ProductoDirectorioLgc[] {
  const defaults = construirDirectorioLgcDefault();
  if (!Array.isArray(guardado) || !guardado.length) return defaults;
  const mapaGuardado = new Map(guardado.map(item => [String(item.id), item]));
  const resultado = defaults.map(def => {
    const g = mapaGuardado.get(String(def.id));
    if (!g) return def;
    return { ...def, ...g, origenTipo: def.origenTipo, origenClave: def.origenClave, origenIndice: def.origenIndice };
  });
  const defaultIds = new Set(defaults.map(d => String(d.id)));
  guardado.forEach(item => {
    if (!defaultIds.has(String(item.id))) resultado.push(item);
  });
  return resultado;
}
