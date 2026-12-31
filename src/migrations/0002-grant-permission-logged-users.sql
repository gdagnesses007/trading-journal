-- Usuarios logueados: acceso completo a la tabla (el RLS limita a sus propias filas)
grant select, insert, update, delete on public.trades to authenticated;