// « À venir » : les dépenses qui reviennent (loyer, factures, abonnements). Logique pure, en entiers.
// Aucun rappel : les échéances s'affichent dans l'app seulement.
import { ajouterJours, ecartJours, joursDansMois, type Jour } from './cycle.ts';

export const REPETITIONS = ['jamais', 'semaine', 'mois'] as const;
export type Repetition = (typeof REPETITIONS)[number];

/** Nom d'une échéance : 1 à 40 caractères, comme un nom d'enveloppe. */
export const NOM_ECHEANCE_MAX = 40;
/** Une échéance est « cette semaine » quand elle tombe dans les 7 prochains jours (aujourd'hui compris). */
export const JOURS_SEMAINE = 7;

export function repetitionValide(valeur: unknown): valeur is Repetition {
  return REPETITIONS.some((r) => r === valeur);
}

/** La répétition si elle est valide, sinon « jamais » : une valeur illisible ne fait jamais planter l'écran. */
export function repetitionOuDefaut(valeur: unknown): Repetition {
  return repetitionValide(valeur) ? valeur : 'jamais';
}

/**
 * Date qui suit `jour` selon la répétition. « Mois » garde le jour du mois, le 31 devenant le dernier jour d'un mois
 * plus court. `jourVoulu` est le jour du mois d'origine : sans lui, un loyer du 31 resterait au 28 après février.
 * Sans répétition, il n'y a pas de date suivante (null).
 */
export function prochaineDate(jour: Jour, repetition: Repetition, jourVoulu?: number): Jour | null {
  if (repetition === 'jamais') return null;
  if (repetition === 'semaine') return ajouterJours(jour, 7);
  const [a, m, j] = jour.split('-').map(Number) as [number, number, number];
  const annee = m === 12 ? a + 1 : a;
  const mois = m === 12 ? 1 : m + 1;
  const voulu = jourVoulu ?? j;
  const choisi = Math.min(voulu, joursDansMois(annee, mois));
  return `${String(annee).padStart(4, '0')}-${String(mois).padStart(2, '0')}-${String(choisi).padStart(2, '0')}`;
}

export type EtatEcheance =
  | { type: 'enRetard'; jours: number }
  | { type: 'aujourdhui' }
  | { type: 'aVenir'; jours: number };

export function etatEcheance(jour: Jour, aujourdhui: Jour): EtatEcheance {
  const ecart = ecartJours(aujourdhui, jour);
  if (ecart < 0) return { type: 'enRetard', jours: -ecart };
  if (ecart === 0) return { type: 'aujourdhui' };
  return { type: 'aVenir', jours: ecart };
}

export type PeriodeEcheance = 'enRetard' | 'semaine' | 'plusTard';

export function periodeEcheance(jour: Jour, aujourdhui: Jour): PeriodeEcheance {
  const ecart = ecartJours(aujourdhui, jour);
  if (ecart < 0) return 'enRetard';
  return ecart < JOURS_SEMAINE ? 'semaine' : 'plusTard';
}

type AvecJour = { jour: Jour; montant: number };

export type GroupeEcheances<T extends AvecJour> = { periode: PeriodeEcheance; total: number; echeances: T[] };

/** Groupes non vides dans l'ordre « en retard, cette semaine, plus tard » ; chaque groupe trié par date, puis montant. */
export function grouperEcheances<T extends AvecJour>(echeances: readonly T[], aujourdhui: Jour): GroupeEcheances<T>[] {
  const ordre: PeriodeEcheance[] = ['enRetard', 'semaine', 'plusTard'];
  const triees = [...echeances].sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : b.montant - a.montant));
  return ordre
    .map((periode) => {
      const liste = triees.filter((e) => periodeEcheance(e.jour, aujourdhui) === periode);
      return { periode, total: liste.reduce((s, e) => s + e.montant, 0), echeances: liste };
    })
    .filter((g) => g.echeances.length > 0);
}

/** Nombre d'échéances en retard ou dans la semaine : ce que la carte de l'écran Budget annonce. */
export function nombreProches(echeances: readonly { jour: Jour }[], aujourdhui: Jour): number {
  return echeances.filter((e) => periodeEcheance(e.jour, aujourdhui) !== 'plusTard').length;
}
