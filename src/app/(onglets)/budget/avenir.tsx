import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Echeance, ResultatPaiement } from '@/features/budget/depot';
import { EcranBudgetIncomplet } from '@/features/budget/EcranBudgetIncomplet';
import { etatEcheance, grouperEcheances, type PeriodeEcheance } from '@/features/budget/echeances';
import { budgetModifie, useBudget } from '@/features/budget/useBudget';
import { useFormatMontant } from '@/features/budget/verrou';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { cleJour, formatJourCle } from '@/lib/dates';
import { interlignes, tailles } from '@/theme/tokens.generated';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import { Banner } from '@/ui/Banner';
import { BottomSheet } from '@/ui/BottomSheet';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { EnteteRetour } from '@/ui/EnteteRetour';
import { ListGroup } from '@/ui/ListGroup';
import { ListItem } from '@/ui/ListItem';
import { RadioGroup } from '@/ui/RadioGroup';
import { useToast } from '@/ui/Toast';
import { erreurPourJournal } from '@/lib/nomErreur';

const TITRES: Record<PeriodeEcheance, 'avenir.enRetard' | 'avenir.semaine' | 'avenir.plusTard'> = {
  enRetard: 'avenir.enRetard',
  semaine: 'avenir.semaine',
  plusTard: 'avenir.plusTard',
};

type Paiement = { id: string; resultat: ResultatPaiement };

/** Planches « Budget · à venir » : ce qui tombe bientôt, « Marquer payée », puis l'écran « payée » avec son annulation. */
export default function AVenir() {
  const { t, i18n } = useTranslation();
  const formatMontant = useFormatMontant();
  const { couleurs, espace, rayon, typographie } = useTheme();
  const insets = useSafeAreaInsets();
  const marge = useMargeBasse();
  const { afficher } = useToast();
  const etat = useBudget(async (depot, carnet) => ({
    echeances: await depot.echeances(carnet),
    enveloppes: (await depot.mois(carnet)).enveloppes.map((e) => ({ id: e.id, nom: e.nom })),
  }));
  // Échéance à payer qui n'a pas d'enveloppe : on demande dans quelle enveloppe compter la dépense.
  const [achoisir, setAChoisir] = useState<Echeance | null>(null);
  const [paiement, setPaiement] = useState<Paiement | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState(false);

  if (etat.etat !== 'pret') return <EcranBudgetIncomplet titre={t('avenir.titre')} etat={etat} />;

  const { carnet, depot } = etat;
  const { echeances, enveloppes } = etat.donnees;
  const devise = carnet.devise;
  const f = (m: number) => formatMontant(m, devise);
  const aujourdhui = cleJour(new Date());
  const corps14 = { ...typographie.corps, fontSize: tailles.t14, lineHeight: interlignes.l20 };

  const payer = async (e: Echeance, enveloppeId?: string) => {
    if (envoi) return;
    setEnvoi(true);
    setEchec(false);
    try {
      const resultat = await depot.payerEcheance(carnet, e.id, enveloppeId);
      setAChoisir(null);
      setPaiement({ id: e.id, resultat });
      budgetModifie();
    } catch (erreur: unknown) {
      console.error('Échéance non payée', erreurPourJournal(erreur));
      setEchec(true);
    } finally {
      setEnvoi(false);
    }
  };

  const annuler = async () => {
    if (!paiement || envoi) return;
    setEnvoi(true);
    try {
      await depot.annulerPaiement(carnet, paiement.id);
      budgetModifie();
      afficher({ texte: t('avenir.paiementAnnule'), icone: 'check' });
      setPaiement(null);
    } catch (erreur: unknown) {
      console.error('Paiement non annulé', erreurPourJournal(erreur));
      setEchec(true);
    } finally {
      setEnvoi(false);
    }
  };

  const delai = (e: Echeance) => {
    const s = etatEcheance(e.jour, aujourdhui);
    if (s.type === 'enRetard') return t('avenir.retard', { count: s.jours });
    if (s.type === 'aujourdhui') return t('avenir.aujourdhui');
    return t('avenir.dans', { count: s.jours });
  };

  const contenu = { paddingHorizontal: espace.espace6, gap: espace.espace4 };

  // Écran « payée » : le bandeau, ce qui a changé, et l'annulation tant qu'on reste ici.
  if (paiement) {
    const { resultat } = paiement;
    return (
      <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
        <ScrollView contentContainerStyle={[contenu, { paddingBottom: espace.espace4 + marge + insets.bottom }]}>
          <EnteteRetour
            titre={t('avenir.titre')}
            sousTitre={t('avenir.payeeSousTitre', { nom: resultat.nom })}
            italique
            onRetour={() => setPaiement(null)}
          />
          <Banner ton="succes" icone="check" titre={t('avenir.payeeTitre', { nom: resultat.nom })}>
            {resultat.prochaine
              ? t('avenir.payeeTexte', {
                  montant: f(resultat.montant),
                  enveloppe: resultat.enveloppe,
                  date: formatJourCle(resultat.prochaine, i18n.language),
                })
              : t('avenir.payeeTexteSans', { montant: f(resultat.montant), enveloppe: resultat.enveloppe })}
          </Banner>
          <ListGroup titre={t('avenir.changements')}>
            <ListItem
              icone="wallet"
              titre={resultat.enveloppe}
              sousTitre={t('avenir.enveloppe')}
              valeur={`− ${f(resultat.montant)}`}
            />
            {resultat.prochaine ? (
              <ListItem
                icone="calendar"
                titre={resultat.nom}
                sousTitre={t('avenir.prochaine')}
                valeur={formatJourCle(resultat.prochaine, i18n.language)}
              />
            ) : null}
          </ListGroup>
          <Button variant="secondaire" icone="reset" pleineLargeur disabled={envoi} onPress={() => void annuler()}>
            {t('avenir.annulerPaiement')}
          </Button>
          <Text maxFontSizeMultiplier={echelleMax.courant} style={[corps14, { color: couleurs.encre2 }]}>
            {t('avenir.annulerAide')}
          </Text>
          {echec ? <Banner ton="erreur">{t('etats.erreurTexte')}</Banner> : null}
          <Button pleineLargeur onPress={() => setPaiement(null)}>
            {t('avenir.retour')}
          </Button>
        </ScrollView>
      </View>
    );
  }

  const groupes = grouperEcheances(echeances, aujourdhui);

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <ScrollView contentContainerStyle={[contenu, { paddingBottom: espace.espace4 + marge + insets.bottom, flexGrow: 1 }]}>
        <EnteteRetour titre={t('avenir.titre')} sousTitre={t('avenir.intro')} italique />

        {echeances.length === 0 ? (
          <EmptyState icone="calendar" titre={t('avenir.videTitre')} lang={i18n.language} texte={t('avenir.videTexte')} />
        ) : (
          <>
            {groupes.map((g) => (
              <View key={g.periode} style={{ gap: espace.espace3 }}>
                <View style={[styles.titreGroupe, { gap: espace.espace3 }]}>
                  <Text accessibilityRole="header" maxFontSizeMultiplier={echelleMax.courant} style={[typographie.titre3, styles.titreTexte, { color: couleurs.encre }]}>
                    {t(TITRES[g.periode])}
                  </Text>
                  {g.periode !== 'plusTard' ? (
                    <Text maxFontSizeMultiplier={echelleMax.courant} style={[corps14, { color: couleurs.encre2, fontVariant: ['tabular-nums'] }]}>
                      {f(g.total)}
                    </Text>
                  ) : null}
                </View>
                {g.echeances.map((e) => {
                  const detail = [
                    delai(e),
                    formatJourCle(e.jour, i18n.language),
                    e.repetition !== 'jamais' ? t(`avenir.repetitionCourte.${e.repetition}`) : e.compte,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <View
                      key={e.id}
                      style={[
                        styles.carte,
                        {
                          gap: espace.espace3,
                          padding: espace.espace4,
                          borderRadius: rayon.rayonCarte,
                          backgroundColor: couleurs.surface,
                          borderColor: couleurs.ligne,
                        },
                      ]}>
                      {/* Toucher la ligne ouvre la correction de l'échéance. */}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${e.nom}, ${f(e.montant)}, ${detail}`}
                        accessibilityHint={t('avenir.modifier')}
                        onPress={() => router.push({ pathname: '/budget/echeance', params: { id: e.id } })}
                        style={[styles.ligne, { gap: espace.espace3 }]}>
                        <View style={styles.texteLigne}>
                          <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, styles.gras, { color: couleurs.encre }]}>
                            {e.nom}
                          </Text>
                          <Text maxFontSizeMultiplier={echelleMax.courant} style={[corps14, { color: couleurs.encre2 }]}>
                            {detail}
                          </Text>
                        </View>
                        <Text
                          maxFontSizeMultiplier={echelleMax.courant}
                          style={[typographie.corps, styles.gras, { color: couleurs.encre, fontVariant: ['tabular-nums'] }]}>
                          {f(e.montant)}
                        </Text>
                      </Pressable>
                      <Button
                        variant="secondaire"
                        icone="check"
                        pleineLargeur
                        disabled={envoi}
                        accessibilityHint={t('avenir.marquerPayeeNom', { nom: e.nom })}
                        onPress={() => (e.enveloppeId ? void payer(e) : setAChoisir(e))}>
                        {t('avenir.marquerPayee')}
                      </Button>
                    </View>
                  );
                })}
              </View>
            ))}
            <Text maxFontSizeMultiplier={echelleMax.courant} style={[corps14, { color: couleurs.encre2 }]}>
              {t('avenir.aucunRappel')}
            </Text>
          </>
        )}
        {echec ? <Banner ton="erreur">{t('etats.erreurTexte')}</Banner> : null}
        <View style={styles.espace} />
        <Button icone="plus" pleineLargeur onPress={() => router.push('/budget/echeance')}>
          {t('avenir.nouvelle')}
        </Button>
      </ScrollView>

      <BottomSheet ouvert={achoisir !== null} titre={t('avenir.choisirEnveloppe')} onFermer={() => setAChoisir(null)}>
        {achoisir ? (
          <>
            <RadioGroup
              label={t('avenir.enveloppeAPayer', { nom: achoisir.nom })}
              encadre={false}
              options={enveloppes.map((e) => ({ id: e.id, label: e.nom }))}
              valeur={null}
              onChange={(id) => void payer(achoisir, id)}
            />
            {echec ? <Banner ton="erreur">{t('etats.erreurTexte')}</Banner> : null}
          </>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  espace: { flex: 1 },
  titreGroupe: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  titreTexte: { flex: 1 },
  carte: { borderWidth: 1 },
  ligne: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  texteLigne: { flex: 1 },
  gras: { fontFamily: 'SourceSans3_600SemiBold' },
});
