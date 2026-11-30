import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { copieAutomatique, useEtatCopies } from '@/features/budget/copiesAutoBase';
import { listerCopies } from '@/features/budget/copiesAutoDossier';
import type { Copie } from '@/features/budget/copiesAuto';
import { reinitialiserBudget } from '@/features/budget/db';
import { libelleCycleCopie, libelleDateCopie, libelleTailleCopie } from '@/features/budget/libellesCopies';
import { versCsv } from '@/features/budget/exportCsv';
import {
  choisirSauvegarde,
  MOT_DE_PASSE_MIN,
  MotDePasseIncorrect,
  partagerCsv,
  restaurer,
  sauvegarder,
  SauvegardeIncompatible,
} from '@/features/budget/sauvegarde';
import { annulerRappelZakat } from '@/features/budget/rappelZakat';
import { budgetModifie, depotBudget, oublierDepot } from '@/features/budget/useBudget';
import { authentifier } from '@/features/budget/verrou';
import { useReglages } from '@/stores/reglages';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import { Banner } from '@/ui/Banner';
import { BottomSheet } from '@/ui/BottomSheet';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { ListGroup } from '@/ui/ListGroup';
import { ListItem } from '@/ui/ListItem';
import { Switch } from '@/ui/Switch';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { TopBar } from '@/ui/TopBar';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { erreurPourJournal } from '@/lib/nomErreur';

type Feuille = { mode: 'sauvegarde' } | { mode: 'restauration'; uri: string; nom: string } | null;
type Erreur = 'motDePasse' | 'incompatible' | 'generale' | null;

/**
 * Export CSV des opérations, sauvegarde chiffrée par mot de passe et restauration du budget.
 * Accessible aussi avant le premier budget : c'est ainsi qu'on retrouve son budget sur un nouveau téléphone.
 */
export default function EcranSauvegarde() {
  const { t, i18n } = useTranslation();
  const { couleurs, espace, rayon, typographie } = useTheme();
  const marge = useMargeBasse();
  const { afficher } = useToast();
  const verrouActif = useReglages((s) => s.verrouBudget);
  const copieAuto = useReglages((s) => s.copieAuto);
  const definirCopieAuto = useReglages((s) => s.definirCopieAuto);
  const { echec: echecCopie, enCours: copieEnCours } = useEtatCopies();
  const [copies, setCopies] = useState<Copie[]>([]);
  const [debutCycle, setDebutCycle] = useState<string | null>(null);

  const relireCopies = useCallback(() => {
    try {
      setCopies(listerCopies());
    } catch (e: unknown) {
      console.warn('Copies non listées', e instanceof Error ? e.name : typeof e);
    }
  }, []);
  // La liste se relit à chaque retour sur l'écran et dès qu'une copie vient d'être faite.
  useFocusEffect(
    useCallback(() => {
      relireCopies();
      depotBudget()
        .then(async (depot) => {
          const carnet = await depot.carnetActif();
          if (carnet) setDebutCycle((await depot.mois(carnet)).cycle.debut);
        })
        .catch((e: unknown) => console.warn('Cycle non lu', e instanceof Error ? e.name : typeof e));
    }, [relireCopies]),
  );
  // Une copie vient de se terminer (celle de la semaine, ou « Réessayer maintenant ») : la liste se relit.
  useEffect(
    () =>
      useEtatCopies.subscribe((etat, avant) => {
        if (avant.enCours && !etat.enCours) relireCopies();
      }),
    [relireCopies],
  );
  const [feuille, setFeuille] = useState<Feuille>(null);
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<Erreur>(null);
  const [effacer, setEffacer] = useState(false);

  /** Avec le verrou du budget actif, chaque action redemande l'empreinte ou le code du téléphone. */
  const autorise = async () => !verrouActif || (await authentifier(t('sauvegarde.authentification')));

  const ouvrir = (f: Feuille) => {
    setMotDePasse('');
    setConfirmation('');
    setErreur(null);
    setFeuille(f);
  };

  const exporter = async () => {
    if (envoi || !(await autorise())) return;
    setEnvoi(true);
    try {
      const depot = await depotBudget();
      const carnet = await depot.carnetActif();
      if (!carnet) {
        afficher({ texte: t('sauvegarde.rienAExporter'), icone: 'info' });
        return;
      }
      const lignes = await depot.operationsExport(carnet);
      const devise = carnet.devise;
      const csv = versCsv(
        lignes,
        devise,
        devise.personnelle ? devise.symbole : devise.code,
        {
          date: t('sauvegarde.colonnes.date'),
          type: t('sauvegarde.colonnes.type'),
          enveloppe: t('sauvegarde.colonnes.enveloppe'),
          compte: t('sauvegarde.colonnes.compte'),
          compteDestination: t('sauvegarde.colonnes.compteDestination'),
          objectif: t('sauvegarde.colonnes.objectif'),
          montant: t('sauvegarde.colonnes.montant'),
          devise: t('sauvegarde.colonnes.devise'),
          note: t('sauvegarde.colonnes.note'),
        },
        (type) => t(`sauvegarde.types.${type}`),
      );
      await partagerCsv(csv, t('budget.exportCsv'));
    } catch (e: unknown) {
      console.error('Export CSV impossible', erreurPourJournal(e));
      afficher({ texte: t('etats.erreurTexte'), icone: 'alert' });
    } finally {
      setEnvoi(false);
    }
  };

  const choisir = async () => {
    if (envoi) return;
    try {
      const choix = await choisirSauvegarde();
      if (choix) ouvrir({ mode: 'restauration', ...choix });
    } catch (e: unknown) {
      console.error('Choix de la sauvegarde impossible', erreurPourJournal(e));
      afficher({ texte: t('etats.erreurTexte'), icone: 'alert' });
    }
  };

  const valider = async () => {
    if (!feuille || envoi || !(await autorise())) return;
    setEnvoi(true);
    setErreur(null);
    try {
      if (feuille.mode === 'sauvegarde') {
        await sauvegarder(motDePasse, t('budget.sauvegarde'));
        setFeuille(null);
      } else {
        await restaurer(feuille.uri, motDePasse);
        oublierDepot();
        setFeuille(null);
        budgetModifie();
        afficher({ texte: t('sauvegarde.restauree'), icone: 'check' });
        router.replace('/budget');
      }
    } catch (e: unknown) {
      if (e instanceof MotDePasseIncorrect) setErreur('motDePasse');
      else if (e instanceof SauvegardeIncompatible) setErreur('incompatible');
      else {
        // Ni le message ni l'instruction SQL : ils pourraient contenir le mot de passe de la sauvegarde.
        console.error('Sauvegarde ou restauration impossible', e instanceof Error ? e.name : typeof e);
        setErreur('generale');
      }
    } finally {
      setEnvoi(false);
    }
  };

  const recommencer = async () => {
    setEffacer(false);
    if (envoi || !(await autorise())) return;
    setEnvoi(true);
    try {
      await reinitialiserBudget();
      // Le rappel de zakat appartenait à l'ancien budget ; s'il ne s'annule pas, le budget est tout de même effacé.
      await annulerRappelZakat().catch((e: unknown) => console.warn('Rappel de zakat non annulé', erreurPourJournal(e)));
      oublierDepot();
      budgetModifie();
      afficher({ texte: t('sauvegarde.recommencee'), icone: 'check' });
      router.replace('/budget');
    } catch (e: unknown) {
      console.error('Remise à zéro du budget impossible', erreurPourJournal(e));
      afficher({ texte: t('etats.erreurTexte'), icone: 'alert' });
    } finally {
      setEnvoi(false);
    }
  };

  const derniereCopie = copies.find((c) => c.genre === 'auto') ?? null;
  const reessayerCopie = async () => {
    if (copieEnCours || !(await autorise())) return;
    const resultat = await copieAutomatique(true);
    relireCopies();
    if (resultat === 'faite') afficher({ texte: t('sauvegarde.copies.titre'), icone: 'check' });
  };

  const motDePasseValide = motDePasse.length >= MOT_DE_PASSE_MIN;
  const pret = feuille?.mode === 'sauvegarde' ? motDePasseValide && confirmation === motDePasse : motDePasse.length > 0;
  const messageErreur =
    erreur === 'motDePasse'
      ? t('sauvegarde.motDePasseIncorrect')
      : erreur === 'incompatible'
        ? t('sauvegarde.incompatible')
        : erreur === 'generale'
          ? t('etats.erreurTexte')
          : null;

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <TopBar retour titre={t('sauvegarde.titre')} />
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: espace.espace6,
          paddingBottom: espace.espace8 + marge,
          gap: espace.espace5,
        }}>
        <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: couleurs.encre2 }]}>
          {t('sauvegarde.intro')}
        </Text>

        {echecCopie ? (
          <>
            <Banner ton="erreur" icone="alert" titre={t('sauvegarde.copies.echecTitre')}>
              {echecCopie === 'espace' ? t('sauvegarde.copies.echecEspace') : t('sauvegarde.copies.echecAutre')}
            </Banner>
            <Button pleineLargeur icone="reset" disabled={copieEnCours} onPress={() => void reessayerCopie()}>
              {t('sauvegarde.copies.reessayer')}
            </Button>
          </>
        ) : derniereCopie ? (
          <View
            style={[
              styles.carte,
              { gap: espace.espace1, padding: espace.espace4, borderRadius: rayon.rayonCarte, backgroundColor: couleurs.surface, borderColor: couleurs.ligne },
            ]}>
            <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.legende, styles.capitales, { color: couleurs.encre2 }]}>
              {t('sauvegarde.copies.derniere').toLocaleUpperCase()}
            </Text>
            <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.titre3, { color: couleurs.encre }]}>
              {libelleDateCopie(derniereCopie.date, t, i18n.language)}
            </Text>
            <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: couleurs.encre2 }]}>
              {t('sauvegarde.copies.chiffree')}
            </Text>
          </View>
        ) : null}

        <ListGroup titre={t('sauvegarde.copies.gardees', { count: copies.length })}>
          {copies.length === 0 ? (
            <ListItem icone="download" titre={t('sauvegarde.copies.aucune')} />
          ) : (
            copies.map((c) => {
              const cycle = libelleCycleCopie(c, debutCycle, t);
              const date = libelleDateCopie(c.date, t, i18n.language);
              return (
                <ListItem
                  key={c.nom}
                  icone="download"
                  titre={date}
                  sousTitre={[cycle, libelleTailleCopie(c.taille, t)].filter(Boolean).join(' · ')}
                  droite={
                    <Button
                      variant="discret"
                      accessibilityHint={t('sauvegarde.copies.restaurerNom', { date })}
                      onPress={() => router.push({ pathname: '/budget/restaurer', params: { copie: c.nom } })}>
                      {t('sauvegarde.copies.restaurer')}
                    </Button>
                  }
                />
              );
            })
          )}
        </ListGroup>
        <ListGroup>
          <ListItem
            icone="reset"
            titre={t('sauvegarde.copies.titre')}
            sousTitre={t('sauvegarde.copies.aide')}
            droite={<Switch label={t('sauvegarde.copies.titre')} active={copieAuto} onChange={definirCopieAuto} />}
          />
        </ListGroup>

        <ListGroup>
          <ListItem
            icone="lock"
            titre={t('budget.sauvegarde')}
            sousTitre={t('sauvegarde.sauvegarderAide')}
            onPress={() => ouvrir({ mode: 'sauvegarde' })}
          />
          <ListItem
            icone="reset"
            titre={t('sauvegarde.restaurer')}
            sousTitre={t('sauvegarde.restaurerAide')}
            onPress={choisir}
          />
          <ListItem
            icone="download"
            titre={t('budget.exportCsv')}
            sousTitre={t('budget.exportCsvAvertissement')}
            onPress={exporter}
          />
        </ListGroup>
        <Banner ton="info" icone="info">
          {t('sauvegarde.copies.bandeau')}
        </Banner>
        <ListGroup>
          <ListItem
            icone="trash"
            danger
            titre={t('sauvegarde.recommencer')}
            sousTitre={t('sauvegarde.recommencerAide')}
            onPress={() => setEffacer(true)}
          />
        </ListGroup>
      </ScrollView>

      <Dialog
        ouvert={effacer}
        danger
        icone="trash"
        titre={t('sauvegarde.recommencerTitre')}
        confirmer={t('sauvegarde.recommencerConfirmer')}
        onAnnuler={() => setEffacer(false)}
        onConfirmer={() => void recommencer()}>
        {t('sauvegarde.recommencerTexte')}
      </Dialog>

      <BottomSheet
        ouvert={feuille !== null}
        titre={feuille?.mode === 'restauration' ? t('sauvegarde.restaurer') : t('budget.sauvegarde')}
        onFermer={() => setFeuille(null)}>
        {feuille?.mode === 'restauration' ? (
          <Banner ton="attention" icone="alert">
            {t('sauvegarde.restaurerAvertissement', { fichier: feuille.nom })}
          </Banner>
        ) : (
          <Banner ton="info">{t('sauvegarde.motDePasseAvertissement')}</Banner>
        )}
        <TextField
          label={t('budget.sauvegardeMotDePasse')}
          valeur={motDePasse}
          onChange={setMotDePasse}
          secret
          aide={feuille?.mode === 'sauvegarde' ? t('sauvegarde.motDePasseAide', { min: MOT_DE_PASSE_MIN }) : undefined}
        />
        {feuille?.mode === 'sauvegarde' ? (
          <TextField
            label={t('sauvegarde.confirmation')}
            valeur={confirmation}
            onChange={setConfirmation}
            secret
            erreur={confirmation !== '' && confirmation !== motDePasse ? t('sauvegarde.differents') : undefined}
          />
        ) : null}
        {messageErreur ? <Banner ton="erreur">{messageErreur}</Banner> : null}
        <Button
          pleineLargeur
          variant={feuille?.mode === 'restauration' ? 'danger' : 'principal'}
          disabled={!pret || envoi}
          onPress={valider}>
          {feuille?.mode === 'restauration' ? t('sauvegarde.remplacer') : t('sauvegarde.sauvegarder')}
        </Button>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  carte: { borderWidth: 1 },
  capitales: { fontFamily: 'SourceSans3_600SemiBold', letterSpacing: 0.72 },
});
