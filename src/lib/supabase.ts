import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { EMAIL_AUTORIZADO } from './auth';

export const DEFAULT_SUPABASE_URL = 'https://pexodzazlorjixiftcov.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBleG9kemF6bG9yaml4aWZ0Y292Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzNjc1OTgsImV4cCI6MjEwODk0MzU5OH0.3EinNTV0e-AvIpLhekYYva4W1fWBUk-zjYAfq2SZbP0';

export const CONFIG_DIR_LGC_ID = 'CONFIG_DIRECTORIO_PRODUCTOS';
export const CONFIG_DIR_ACAP_ID = 'CONFIG_DIRECTORIO_PRODUCTOS_ACAP';

export function limpiarUrlSupabase(raw: string): string {
  if (!raw) return '';
  return raw.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

export function crearClienteSupabase(url?: string, key?: string): SupabaseClient | null {
  const finalUrl = limpiarUrlSupabase(url || localStorage.getItem('lgc_supabase_url') || DEFAULT_SUPABASE_URL);
  const finalKey = (key || localStorage.getItem('lgc_supabase_key') || DEFAULT_SUPABASE_KEY).trim();
  if (!finalUrl || !finalKey) return null;
  try {
    return createClient(finalUrl, finalKey, {
      auth: {
        storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  } catch {
    return null;
  }
}

export async function upsertRegistroSupabase(
  client: SupabaseClient | null,
  payload: { id: string; userEmail?: string; fecha?: string; nit?: string; cliente?: string; total?: number; datos: unknown }
) {
  if (!client) return;
  try {
    await client.from('historial_facturas').upsert({
      id: String(payload.id),
      user_email: payload.userEmail || EMAIL_AUTORIZADO,
      fecha: payload.fecha || new Date().toISOString().slice(0, 10),
      nit: payload.nit || '',
      cliente: payload.cliente || '',
      total: Number(payload.total) || 0,
      datos: payload.datos,
    });
  } catch (e) {
    console.warn('Error sincronizando hacia Supabase:', e);
  }
}

export async function eliminarRegistroSupabase(client: SupabaseClient | null, id: string) {
  if (!client) return;
  try {
    await client.from('historial_facturas').delete().eq('id', String(id));
  } catch (e) {
    console.warn('Error borrando en Supabase:', e);
  }
}
