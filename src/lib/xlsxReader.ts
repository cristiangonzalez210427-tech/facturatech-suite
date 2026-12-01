export async function leerXlsxNativo(arrayBuffer: ArrayBuffer): Promise<unknown[][][]> {
  const view = new DataView(arrayBuffer);
  const uint8 = new Uint8Array(arrayBuffer);
  let eocdOffset = -1;
  for (let i = uint8.length - 22; i >= Math.max(0, uint8.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
  }
  if (eocdOffset === -1) throw new Error('El archivo no es un .xlsx válido.');
  const cdCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  let pos = cdOffset;
  const entries: Record<string, string> = {};
  const decoder = new TextDecoder('utf-8');

  for (let i = 0; i < cdCount; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(uint8.subarray(pos + 46, pos + 46 + nameLen));
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compData = uint8.subarray(dataStart, dataStart + compSize);
    if (method === 0) entries[name] = decoder.decode(compData);
    else if (method === 8) {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(compData);
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      entries[name] = decoder.decode(new Uint8Array(buf));
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }

  const parser = new DOMParser();
  const sharedStrings: string[] = [];
  if (entries['xl/sharedStrings.xml']) {
    const xmlDoc = parser.parseFromString(entries['xl/sharedStrings.xml'], 'application/xml');
    const siNodes = xmlDoc.getElementsByTagName('si');
    for (let i = 0; i < siNodes.length; i++) {
      const tNodes = siNodes[i].getElementsByTagName('t');
      let txt = '';
      for (let j = 0; j < tNodes.length; j++) txt += tNodes[j].textContent || '';
      sharedStrings.push(txt);
    }
  }

  const colRefToIndex = (ref: string) => {
    const m = String(ref).match(/^[A-Z]+/);
    if (!m) return 0;
    let col = 0;
    for (let i = 0; i < m[0].length; i++) col = col * 26 + (m[0].charCodeAt(i) - 64);
    return col - 1;
  };

  const hojasRows: unknown[][][] = [];
  const sheetKeys = Object.keys(entries).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)).sort();
  for (const key of sheetKeys) {
    const xmlDoc = parser.parseFromString(entries[key], 'application/xml');
    const rowNodes = xmlDoc.getElementsByTagName('row');
    const rows: unknown[][] = [];
    for (let i = 0; i < rowNodes.length; i++) {
      const cNodes = rowNodes[i].getElementsByTagName('c');
      const rowArr: unknown[] = [];
      for (let j = 0; j < cNodes.length; j++) {
        const c = cNodes[j];
        const colIdx = colRefToIndex(c.getAttribute('r') || '');
        const t = c.getAttribute('t');
        const vNode = c.getElementsByTagName('v')[0];
        const isNode = c.getElementsByTagName('is')[0];
        let val: unknown = null;
        if (t === 's' && vNode) val = sharedStrings[parseInt(vNode.textContent || '0', 10)] ?? '';
        else if (t === 'inlineStr' && isNode) val = isNode.textContent;
        else if (vNode) {
          const raw = vNode.textContent || '';
          const num = Number(raw);
          val = (!isNaN(num) && t !== 'str') ? num : raw;
        }
        rowArr[colIdx] = val;
      }
      rows.push(rowArr);
    }
    hojasRows.push(rows);
  }
  return hojasRows;
}

export function parsearTextoTabla(texto: string): string[][] {
  return texto.split(/\r?\n/).map(linea => {
    if (linea.includes('\t')) return linea.split('\t');
    const res: string[] = [];
    let cur = '';
    let enComillas = false;
    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (ch === '"') enComillas = !enComillas;
      else if (ch === ',' && !enComillas) { res.push(cur); cur = ''; }
      else cur += ch;
    }
    res.push(cur);
    return res;
  });
}
