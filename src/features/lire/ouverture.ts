// Ouverture d'une sourate : sur quel verset la lecture se place. Règle pure.

/**
 * Écoute qui compte pour l'ouverture : la position du lecteur seulement tant que le son joue. En pause ou à l'arrêt,
 * la position reste mémorisée mais ne doit plus décider de l'ouverture : la sourate s'ouvre alors au début
 * (ou au repère de lecture).
 */
export function ecouteActive(
  position: { sourate: number; verset: number } | null,
  enLecture: boolean,
): { sourate: number; verset: number } | null {
  return enLecture ? position : null;
}

/**
 * Verset sur lequel ouvrir la sourate : celui que la récitation en cours lit dans cette sourate, sinon `parDefaut`
 * (repère de lecture pour « Reprendre », rien pour ouvrir au début).
 */
export function versetDOuverture(
  sourate: number,
  ecoute: { sourate: number; verset: number } | null,
  parDefaut?: number,
): number | undefined {
  return ecoute !== null && ecoute.sourate === sourate ? ecoute.verset : parDefaut;
}
