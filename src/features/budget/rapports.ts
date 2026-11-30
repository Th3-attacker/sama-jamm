// Rapports du budget : règles pures (variation entre deux cycles, moyenne, hauteur des barres).
// Les montants sont des entiers dans la plus petite unité de la devise ; seuls les pourcentages sont arrondis.

export type SensVariation = 'hausse' | 'baisse' | 'stable';
export type Variation = { sens: SensVariation; pourcent: number; ecart: number };

/** Nombre de cycles montrés, le cycle en cours compris. */
export const NB_CYCLES_RAPPORT = 6;
/** Nombre d'enveloppes comparées. */
export const NB_ENVELOPPES_RAPPORT = 3;

/**
 * Évolution du dépensé d'un cycle à l'autre. `null` quand le cycle précédent n'a rien dépensé :
 * un pourcentage n'aurait pas de sens. Moins de 0,5 % d'écart compte comme « stable ».
 */
export function variation(courant: number, precedent: number): Variation | null {
  if (!Number.isSafeInteger(courant) || !Number.isSafeInteger(precedent) || precedent <= 0) return null;
  const ecart = courant - precedent;
  const pourcent = Math.round((Math.abs(ecart) * 100) / precedent);
  if (ecart === 0 || pourcent === 0) return { sens: 'stable', pourcent: 0, ecart };
  return { sens: ecart > 0 ? 'hausse' : 'baisse', pourcent, ecart };
}

/** Moyenne arrondie à l'unité la plus petite ; 0 s'il n'y a aucune valeur. */
export function moyenne(valeurs: readonly number[]): number {
  if (valeurs.length === 0) return 0;
  return Math.round(valeurs.reduce((somme, v) => somme + v, 0) / valeurs.length);
}

/** Hauteur d'une barre dans `hauteurMax` : proportionnelle au plus grand montant, 2 au moins pour un montant non nul. */
export function hauteurBarre(valeur: number, maximum: number, hauteurMax: number): number {
  if (valeur <= 0 || maximum <= 0) return 0;
  return Math.min(hauteurMax, Math.max(2, Math.round((valeur * hauteurMax) / maximum)));
}

/** Les rapports ont besoin d'au moins un cycle de comparaison avant le cycle en cours. */
export const rapportsDisponibles = (nombreDeCycles: number): boolean => nombreDeCycles >= 2;
