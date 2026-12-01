-- ============================================================================
-- SEGURIDAD REAL EN BASE DE DATOS (SUPABASE AUTH + ROW LEVEL SECURITY)
-- Ejecutar este script en Supabase -> SQL Editor -> New query -> Run
-- ============================================================================

-- 1. Activar Row Level Security (RLS) en la tabla historial_facturas
--    A partir de este momento, el acceso anónimo sin iniciar sesión queda bloqueado.
ALTER TABLE public.historial_facturas ENABLE ROW LEVEL SECURITY;

-- 2. Eliminar políticas anteriores permisivas si existen
DROP POLICY IF EXISTS "Acceso total anon" ON public.historial_facturas;
DROP POLICY IF EXISTS "Enable all access for all users" ON public.historial_facturas;
DROP POLICY IF EXISTS "lgc_lectura_autenticada" ON public.historial_facturas;
DROP POLICY IF EXISTS "lgc_escritura_autenticada" ON public.historial_facturas;
DROP POLICY IF EXISTS "lgc_actualizacion_autenticada" ON public.historial_facturas;
DROP POLICY IF EXISTS "lgc_eliminacion_autenticada" ON public.historial_facturas;

-- 3. Política de LECTURA (SELECT):
--    Solo usuarios autenticados en Supabase Auth (JWT válido):
--    - Ven sus propias facturas/catálogos/plantillas/clientes
--    - El SUPERADMIN (cristian.gonzalez210427@gmail.com) ve todo
--    - Todos los autenticados pueden leer CONFIG_USUARIOS_SISTEMA (roles/permisos)
CREATE POLICY "lgc_lectura_autenticada"
ON public.historial_facturas
FOR SELECT
TO authenticated
USING (
  lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'cristian.gonzalez210427@gmail.com'
  OR id = 'CONFIG_USUARIOS_SISTEMA'
);

-- 4. Política de INSERCIÓN (INSERT):
--    Cada usuario autenticado solo puede insertar filas a su nombre (o SUPERADMIN todo)
CREATE POLICY "lgc_escritura_autenticada"
ON public.historial_facturas
FOR INSERT
TO authenticated
WITH CHECK (
  lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'cristian.gonzalez210427@gmail.com'
);

-- 5. Política de ACTUALIZACIÓN (UPDATE):
CREATE POLICY "lgc_actualizacion_autenticada"
ON public.historial_facturas
FOR UPDATE
TO authenticated
USING (
  lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'cristian.gonzalez210427@gmail.com'
)
WITH CHECK (
  lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'cristian.gonzalez210427@gmail.com'
);

-- 6. Política de ELIMINACIÓN (DELETE):
CREATE POLICY "lgc_eliminacion_autenticada"
ON public.historial_facturas
FOR DELETE
TO authenticated
USING (
  lower(coalesce(user_email, '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'cristian.gonzalez210427@gmail.com'
);
