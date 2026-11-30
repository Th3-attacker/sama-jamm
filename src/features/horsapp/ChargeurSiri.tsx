import { useEffect, useState, type ComponentType } from 'react';
import { Platform } from 'react-native';

/**
 * Charge l'écoute des actions de Siri à la demande, sur iPhone seulement. `expo-app-intents` est du code natif :
 * Expo Go et les clients de développement construits avant son ajout ne l'ont pas, et l'importer au démarrage ferait
 * planter l'app. Absent, on le signale une fois et rien ne se passe.
 */
export function ChargeurSiri(): React.JSX.Element | null {
  const [Ecoute, setEcoute] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let actif = true;
    import('./EcouteSiri')
      .then((m) => {
        if (actif) setEcoute(() => m.default);
      })
      .catch((erreur: unknown) => {
        console.warn('Actions de Siri indisponibles : module natif absent (Expo Go ou ancien client de développement)', erreur);
      });
    return () => {
      actif = false;
    };
  }, []);

  return Ecoute ? <Ecoute /> : null;
}
