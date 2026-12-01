import React, { useMemo, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface Props {
  value: string;
  onChange: (val: string) => void;
  onSelect: (nit: string, nombre: string) => void;
  placeholder?: string;
}

const normalizarBusqueda = (txt: string) =>
  txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const ClienteAutocomplete: React.FC<Props> = ({ value, onChange, onSelect, placeholder }) => {
  const { clientesDirectorio, setClientesModalOpen } = useApp();
  const [open, setOpen] = useState(false);
  const q = normalizarBusqueda(value.trim());

  const ordenados = useMemo(
    () => Object.entries(clientesDirectorio).sort((a, b) => a[1].localeCompare(b[1], 'es')),
    [clientesDirectorio]
  );

  const matches = q.length > 0
    ? ordenados
        .filter(([nit, nom]) => nit.includes(q) || normalizarBusqueda(nom).includes(q))
        .slice(0, 20)
    : ordenados.slice(0, 15);

  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={e => { onChange(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        autoComplete="off"
        placeholder={placeholder || 'Escribe nombre o NIT (ej: Chaparral, Sin Barrera, Ositos...)'}
        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
      />
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
          {matches.length > 0 ? (
            <div className="max-h-60 overflow-y-auto">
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
          ) : (
            <div className="px-3 py-2.5 text-xs text-slate-500 flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>No se encontró &quot;{value.trim()}&quot; en el directorio.</span>
            </div>
          )}
          <button
            type="button"
            onMouseDown={() => {
              setOpen(false);
              setClientesModalOpen(true);
            }}
            className="w-full px-3 py-2 bg-slate-50 hover:bg-emerald-50 border-t border-slate-200 text-[11px] font-bold text-emerald-700 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Gestionar / agregar cliente al directorio
          </button>
        </div>
      )}
    </div>
  );
};
