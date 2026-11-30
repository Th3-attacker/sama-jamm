// Reçoit les actions de Siri (iPhone) et ouvre l'écran voulu. Ce fichier importe `expo-app-intents`, du code natif absent
// d'Expo Go : il n'est chargé qu'à la demande par `useSiri` (voir `useSiri.ts`).
import { router } from 'expo-router';
import * as AppIntents from 'expo-app-intents';

import { creerDedoublonneur, ecranDeLIntention, intentionSiri } from './intentionsSiri';

const nouvelle = creerDedoublonneur();

export default function EcouteSiri(): null {
  AppIntents.useAppIntents(async (enAttente, derniere) => {
    for (const action of [...enAttente, ...(derniere ? [derniere] : [])]) {
      if (!nouvelle(action.id)) continue;
      const intention = intentionSiri(action.name);
      if (intention) router.push(ecranDeLIntention(intention));
      // Traitée, ou inconnue : dans les deux cas elle ne doit pas revenir.
      await AppIntents.removePendingInvocationAsync(action.id);
    }
  });
  return null;
}
