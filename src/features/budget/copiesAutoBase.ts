// Copies automatiques du budget : création, lecture du contenu, restauration et déclenchement hebdomadaire.
// Une copie est chiffrée avec la clé de ce téléphone (`sqlcipher_export`), sans mot de passe : elle se relit ici, pas
// ailleurs. Rien ne quitte le téléphone. En mode test (Expo Go, développement), SQLCipher n'existe pas : la copie est
// alors un simple fichier SQLite (`VACUUM INTO`), comme `budget-test.db`.
import { File } from 'expo-file-system';
import { create } from 'zustand';

import { useReglages } from '@/stores/reglages';

import { copieDue, manqueDePlace, nomCopie, type Copie, type GenreCopie } from './copiesAuto';
import { cheminFichier, fichierCopie, listerCopies, ranger } from './copiesAutoDossier';
import { SANS_CHIFFREMENT } from './chiffrement';
import { budgetDb, cheminDansDossierBase, cleDuBudget, remplacerBudget } from './db';
import { SauvegardeIncompatible } from './sauvegarde';
import { VERSION_SCHEMA } from './schema';

const NOM_RESTAURATION = 'budget-copie.db';

/** Chaîne SQL entre apostrophes : les apostrophes du texte sont doublées. */
const litteral = (texte: string) => `'${texte.replace(/'/g, "''")}'`;

export type ContenuCopie = { version: number; enveloppes: number; operations: number };

/** État de la dernière tentative, pour l'écran (en mémoire : une nouvelle tentative a lieu à la prochaine ouverture). */
export const useEtatCopies = create<{ echec: 'espace' | 'autre' | null; enCours: boolean }>(() => ({
  echec: null,
  enCours: false,
}));

/** Rattache la base `fichier` sous le nom `alias`, avec la clé de ce téléphone (ou sans clé en mode test). */
async function rattacher(alias: 'copie' | 'apercu', fichier: File): Promise<void> {
  const db = await budgetDb();
  if (SANS_CHIFFREMENT) {
    await db.execAsync(`ATTACH DATABASE ${litteral(cheminFichier(fichier))} AS ${alias}`);
    return;
  }
  const cle = await cleDuBudget();
  // Valeur validée (64 chiffres hexadécimaux) : la syntaxe x'…' de SQLCipher n'accepte pas de paramètre lié.
  await db.execAsync(`ATTACH DATABASE ${litteral(cheminFichier(fichier))} AS ${alias} KEY "x'${cle}'"`);
}

/** Copie du budget actuel dans le dossier des copies. En cas d'échec, le fichier à moitié écrit est effacé. */
export async function creerCopie(genre: GenreCopie, maintenant: Date = new Date()): Promise<Copie> {
  const db = await budgetDb();
  const nom = nomCopie(genre, maintenant);
  const fichier = fichierCopie(nom);
  if (fichier.exists) fichier.delete();
  try {
    if (SANS_CHIFFREMENT) {
      await db.execAsync(`VACUUM INTO ${litteral(cheminFichier(fichier))}`);
    } else {
      await rattacher('copie', fichier);
      try {
        await db.execAsync("SELECT sqlcipher_export('copie')");
        await db.execAsync(`PRAGMA copie.user_version = ${VERSION_SCHEMA}`);
      } finally {
        await db.execAsync('DETACH DATABASE copie');
      }
    }
  } catch (erreur: unknown) {
    if (fichier.exists) fichier.delete();
    throw erreur;
  }
  ranger();
  return { nom, genre, date: maintenant, taille: fichier.size };
}

/**
 * Ce que contient une copie, lu sans toucher au budget. Lève `SauvegardeIncompatible` si le fichier ne se lit pas
 * ou vient d'une version plus récente de l'app.
 */
export async function lireCopie(nom: string): Promise<ContenuCopie> {
  const db = await budgetDb();
  const fichier = fichierCopie(nom);
  if (!fichier.exists) throw new SauvegardeIncompatible();
  await rattacher('apercu', fichier);
  try {
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA apercu.user_version');
    const tables = await db.getFirstAsync<{ n: number }>(
      "SELECT count(*) AS n FROM apercu.sqlite_master WHERE type = 'table' AND name = 'carnets'",
    );
    const version = v?.user_version ?? 0;
    if (!tables || tables.n !== 1 || version < 1 || version > VERSION_SCHEMA) throw new SauvegardeIncompatible();
    const enveloppes = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM apercu.enveloppes WHERE archivee = 0');
    const operations = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM apercu.operations');
    return { version, enveloppes: enveloppes?.n ?? 0, operations: operations?.n ?? 0 };
  } catch (erreur: unknown) {
    if (erreur instanceof SauvegardeIncompatible) throw erreur;
    throw new SauvegardeIncompatible();
  } finally {
    await db.execAsync('DETACH DATABASE apercu');
  }
}

/**
 * Remplace le budget par la copie `nom`. Le contenu est vérifié d'abord ; la copie est mise de côté avant de faire
 * une copie « avant restauration » du budget actuel (sinon, restaurer l'ancienne copie « avant » l'effacerait). Les
 * migrations de la version installée s'appliquent à la réouverture ; l'ancien budget revient si l'ouverture échoue.
 */
export async function restaurerCopie(nom: string): Promise<void> {
  await lireCopie(nom);
  const source = fichierCopie(nom);
  const destination = new File(`file://${cheminDansDossierBase(NOM_RESTAURATION)}`);
  if (destination.exists) destination.delete();
  try {
    source.copy(destination);
    await creerCopie('avant');
    await remplacerBudget(NOM_RESTAURATION);
  } catch (erreur: unknown) {
    if (destination.exists) destination.delete();
    throw erreur;
  }
}

let enCours = false;

/**
 * Fait la copie de la semaine si elle est due (réglage actif, un budget existe, la dernière a 7 jours ou plus).
 * `forcer` : « Réessayer maintenant », sans regarder ni le réglage ni la date. Ne lève jamais : un échec est gardé
 * dans `useEtatCopies` pour l'écran, et le budget n'est pas touché.
 */
export async function copieAutomatique(forcer = false): Promise<'faite' | 'inutile' | 'echec'> {
  if (enCours) return 'inutile';
  if (!forcer && !useReglages.getState().copieAuto) return 'inutile';
  enCours = true;
  useEtatCopies.setState({ enCours: true });
  try {
    const db = await budgetDb();
    const carnets = await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM carnets');
    if (!carnets || carnets.n === 0) return 'inutile';
    if (!forcer && !copieDue(listerCopies(), new Date())) return 'inutile';
    await creerCopie('auto');
    useEtatCopies.setState({ echec: null });
    return 'faite';
  } catch (erreur: unknown) {
    // Ni le message ni le chemin : seulement le genre d'erreur.
    console.warn('Copie automatique impossible', erreur instanceof Error ? erreur.name : typeof erreur);
    useEtatCopies.setState({ echec: manqueDePlace(erreur) ? 'espace' : 'autre' });
    return 'echec';
  } finally {
    enCours = false;
    useEtatCopies.setState({ enCours: false });
  }
}
