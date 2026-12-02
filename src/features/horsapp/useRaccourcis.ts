// Raccourcis d'icône : enregistrés auprès du système (titres dans la langue de l'app), puis ouverts au toucher.
// `expo-quick-actions` est du code natif : Expo Go et les clients de développement construits avant son ajout ne
// l'ont pas. Il est donc chargé à la demande ; absent, on le signale une fois et tout est ignoré, sans erreur.
import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ecouteActive, versetDOuverture } from '@/features/lire/ouverture';
import { useLecteur } from '@/features/ecouter/lecteur';
import { useLecture } from '@/stores/lecture';

import { idRaccourci, raccourcisProposes, type IdRaccourci } from './raccourcis';
import { mettreAJourAjouterDepense } from './widgets';

type Module = typeof import('expo-quick-actions');

let chargement: Promise<Module | null> | null = null;
// Le raccourci qui a ouvert l'app à froid n'est suivi qu'une fois.
let initialTraite = false;

function charger(): Promise<Module | null> {
  chargement ??= import('expo-quick-actions').catch((erreur: unknown) => {
    console.warn('Raccourcis d’icône indisponibles : module natif absent (Expo Go ou ancien client de développement)', erreur);
    return null;
  });
  return chargement;
}

/** Va à l'écran du raccourci. Les liens sont fixes : rien de ce que le système envoie n'est suivi tel quel. */
function ouvrir(id: IdRaccourci): void {
  switch (id) {
    case 'depense':
      // La feuille de dépense applique elle-même le verrou du budget avant toute lecture.
      router.push('/budget-ajout');
      return;
    case 'priere':
      router.push('/priere');
      return;
    case 'ecouter':
      router.push({ pathname: '/lire', params: { rubrique: 'recitateurs' } });
      return;
    case 'lecture': {
      const position = useLecture.getState().position;
      if (!position) {
        router.push('/lire');
        return;
      }
      router.push({
        pathname: '/coran/[sourate]',
        params: {
          sourate: position.sourate,
          verset: versetDOuverture(
            position.sourate,
            ecouteActive(useLecteur.getState().position, useLecteur.getState().enLecture),
            position.verset,
          ),
          mode: position.mode,
        },
      });
    }
  }
}

/** À appeler une fois, dans la racine : enregistre les raccourcis et ouvre celui qui est touché. */
export function useRaccourcis(): void {
  const { t, i18n } = useTranslation();
  const lectureCommencee = useLecture((s) => s.position !== null);

  // Le widget « Ajouter une dépense » prend ses deux libellés dans la langue de l'app.
  useEffect(() => {
    mettreAJourAjouterDepense().catch((erreur: unknown) => console.warn('Widget Ajouter une dépense non mis à jour', erreur));
  }, [i18n.language]);

  // Les titres suivent la langue de l'app ; « Reprendre » apparaît dès qu'une lecture a commencé.
  useEffect(() => {
    let actif = true;
    (async () => {
      const raccourcis = await charger();
      if (!raccourcis || !actif || !(await raccourcis.isSupported())) return;
      await raccourcis.setItems(
        raccourcisProposes(lectureCommencee).map((r) => ({ id: r.id, title: t(`raccourcis.${r.id}`), icon: r.icone })),
      );
    })().catch((erreur: unknown) => console.warn('Raccourcis d’icône non enregistrés', erreur));
    return () => {
      actif = false;
    };
  }, [t, i18n.language, lectureCommencee]);

  // Un toucher sur un raccourci, app ouverte ou fermée.
  useEffect(() => {
    let abonnement: { remove: () => void } | undefined;
    let actif = true;
    charger()
      .then((raccourcis) => {
        if (!raccourcis || !actif) return;
        const initial = idRaccourci(raccourcis.initial?.id);
        if (initial && !initialTraite) {
          initialTraite = true;
          ouvrir(initial);
        }
        abonnement = raccourcis.addListener((action) => {
          const id = idRaccourci(action.id);
          if (id) ouvrir(id);
        });
      })
      .catch((erreur: unknown) => console.warn('Raccourcis d’icône non écoutés', erreur));
    return () => {
      actif = false;
      abonnement?.remove();
    };
  }, []);
}
