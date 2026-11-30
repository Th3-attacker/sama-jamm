// Feuille du bas et clavier : combien de hauteur du clavier recouvre encore la feuille.
// Sur Android la fenêtre de la modale se rétrécit parfois d'elle-même quand le clavier s'ouvre : compter alors toute la
// hauteur du clavier le compterait deux fois et laisserait un vide entre la feuille et le clavier.

/**
 * Part du clavier à compenser en remontant la feuille.
 * `clavier` : hauteur annoncée par le système · `hauteurRepos` : hauteur de la fenêtre clavier fermé (null si inconnue)
 * · `hauteurFenetre` : hauteur de la fenêtre maintenant (null si inconnue). Le rétrécissement déjà fait par le système
 * est retiré ; sans mesure, on suppose que la fenêtre ne bouge pas (cas de l'iPhone).
 */
export function recouvrementClavier(clavier: number, hauteurRepos: number | null, hauteurFenetre: number | null): number {
  if (!(clavier > 0)) return 0;
  const dejaFait = hauteurRepos !== null && hauteurFenetre !== null ? Math.max(0, hauteurRepos - hauteurFenetre) : 0;
  return Math.max(0, clavier - dejaFait);
}
