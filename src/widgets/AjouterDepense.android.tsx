// Widget Android « Ajouter une dépense » : un raccourci vers la feuille de dépense, rien d'autre. Aucun chiffre du
// budget n'y passe, jamais. Remplace `AjouterDepense.tsx` sur Android. Runtime isolé : tout vient des props.
import { Column, Text } from '@expo/ui/jetpack-compose';
import { createWidget } from 'expo-widgets';

export type PropsAjouterDepense = { titre: string; sousTitre: string };

const AjouterDepense = (props: PropsAjouterDepense) => {
  'widget';
  return (
    <Column>
      <Text>{props.titre}</Text>
      <Text>{props.sousTitre}</Text>
    </Column>
  );
};

export default createWidget<PropsAjouterDepense>('AjouterDepense', AjouterDepense, { titre: '', sousTitre: '' });
