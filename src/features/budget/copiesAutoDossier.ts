// Dossier des copies automatiques : un dossier privé de l'app (pas le cache), sans rien d'autre dedans.
// Aucune dépendance vers la base : `db.ts` s'en sert pour effacer les copies avec le budget.
import { Directory, File, Paths } from 'expo-file-system';

import { copiesASupprimer, lireNomCopie, trierCopies, type Copie } from './copiesAuto';

const NOM_DOSSIER = 'sauvegardes-budget';

function dossier(): Directory {
  const d = new Directory(Paths.document, NOM_DOSSIER);
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

/** Fichier d'une copie par son nom (le dossier est créé au besoin). Le nom doit être celui d'une copie. */
export function fichierCopie(nom: string): File {
  if (lireNomCopie(nom) === null) throw new RangeError('Nom de copie invalide.');
  return new File(dossier(), nom);
}

/** Chemin de fichier (sans « file:// ») pour `ATTACH` et `VACUUM INTO`. */
export const cheminFichier = (f: File) => decodeURIComponent(f.uri.replace(/^file:\/\//, ''));

/** Les copies présentes, les plus récentes d'abord. Les fichiers qui ne sont pas des copies sont ignorés. */
export function listerCopies(): Copie[] {
  const copies: Copie[] = [];
  for (const element of dossier().list()) {
    if (!(element instanceof File)) continue;
    const lu = lireNomCopie(element.name);
    if (lu) copies.push({ nom: element.name, genre: lu.genre, date: lu.date, taille: element.size });
  }
  return trierCopies(copies);
}

/** Efface les copies en trop (les plus anciennes) après une nouvelle copie. */
export function ranger(): void {
  for (const nom of copiesASupprimer(listerCopies())) {
    const f = new File(dossier(), nom);
    if (f.exists) f.delete();
  }
}

/** Efface toutes les copies : à appeler quand le budget est effacé, pour qu'aucune trace n'en reste. */
export function supprimerToutesLesCopies(): void {
  try {
    const d = new Directory(Paths.document, NOM_DOSSIER);
    if (d.exists) d.delete();
  } catch (erreur: unknown) {
    // Le budget est déjà effacé : une copie qui résiste ne doit pas faire échouer la remise à zéro.
    console.warn('Copies automatiques non effacées', erreur instanceof Error ? erreur.name : typeof erreur);
  }
}
