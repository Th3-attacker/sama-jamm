import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { restaurerCopie, lireCopie, type ContenuCopie } from '@/features/budget/copiesAutoBase';
import { lireNomCopie } from '@/features/budget/copiesAuto';
import { listerCopies } from '@/features/budget/copiesAutoDossier';
import { libelleCycleCopie, libelleDateCopie, libelleTailleCopie } from '@/features/budget/libellesCopies';
import { depotBudget, budgetModifie, oublierDepot } from '@/features/budget/useBudget';
import { authentifier } from '@/features/budget/verrou';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { useParametre } from '@/hooks/useParametre';
import { useReglages } from '@/stores/reglages';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import { Banner } from '@/ui/Banner';
import { Button } from '@/ui/Button';
import { EnteteRetour } from '@/ui/EnteteRetour';
import { useToast } from '@/ui/Toast';

type Lecture = { etat: 'chargement' } | { etat: 'introuvable' } | { etat: 'illisible' } | { etat: 'pret'; contenu: ContenuCopie };

/** Planche « Budget · restaurer une copie » : ce que la copie contient, l'avertissement, puis la restauration. */
export default function RestaurerCopie() {
  const { t, i18n } = useTranslation();
  const { couleurs, espace, rayon, typographie } = useTheme();
  const insets = useSafeAreaInsets();
  const marge = useMargeBasse();
  const { afficher } = useToast();
  const nom = useParametre('copie');
  const verrouActif = useReglages((s) => s.verrouBudget);
  const [debutCycle, setDebutCycle] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState(false);

  // Le dossier est lu une fois par copie demandée : un nom qui n'est pas celui d'une copie n'ouvre rien.
  const copie = useMemo(() => (lireNomCopie(nom) ? (listerCopies().find((c) => c.nom === nom) ?? null) : null), [nom]);

  const [lecture, setLecture] = useState<Lecture>(() => (copie ? { etat: 'chargement' } : { etat: 'introuvable' }));

  useEffect(() => {
    let actif = true;
    if (!copie) return;
    lireCopie(copie.nom)
      .then((contenu) => actif && setLecture({ etat: 'pret', contenu }))
      .catch((e: unknown) => {
        console.warn('Copie illisible', e instanceof Error ? e.name : typeof e);
        if (actif) setLecture({ etat: 'illisible' });
      });
    depotBudget()
      .then(async (depot) => {
        const carnet = await depot.carnetActif();
        if (carnet && actif) setDebutCycle((await depot.mois(carnet)).cycle.debut);
      })
      .catch((e: unknown) => console.warn('Cycle non lu', e instanceof Error ? e.name : typeof e));
    return () => {
      actif = false;
    };
  }, [copie]);

  const restaurer = async () => {
    if (!copie || envoi) return;
    if (verrouActif && !(await authentifier(t('sauvegarde.authentification')))) return;
    setEnvoi(true);
    setEchec(false);
    try {
      await restaurerCopie(copie.nom);
      oublierDepot();
      budgetModifie();
      afficher({ texte: t('sauvegarde.restauree'), icone: 'check' });
      router.replace('/budget');
    } catch (e: unknown) {
      console.error('Restauration de la copie impossible', e instanceof Error ? e.name : typeof e);
      setEchec(true);
      setEnvoi(false);
    }
  };

  const titre = t('sauvegarde.copie.titre');
  const sousTitre = copie ? t('sauvegarde.copie.sousTitre', { date: libelleDateCopie(copie.date, t, i18n.language) }) : undefined;
  const cycle = copie ? libelleCycleCopie(copie, debutCycle, t) : null;

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: espace.espace6, paddingBottom: espace.espace4, gap: espace.espace4, flexGrow: 1 }}>
        <EnteteRetour titre={titre} sousTitre={sousTitre} italique />
        {lecture.etat === 'introuvable' ? <Banner ton="erreur">{t('sauvegarde.copie.introuvable')}</Banner> : null}
        {lecture.etat === 'illisible' ? <Banner ton="erreur">{t('sauvegarde.copie.illisible')}</Banner> : null}
        {lecture.etat === 'pret' && copie ? (
          <>
            <Banner ton="attention" icone="alert" titre={t('sauvegarde.copie.avertTitre')}>
              {t('sauvegarde.copie.avert')}
            </Banner>
            <View
              style={[
                styles.carte,
                { gap: espace.espace1, padding: espace.espace4, borderRadius: rayon.rayonCarte, backgroundColor: couleurs.surface, borderColor: couleurs.ligne },
              ]}>
              <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.legende, styles.capitales, { color: couleurs.encre2 }]}>
                {t('sauvegarde.copie.contient').toLocaleUpperCase()}
              </Text>
              <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: couleurs.encre }]}>
                {[
                  cycle,
                  t('sauvegarde.copie.enveloppes', { count: lecture.contenu.enveloppes }),
                  t('sauvegarde.copie.operations', { count: lecture.contenu.operations }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: couleurs.encre2 }]}>
                {t('sauvegarde.copie.chiffreeTaille', { taille: libelleTailleCopie(copie.taille, t) })}
              </Text>
            </View>
          </>
        ) : null}
        {echec ? <Banner ton="erreur">{t('etats.erreurTexte')}</Banner> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: espace.espace6, paddingBottom: espace.espace4 + marge + insets.bottom, gap: espace.espace2 }}>
        <Button variant="danger" pleineLargeur disabled={lecture.etat !== 'pret' || envoi} onPress={() => void restaurer()}>
          {t('sauvegarde.copie.bouton')}
        </Button>
        <Button variant="discret" pleineLargeur onPress={() => router.back()}>
          {t('commun.annuler')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  carte: { borderWidth: 1 },
  capitales: { fontFamily: 'SourceSans3_600SemiBold', letterSpacing: 0.72 },
});
