// Raccourcis d'icône (appui long sur l'icône de l'app) : quelles actions proposer et comment les reconnaître.
// Logique pure, sans module natif : l'enregistrement auprès du système est dans `useRaccourcis.ts`.
// Rien du budget ici : seul le libellé « Ajouter une dépense » est visible, et le verrou du budget s'applique à l'ouverture.

export const IDS_RACCOURCI = ['depense', 'priere', 'lecture', 'ecouter'] as const;
export type IdRaccourci = (typeof IDS_RACCOURCI)[number];

/** Apple et Android recommandent quatre raccourcis au plus. */
export const RACCOURCIS_MAX = 4;

export type DefinitionRaccourci = {
  id: IdRaccourci;
  /** Icône iPhone : un symbole du système (`symbol:`), sans fichier à fournir. */
  icone: string;
};

const DEFINITIONS: readonly DefinitionRaccourci[] = [
  { id: 'depense', icone: 'symbol:creditcard' },
  { id: 'priere', icone: 'symbol:clock' },
  { id: 'lecture', icone: 'symbol:book' },
  { id: 'ecouter', icone: 'symbol:play.fill' },
];

/**
 * Les raccourcis à proposer, dans l'ordre de la planche. « Reprendre ma lecture » n'a de sens qu'une fois
 * qu'une lecture a commencé : avant, il est laissé de côté plutôt que d'ouvrir la première sourate.
 */
export function raccourcisProposes(lectureCommencee: boolean): DefinitionRaccourci[] {
  return DEFINITIONS.filter((d) => d.id !== 'lecture' || lectureCommencee).slice(0, RACCOURCIS_MAX);
}

/** L'identifiant reçu du système s'il est connu, sinon null : on ne suit jamais un lien venu de l'extérieur. */
export function idRaccourci(valeur: unknown): IdRaccourci | null {
  return IDS_RACCOURCI.find((id) => id === valeur) ?? null;
}
