import React, { useState } from 'react';
import { DIRECTORIO_EMPRESAS } from '../data/lgcData';

interface Props {
  value: string;
  onChange: (val: string) => void;
  onSelect: (nit: string, nombre: string) => void;
  placeholder?: string;
}

export const ClienteAutocomplete: React.FC<Props> = ({ value, onChange, onSelect, placeholder }) => {
  const [open, setOpen] = useState(false);
  const q = value.trim().toLowerCase();
  const matches = q.length > 0
    ? Object.entries(DIRECTORIO_EMPRESAS).filter(([nit, nom]) => nit.includes(q) || nom.toLowerCase().includes(q)).slice(0, 12)
    : [];

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={e => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => { if (q) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        placeholder={placeholder || 'Escribe nombre o NIT (ej: Chaparral, Sin Barrera, Ositos...)'}
        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
      />
      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 max-h-56 overflow-y-auto">
          {matches.map(([nit, nombre]) => (
            <button
              key={nit}
              type="button"
              onMouseDown={() => {
                onSelect(nit, nombre);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 border-b border-slate-100 last:border-0 flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="font-semibold text-slate-800 truncate">{nombre}</span>
              <span className="text-[11px] font-mono font-bold text-emerald-700 shrink-0">NIT {nit}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
