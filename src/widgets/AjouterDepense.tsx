// Widget iPhone « Ajouter une dépense » (petit format) : un raccourci vers la feuille de dépense, rien d'autre.
// Aucun chiffre du budget n'y passe, jamais : seulement deux libellés déjà traduits par l'app. Le toucher ouvre la
// feuille de dépense, qui applique elle-même le verrou du budget. Runtime isolé : tout vient des props.
import { Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import { PlatformColor } from 'react-native';

export type PropsAjouterDepense = { titre: string; sousTitre: string };

const AjouterDepense = (props: PropsAjouterDepense) => {
  'widget';
  return (
    <VStack
      alignment="leading"
      modifiers={[containerBackground(PlatformColor('systemBackground'), 'widget'), widgetURL('samajamm://budget/ajouter')]}>
      <Text modifiers={[font({ size: 30, weight: 'bold' })]}>+</Text>
      <Text modifiers={[font({ size: 18, weight: 'bold' })]}>{props.titre}</Text>
      <Text modifiers={[font({ size: 14 }), foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>{props.sousTitre}</Text>
    </VStack>
  );
};

export default createWidget<PropsAjouterDepense>('AjouterDepense', AjouterDepense, { titre: '', sousTitre: '' });
