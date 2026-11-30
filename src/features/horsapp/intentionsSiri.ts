// Actions de Siri, Raccourcis et Spotlight (iPhone) : ce que l'app fait quand une action est lancée.
// Logique pure, sans module natif. Les actions sont déclarées en Swift (`app-intents/`) ; ici, seuls les noms connus
// mènent quelque part, et jamais un lien venu de l'extérieur.

/** Noms envoyés par le code Swift (`AppIntentDispatcher.shared.dispatch(name:)`). */
export const INTENTIONS_SIRI = ['ajouterDepense'] as const;
export type IntentionSiri = (typeof INTENTIONS_SIRI)[number];

export function intentionSiri(nom: unknown): IntentionSiri | null {
  return INTENTIONS_SIRI.find((n) => n === nom) ?? null;
}

/** Écran à ouvrir pour une action. La feuille de dépense applique elle-même le verrou du budget. */
export function ecranDeLIntention(intention: IntentionSiri): '/budget-ajout' {
  switch (intention) {
    case 'ajouterDepense':
      return '/budget-ajout';
  }
}

/**
 * Une action est livrée au moins une fois : la même peut revenir (relance de l'app, file d'attente). On retient les
 * identifiants déjà traités ; la mémoire est bornée (la file native garde 100 actions au plus).
 */
export function creerDedoublonneur(max = 100): (id: string) => boolean {
  const vus: string[] = [];
  return (id) => {
    if (vus.includes(id)) return false;
    vus.push(id);
    if (vus.length > max) vus.shift();
    return true;
  };
}
