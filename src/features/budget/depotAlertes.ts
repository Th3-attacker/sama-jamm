// Alertes de budget : seuil choisi, messages à montrer et messages déjà vus. Tout reste dans budget.db, sur le téléphone.
import {
  alertesAAfficher,
  cleAlerte,
  seuilOuDefaut,
  seuilValide,
  type AlerteAffichee,
  type NiveauAlerte,
  type SeuilAlerte,
} from './alertes.ts';
import { joursRestants } from './cycle.ts';
import type { Carnet } from './depot.ts';
import { SaisieInvalide, type Contexte } from './depotCommun.ts';

export type AlerteBudget = AlerteAffichee & {
  icone: string;
  /** Jours à couvrir jusqu'à la fin du cycle, aujourd'hui compris. */
  joursRestants: number;
};
export type ReglagesAlertes = { actif: boolean; seuil: SeuilAlerte };
export type AlertesBudget = ReglagesAlertes & { alertes: AlerteBudget[] };

export function methodesAlertes({ sql, outils, cycleCourant }: Contexte) {
  async function reglagesDe(carnet: Carnet): Promise<ReglagesAlertes> {
    const l = await sql.premier<{ seuil: number; actif: number }>(
      'SELECT seuil, actif FROM reglages_alertes WHERE carnet_id = ?',
      carnet.id,
    );
    return { actif: l ? l.actif === 1 : true, seuil: seuilOuDefaut(l?.seuil) };
  }

  return {
    /** Réglages du carnet : actifs et 85 % tant que rien n'a été réglé. */
    reglagesAlertes: reglagesDe,

    /** Enregistre l'interrupteur et le seuil (70, 85 ou 90). L'écran ne propose que ces trois valeurs. */
    async reglerAlertes(carnet: Carnet, reglages: ReglagesAlertes): Promise<void> {
      if (!seuilValide(reglages.seuil)) throw new RangeError('Seuil d’alerte invalide.');
      await sql.executer(
        `INSERT INTO reglages_alertes (carnet_id, seuil, actif) VALUES (?, ?, ?)
         ON CONFLICT(carnet_id) DO UPDATE SET seuil = excluded.seuil, actif = excluded.actif`,
        carnet.id,
        reglages.seuil,
        reglages.actif ? 1 : 0,
      );
    },

    /** Les messages à montrer pour le cycle en cours : au plus deux, le dépassement d'abord, jamais un message déjà fermé. */
    async alertes(carnet: Carnet): Promise<AlertesBudget> {
      const cycle = await cycleCourant(carnet);
      const { actif, seuil } = await reglagesDe(carnet);
      if (!actif) return { actif, seuil, alertes: [] };
      const lignes = await sql.tous<{ id: string; nom: string; icone: string; plafond: number; depense: number }>(
        `SELECT e.id, e.nom, e.icone,
                COALESCE(p.montant, 0) + COALESCE(p.report, 0) AS plafond,
                COALESCE((SELECT SUM(o.montant) FROM operations o
                          WHERE o.cycle_id = ? AND o.enveloppe_id = e.id AND o.type = 'depense'), 0) AS depense
         FROM enveloppes e
         LEFT JOIN plafonds p ON p.enveloppe_id = e.id AND p.cycle_id = ?
         WHERE e.carnet_id = ? AND e.archivee = 0
         ORDER BY e.ordre`,
        cycle.id,
        cycle.id,
        carnet.id,
      );
      const vuesLignes = await sql.tous<{ enveloppe_id: string; niveau: NiveauAlerte }>(
        'SELECT enveloppe_id, niveau FROM alertes_vues WHERE cycle_id = ?',
        cycle.id,
      );
      const vues = new Set(vuesLignes.map((v) => cleAlerte(v.enveloppe_id, v.niveau)));
      const jours = joursRestants(outils.aujourdhui(), cycle.fin);
      const icones = new Map(lignes.map((l) => [l.id, l.icone]));
      const alertes = alertesAAfficher(lignes, seuil, vues).map((a) => ({
        ...a,
        icone: icones.get(a.enveloppeId) ?? 'wallet',
        joursRestants: jours,
      }));
      return { actif, seuil, alertes };
    },

    /**
     * Le message a été lu et fermé : il ne revient plus dans ce cycle. Fermer un dépassement ferme aussi le seuil de la
     * même enveloppe (un dépassement dit déjà que le seuil est franchi).
     */
    async fermerAlerte(carnet: Carnet, enveloppeId: string, niveau: NiveauAlerte): Promise<void> {
      const existe = await sql.premier<{ id: string }>(
        'SELECT id FROM enveloppes WHERE id = ? AND carnet_id = ?',
        enveloppeId,
        carnet.id,
      );
      if (!existe) throw new SaisieInvalide('enveloppeInconnue');
      const cycle = await cycleCourant(carnet);
      const niveaux: NiveauAlerte[] = niveau === 'depasse' ? ['seuil', 'depasse'] : ['seuil'];
      await sql.transaction(async () => {
        for (const n of niveaux) {
          await sql.executer(
            'INSERT OR IGNORE INTO alertes_vues (cycle_id, enveloppe_id, niveau, vue_le) VALUES (?, ?, ?, ?)',
            cycle.id,
            enveloppeId,
            n,
            outils.horodatage(),
          );
        }
      });
    },
  };
}
