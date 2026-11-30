// Rapports du budget : dépensé des derniers cycles et des enveloppes principales. Lecture seule, rien ne quitte le téléphone.
import type { Jour } from './cycle.ts';
import type { Carnet } from './depot.ts';
import type { Contexte } from './depotCommun.ts';
import { NB_CYCLES_RAPPORT, NB_ENVELOPPES_RAPPORT } from './rapports.ts';

export type CycleRapport = { id: string; debut: Jour; fin: Jour; depense: number };
export type EnveloppeRapport = { id: string; nom: string; icone: string; courant: number; precedent: number };
export type Rapports = {
  /** Du plus ancien au plus récent ; le dernier est le cycle en cours. */
  cycles: CycleRapport[];
  /** Les enveloppes qui ont le plus dépensé ce cycle, comparées au cycle précédent. */
  enveloppes: EnveloppeRapport[];
};

export function methodesRapports({ sql, cycleCourant }: Contexte) {
  return {
    async rapports(carnet: Carnet): Promise<Rapports> {
      const courant = await cycleCourant(carnet);
      const lignes = await sql.tous<CycleRapport>(
        `SELECT c.id, c.debut, c.fin,
                COALESCE((SELECT SUM(o.montant) FROM operations o WHERE o.cycle_id = c.id AND o.type = 'depense'), 0) AS depense
         FROM cycles c WHERE c.carnet_id = ? AND c.debut <= ? ORDER BY c.debut DESC LIMIT ?`,
        carnet.id,
        courant.debut,
        NB_CYCLES_RAPPORT,
      );
      const cycles = lignes.reverse();
      const precedent = cycles.length >= 2 ? cycles[cycles.length - 2] : undefined;
      const enveloppes = await sql.tous<EnveloppeRapport>(
        `SELECT e.id, e.nom, e.icone,
                COALESCE(SUM(CASE WHEN o.cycle_id = ? THEN o.montant END), 0) AS courant,
                COALESCE(SUM(CASE WHEN o.cycle_id = ? THEN o.montant END), 0) AS precedent
         FROM enveloppes e
         JOIN operations o ON o.enveloppe_id = e.id AND o.type = 'depense' AND o.cycle_id IN (?, ?)
         WHERE e.carnet_id = ?
         GROUP BY e.id
         ORDER BY courant DESC, precedent DESC, e.ordre
         LIMIT ?`,
        courant.id,
        precedent?.id ?? '',
        courant.id,
        precedent?.id ?? '',
        carnet.id,
        NB_ENVELOPPES_RAPPORT,
      );
      return { cycles, enveloppes };
    },
  };
}
