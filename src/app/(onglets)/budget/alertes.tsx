import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SEUILS_ALERTE, seuilValide } from '@/features/budget/alertes';
import { EcranBudgetIncomplet } from '@/features/budget/EcranBudgetIncomplet';
import { budgetModifie, useBudget } from '@/features/budget/useBudget';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { interlignes, tailles } from '@/theme/tokens.generated';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import { Banner } from '@/ui/Banner';
import { EnteteRetour } from '@/ui/EnteteRetour';
import { ListGroup } from '@/ui/ListGroup';
import { ListItem } from '@/ui/ListItem';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { Switch } from '@/ui/Switch';
import { erreurPourJournal } from '@/lib/nomErreur';

/** Planche « Budget · alertes » : un interrupteur, le seuil (70, 85 ou 90 %) et ce que les messages font ou ne font pas. */
export default function Alertes() {
  const { t } = useTranslation();
  const { couleurs, espace, typographie } = useTheme();
  const insets = useSafeAreaInsets();
  const marge = useMargeBasse();
  const etat = useBudget((depot, carnet) => depot.reglagesAlertes(carnet));

  if (etat.etat !== 'pret') return <EcranBudgetIncomplet titre={t('alertes.titre')} etat={etat} />;

  const { actif, seuil } = etat.donnees;
  const { depot, carnet } = etat;
  const corps14 = { ...typographie.corps, fontSize: tailles.t14, lineHeight: interlignes.l20 };

  // Chaque changement s'enregistre tout de suite ; un échec est écrit dans la console, l'écran se relit tel qu'il est.
  const regler = async (suivant: { actif: boolean; seuil: number }) => {
    if (!seuilValide(suivant.seuil)) return;
    try {
      await depot.reglerAlertes(carnet, { actif: suivant.actif, seuil: suivant.seuil });
    } catch (erreur: unknown) {
      console.error('Alertes non réglées', erreurPourJournal(erreur));
    } finally {
      budgetModifie();
    }
  };

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: espace.espace6,
          paddingBottom: espace.espace8 + marge + insets.bottom,
          gap: espace.espace4,
        }}>
        <EnteteRetour titre={t('alertes.titre')} sousTitre={t('alertes.intro')} italique />

        <ListGroup titre={t('alertes.enveloppes')}>
          <ListItem
            icone="bell"
            titre={t('alertes.prevenir')}
            sousTitre={t('alertes.prevenirAide')}
            droite={<Switch label={t('alertes.prevenir')} active={actif} onChange={(valeur) => void regler({ actif: valeur, seuil })} />}
          />
        </ListGroup>

        <View pointerEvents={actif ? 'auto' : 'none'} style={{ gap: espace.espace3, opacity: actif ? 1 : 0.5 }}>
          <SegmentedControl
            label={t('alertes.seuil')}
            options={SEUILS_ALERTE.map((s) => ({ id: String(s), label: t('alertes.pourcent', { valeur: s }) }))}
            valeur={String(seuil)}
            onChange={(id) => void regler({ actif, seuil: Number(id) })}
          />
          <Text maxFontSizeMultiplier={echelleMax.courant} style={[corps14, { color: couleurs.encre2 }]}>
            {t('alertes.explication')}
          </Text>
        </View>

        <Banner ton="info" icone="info">
          {t('alertes.dansApp')}
        </Banner>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
});
