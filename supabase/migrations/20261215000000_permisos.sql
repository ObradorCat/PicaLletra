-- Permisos: als projectes nous de Supabase les taules de «public» ja no donen permisos
-- automàticament. El servidor (service_role) ho ha de poder llegir i escriure tot;
-- l'usuari que ha entrat (authenticated) només llegeix, i RLS el limita a les seves files.
grant usage on schema public to service_role, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.profiles, public.usage_months to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
