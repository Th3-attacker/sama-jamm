// Copies automatiques du budget : une par semaine à l'ouverture, trois gardées, chiffrées avec la clé de ce téléphone.
// Logique pure (noms, dates, rotation) : les fichiers et la base sont dans `copiesAutoBase.ts`.
// Ces copies protègent d'une erreur de saisie, pas d'un téléphone perdu : l'export par mot de passe reste fait pour ça.

/** `auto` : copie de la semaine · `avant` : copie du budget actuel faite juste avant une restauration. */
export type GenreCopie = 'auto' | 'avant';

export const COPIES_GARDEES: Record<GenreCopie, number> = { auto: 3, avant: 1 };
export const JOURS_ENTRE_COPIES = 7;

const MS_PAR_JOUR = 86_400_000;
const NOM = /^(auto|avant)-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z\.db$/;

const deux = (n: number) => String(n).padStart(2, '0');

/** « auto-20261130T081200Z.db » : le genre et l'instant (UTC) de la copie, triables par ordre alphabétique. */
export function nomCopie(genre: GenreCopie, date: Date): string {
  const d = date;
  return `${genre}-${String(d.getUTCFullYear()).padStart(4, '0')}${deux(d.getUTCMonth() + 1)}${deux(d.getUTCDate())}T${deux(d.getUTCHours())}${deux(d.getUTCMinutes())}${deux(d.getUTCSeconds())}Z.db`;
}

/** Genre et instant d'un nom de copie ; null pour tout autre fichier du dossier (on n'y touche jamais). */
export function lireNomCopie(nom: string): { genre: GenreCopie; date: Date } | null {
  const m = NOM.exec(nom);
  if (!m) return null;
  const [, genre, a, mo, j, h, mi, s] = m;
  const date = new Date(Date.UTC(Number(a), Number(mo) - 1, Number(j), Number(h), Number(mi), Number(s)));
  if (Number.isNaN(date.getTime()) || (genre !== 'auto' && genre !== 'avant')) return null;
  return { genre, date };
}

export type Copie = { nom: string; genre: GenreCopie; date: Date; taille: number };

/** Les plus récentes d'abord. */
export function trierCopies<T extends { date: Date }>(copies: readonly T[]): T[] {
  return [...copies].sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** Une copie automatique est due s'il n'y en a pas, ou si la dernière a `jours` jours ou plus. */
export function copieDue(copies: readonly { genre: GenreCopie; date: Date }[], maintenant: Date, jours = JOURS_ENTRE_COPIES): boolean {
  const autos = copies.filter((c) => c.genre === 'auto');
  if (autos.length === 0) return true;
  const derniere = Math.max(...autos.map((c) => c.date.getTime()));
  return maintenant.getTime() - derniere >= jours * MS_PAR_JOUR;
}

/** Les copies en trop : au-delà des trois automatiques et de l'unique « avant restauration », les plus anciennes. */
export function copiesASupprimer(copies: readonly Copie[]): string[] {
  const aSupprimer: string[] = [];
  for (const genre of ['auto', 'avant'] as const) {
    trierCopies(copies.filter((c) => c.genre === genre))
      .slice(COPIES_GARDEES[genre])
      .forEach((c) => aSupprimer.push(c.nom));
  }
  return aSupprimer;
}

/** « Cycle en cours » ou « cycle précédent » : la copie date-t-elle d'après le début du cycle (clés de jour locales) ? */
export function cycleDeLaCopie(jourCopie: string, debutCycle: string): 'enCours' | 'precedent' {
  return jourCopie >= debutCycle ? 'enCours' : 'precedent';
}

/** Taille lisible : en Ko (au moins 1), en Mo à partir de 1 024 Ko avec une décimale. */
export function tailleLisible(octets: number): { valeur: number; unite: 'ko' | 'mo' } {
  const ko = Math.max(1, Math.round(octets / 1024));
  if (ko < 1024) return { valeur: ko, unite: 'ko' };
  return { valeur: Math.round((ko / 1024) * 10) / 10, unite: 'mo' };
}

/** Le téléphone n'a plus de place (messages d'erreur d'écriture de SQLite et du système de fichiers). */
export function manqueDePlace(erreur: unknown): boolean {
  const texte = erreur instanceof Error ? `${erreur.name} ${erreur.message}` : '';
  return /ENOSPC|disk is full|database or disk is full|No space left|SQLITE_FULL|not enough space/i.test(texte);
}
