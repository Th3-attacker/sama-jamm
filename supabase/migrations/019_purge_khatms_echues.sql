-- Khatm : clôture puis suppression automatique des khatms dont l'échéance est passée (demande du 3 décembre 2026).
-- NON APPLIQUÉE : écrite dans le dépôt, à essayer dans une transaction annulée puis à appliquer seulement avec l'accord
-- explicite du propriétaire. À exécuter une seule fois, après 018_robustesse_khatm.sql.
-- Retour arrière (les khatms déjà supprimés ne reviennent pas) :
--   select cron.unschedule('purge-khatms-echues');
--   drop function public.purger_khatms_echues();
--
-- Règle (décidée avec le propriétaire) :
--   - le lendemain de l'échéance, un khatm encore `ouvert` passe à `termine` : plus de juz à prendre ni de membre
--     à accepter, mais les membres le voient encore ;
--   - 7 jours après l'échéance, il est supprimé. La base efface ses lignes de khatm_parts, khatm_membres,
--     khatm_exclus et khatm_signalements (suppression en cascade). La suppression est définitive.
-- Aucune colonne ajoutée : les deux étapes se calculent sur `echeance`. Un khatm dont les 30 juz sont lus passe déjà à
-- `termine` (018) ; il reste jusqu'à son échéance, puis suit la même règle.

-- 1. Fonction de purge ------------------------------------------------------------------------------------------------

create or replace function public.purger_khatms_echues()
returns table (clotures integer, supprimes integer)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n_clotures integer;
  n_supprimes integer;
begin
  update public.khatms
     set etat = 'termine'
   where etat = 'ouvert'
     and echeance < current_date;
  get diagnostics n_clotures = row_count;

  delete from public.khatms
   where echeance < current_date - 7;
  get diagnostics n_supprimes = row_count;

  return query select n_clotures, n_supprimes;
end;
$$;

-- Usage interne seulement : appelée par la tâche planifiée, jamais depuis l'app.
revoke all on function public.purger_khatms_echues() from public, anon, authenticated;

-- 2. Tâche planifiée : tous les jours à 03:00 UTC ------------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

-- `cron.schedule` avec un nom existant remplace la tâche : la migration peut être rejouée sans doublon.
select cron.schedule(
  'purge-khatms-echues',
  '0 3 * * *',
  $cron$select public.purger_khatms_echues();$cron$
);
