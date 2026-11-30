import { useEffect } from 'react';

import { copieAutomatique } from './copiesAutoBase';
import { erreurPourJournal } from '@/lib/nomErreur';

/** Un peu de recul : l'écran du budget s'affiche d'abord, la copie se fait ensuite en tâche de fond. */
const DELAI = 2000;

/**
 * À monter une fois quand le budget est ouvert (déverrouillé) : fait la copie de la semaine si elle est due.
 * Elle ne s'affiche pas et ne bloque rien ; un échec est visible dans l'écran Sauvegarde.
 */
export function CopieHebdomadaire(): null {
  useEffect(() => {
    const minuterie = setTimeout(() => {
      copieAutomatique().catch((erreur: unknown) => console.warn('Copie automatique non lancée', erreurPourJournal(erreur)));
    }, DELAI);
    return () => clearTimeout(minuterie);
  }, []);
  return null;
}
