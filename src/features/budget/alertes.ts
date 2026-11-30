// Alertes de budget : quand une enveloppe approche de son plafond, puis quand il est dépassé.
// Logique pure, en entiers : jamais de virgule flottante sur un montant. Les messages restent dans l'app.

export const SEUILS_ALERTE = [70, 85, 90] as const;
export type SeuilAlerte = (typeof SEUILS_ALERTE)[number];
export const SEUIL_ALERTE_PAR_DEFAUT: SeuilAlerte = 85;

/** `seuil` : le seuil choisi est atteint ; `depasse` : le plafond est dépassé. */
export type NiveauAlerte = 'seuil' | 'depasse';

/** Au plus deux messages à la fois : les autres attendent qu'on ait fermé ceux-ci. */
export const NB_ALERTES_AFFICHEES = 2;

export function seuilValide(valeur: unknown): valeur is SeuilAlerte {
  return SEUILS_ALERTE.some((s) => s === valeur);
}

/** Le seuil s'il est valide, sinon 85 : une valeur illisible ne fait jamais planter l'écran. */
export function seuilOuDefaut(valeur: unknown): SeuilAlerte {
  return seuilValide(valeur) ? valeur : SEUIL_ALERTE_PAR_DEFAUT;
}

/**
 * Niveau atteint par une enveloppe : `depasse` au-delà du plafond, `seuil` à partir du seuil, sinon `null`.
 * Sans plafond (0), il n'y a rien à surveiller. Comparaison en entiers : `dépensé × 100 ≥ plafond × seuil`.
 */
export function niveauAtteint(depense: number, plafond: number, seuil: number): NiveauAlerte | null {
  if (!Number.isSafeInteger(depense) || !Number.isSafeInteger(plafond) || plafond <= 0 || depense < 0) return null;
  if (depense > plafond) return 'depasse';
  return depense * 100 >= plafond * seuil ? 'seuil' : null;
}

export type EnveloppeSurveillee = { id: string; nom: string; depense: number; plafond: number };

export type AlerteAffichee = {
  enveloppeId: string;
  nom: string;
  niveau: NiveauAlerte;
  depense: number;
  plafond: number;
  /** Part du plafond dépensée, arrondie à l'entier inférieur. */
  pourcent: number;
  /** Ce qui reste avant le plafond (0 si dépassé). */
  reste: number;
  /** Ce qui dépasse le plafond (0 sinon). */
  ecart: number;
};

/** Clé d'un message déjà montré, dans l'ensemble `vues`. */
export const cleAlerte = (enveloppeId: string, niveau: NiveauAlerte) => `${enveloppeId}:${niveau}`;

/**
 * Les messages à montrer : le plafond dépassé d'abord, puis les plus remplies. Un message déjà vu ne revient pas dans
 * le même cycle ; un dépassement déjà vu couvre aussi le seuil (pas deux messages pour la même enveloppe).
 */
export function alertesAAfficher(
  enveloppes: readonly EnveloppeSurveillee[],
  seuil: number,
  vues: ReadonlySet<string>,
  max: number = NB_ALERTES_AFFICHEES,
): AlerteAffichee[] {
  const liste: AlerteAffichee[] = [];
  for (const e of enveloppes) {
    const niveau = niveauAtteint(e.depense, e.plafond, seuil);
    if (!niveau) continue;
    if (vues.has(cleAlerte(e.id, niveau))) continue;
    if (niveau === 'seuil' && vues.has(cleAlerte(e.id, 'depasse'))) continue;
    liste.push({
      enveloppeId: e.id,
      nom: e.nom,
      niveau,
      depense: e.depense,
      plafond: e.plafond,
      pourcent: Math.floor((e.depense * 100) / e.plafond),
      reste: Math.max(0, e.plafond - e.depense),
      ecart: Math.max(0, e.depense - e.plafond),
    });
  }
  liste.sort((a, b) => {
    if (a.niveau !== b.niveau) return a.niveau === 'depasse' ? -1 : 1;
    if (a.pourcent !== b.pourcent) return b.pourcent - a.pourcent;
    return a.nom.localeCompare(b.nom);
  });
  return liste.slice(0, Math.max(0, max));
}
