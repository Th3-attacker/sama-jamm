// Libellés des copies automatiques pour les écrans : date lisible, taille, cycle.
import type { TFunction } from 'i18next';

import { cleJour, formatHeure, formatJour } from '@/lib/dates';

import { cycleDeLaCopie, tailleLisible, type Copie } from './copiesAuto';

/** « Aujourd'hui · 08:12 » ou « Mardi 24 novembre · 08:05 », dans la langue de l'app. */
export function libelleDateCopie(date: Date, t: TFunction, langue: string): string {
  const heure = formatHeure(date);
  if (cleJour(date) === cleJour(new Date())) return t('sauvegarde.copies.aujourdhui', { heure });
  return t('sauvegarde.copies.jourHeure', { jour: formatJour(date, langue), heure });
}

/** « 212 Ko » ou « 1,5 Mo ». */
export function libelleTailleCopie(octets: number, t: TFunction): string {
  const { valeur, unite } = tailleLisible(octets);
  return t(unite === 'ko' ? 'sauvegarde.copies.ko' : 'sauvegarde.copies.mo', { valeur: valeur.toLocaleString('fr-FR') });
}

/** « Cycle en cours », « Cycle précédent » ou « Avant la restauration ». Sans cycle connu : rien. */
export function libelleCycleCopie(copie: Copie, debutCycle: string | null, t: TFunction): string | null {
  if (copie.genre === 'avant') return t('sauvegarde.copies.avant');
  if (debutCycle === null) return null;
  return cycleDeLaCopie(cleJour(copie.date), debutCycle) === 'enCours'
    ? t('sauvegarde.copies.cycleEnCours')
    : t('sauvegarde.copies.cyclePrecedent');
}
