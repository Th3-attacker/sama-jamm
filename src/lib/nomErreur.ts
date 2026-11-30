// Journaux du budget : jamais le message, la pile ni la cause d'une erreur, qui pourraient citer une requête ou une
// valeur. Seul le nom de l'erreur (`SQLiteError`, `TypeError`…) ou le type de la valeur levée est écrit.

/** Nom de l'erreur, ou type de la valeur si ce n'est pas une erreur. Jamais son message. */
export function nomErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.name : typeof erreur;
}

/**
 * Ce qu'on passe à `console.error` et `console.warn` : le nom seul dans un build de déploiement, l'erreur complète en
 * développement (`__DEV__`, faux dans tout build de déploiement) pour pouvoir déboguer dans le terminal de Metro.
 */
export function erreurPourJournal(erreur: unknown): unknown {
  return typeof __DEV__ !== 'undefined' && __DEV__ ? erreur : nomErreur(erreur);
}
