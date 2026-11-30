import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { SaisieInvalide } from '@/features/budget/depot';
import { lireSaisieDate, versSaisieDate } from '@/features/budget/dettes';
import { EcranBudgetIncomplet } from '@/features/budget/EcranBudgetIncomplet';
import { NOM_ECHEANCE_MAX, REPETITIONS, repetitionValide, type Repetition } from '@/features/budget/echeances';
import { budgetModifie, useBudget } from '@/features/budget/useBudget';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { useParametre } from '@/hooks/useParametre';
import { versMinimes, versSaisie } from '@/lib/montant';
import { useTheme } from '@/theme/useTheme';
import { Banner } from '@/ui/Banner';
import { BottomSheet } from '@/ui/BottomSheet';
import { Button } from '@/ui/Button';
import { CalendrierDate } from '@/ui/CalendrierDate';
import { Dialog } from '@/ui/Dialog';
import { EnteteRetour } from '@/ui/EnteteRetour';
import { EvitementClavier } from '@/ui/EvitementClavier';
import { ListGroup } from '@/ui/ListGroup';
import { ListItem } from '@/ui/ListItem';
import { RadioGroup } from '@/ui/RadioGroup';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { erreurPourJournal } from '@/lib/nomErreur';

/** Planche « Budget · nouvelle échéance » : nom, montant, prochaine date, répétition, enveloppe et compte. `?id=` la corrige. */
export default function Echeance() {
  const { t } = useTranslation();
  const { couleurs, espace } = useTheme();
  const marge = useMargeBasse();
  const { afficher } = useToast();
  const id = useParametre('id');
  const etat = useBudget(async (depot, carnet) => ({
    echeance: id ? await depot.echeance(carnet, id) : null,
    enveloppes: (await depot.mois(carnet)).enveloppes.map((e) => ({ id: e.id, nom: e.nom })),
    comptes: await depot.comptes(carnet.id),
  }), id);
  // null tant que l'utilisateur n'a rien touché : le formulaire montre alors l'échéance enregistrée.
  const [nom, setNom] = useState<string | null>(null);
  const [montant, setMontant] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [repetition, setRepetition] = useState<Repetition | null>(null);
  const [enveloppeId, setEnveloppeId] = useState<string | null | undefined>(undefined);
  const [compteId, setCompteId] = useState<string | null | undefined>(undefined);
  const [feuille, setFeuille] = useState<'enveloppe' | 'compte' | null>(null);
  const [suppression, setSuppression] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);

  const titre = id ? t('avenir.modifier') : t('avenir.nouvelle');
  if (etat.etat !== 'pret' || (id && etat.donnees.echeance === null)) {
    return <EcranBudgetIncomplet titre={titre} etat={etat} introuvable={t('avenir.introuvable')} />;
  }

  const { carnet, depot } = etat;
  const { echeance, enveloppes, comptes } = etat.donnees;
  const devise = carnet.devise;
  const valNom = nom ?? echeance?.nom ?? '';
  const valMontant = montant ?? (echeance ? (versSaisie(echeance.montant, devise) ?? '') : '');
  const valDate = date ?? (echeance ? versSaisieDate(echeance.jour) : '');
  const valRepetition = repetition ?? echeance?.repetition ?? 'jamais';
  const valEnveloppe = enveloppeId !== undefined ? enveloppeId : (echeance?.enveloppeId ?? null);
  // Une nouvelle échéance part sur le premier compte (Espèces) : un seul geste de moins.
  const valCompte = compteId !== undefined ? compteId : echeance ? echeance.compteId : (comptes[0]?.id ?? null);
  const nomEnveloppe = enveloppes.find((e) => e.id === valEnveloppe)?.nom ?? t('avenir.aucune');
  const nomCompte = comptes.find((c) => c.id === valCompte)?.nom ?? t('avenir.aucun');

  const minimes = versMinimes(valMontant, devise);
  const jour = lireSaisieDate(valDate);
  const nomOk = valNom.trim().length >= 1 && valNom.trim().length <= NOM_ECHEANCE_MAX;
  const montantOk = minimes !== null && minimes > 0;
  const valide = nomOk && montantOk && jour !== null;

  const enregistrer = async () => {
    if (!valide || minimes === null || jour === null) return;
    setEnvoi(true);
    setEchec(null);
    const saisie = {
      nom: valNom,
      montant: minimes,
      jour,
      repetition: valRepetition,
      enveloppeId: valEnveloppe,
      compteId: valCompte,
    };
    try {
      if (echeance) await depot.modifierEcheance(carnet, echeance.id, saisie);
      else await depot.ajouterEcheance(carnet, saisie);
      budgetModifie();
      afficher({ texte: t('avenir.enregistree'), icone: 'check' });
      router.back();
    } catch (erreur: unknown) {
      if (!(erreur instanceof SaisieInvalide)) console.error('Échéance non enregistrée', erreurPourJournal(erreur));
      setEchec(t('etats.erreurTexte'));
      setEnvoi(false);
    }
  };

  const supprimer = async () => {
    if (!echeance) return;
    setSuppression(false);
    try {
      await depot.supprimerEcheance(carnet, echeance.id);
      budgetModifie();
      afficher({ texte: t('avenir.supprimee'), icone: 'trash' });
      router.back();
    } catch (erreur: unknown) {
      console.error('Échéance non supprimée', erreurPourJournal(erreur));
      setEchec(t('etats.erreurTexte'));
    }
  };

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <EvitementClavier style={styles.ecran}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: espace.espace6,
            paddingBottom: espace.espace4 + marge,
            gap: espace.espace4,
          }}>
          <EnteteRetour titre={titre} sousTitre={t('avenir.introForm')} italique />
          <TextField
            label={t('avenir.nom')}
            placeholder={t('avenir.nomPlaceholder')}
            valeur={valNom}
            onChange={setNom}
            maxLength={NOM_ECHEANCE_MAX}
            erreur={nom !== null && !nomOk ? t('budget.nomInvalide') : undefined}
          />
          <TextField
            label={t('avenir.montant')}
            valeur={valMontant}
            onChange={setMontant}
            clavier={devise.decimales > 0 ? 'decimal-pad' : 'number-pad'}
            suffixe={devise.symbole}
            placeholder="0"
            erreur={montant !== null && !montantOk ? t('budget.montantInvalide') : undefined}
          />
          <CalendrierDate
            label={t('avenir.date')}
            placeholder={t('avenir.datePlaceholder')}
            valeur={valDate}
            onChange={setDate}
            erreur={date !== null && jour === null ? t('avenir.dateInvalide') : undefined}
          />
          <SegmentedControl
            label={t('avenir.repeter')}
            options={REPETITIONS.map((r) => ({ id: r, label: t(`avenir.repetition.${r}`) }))}
            valeur={valRepetition}
            onChange={(choix) => {
              if (repetitionValide(choix)) setRepetition(choix);
            }}
          />
          <ListGroup>
            <ListItem icone="wallet" titre={t('avenir.enveloppe')} valeur={nomEnveloppe} fin="chevron" onPress={() => setFeuille('enveloppe')} />
            <ListItem icone="user" titre={t('avenir.compte')} valeur={nomCompte} fin="chevron" onPress={() => setFeuille('compte')} />
          </ListGroup>
          {echec ? <Banner ton="erreur">{echec}</Banner> : null}
          {echeance ? (
            <Button variant="danger" icone="trash" pleineLargeur onPress={() => setSuppression(true)}>
              {t('avenir.supprimer')}
            </Button>
          ) : null}
          <View style={styles.espace} />
          <Button grand pleineLargeur disabled={!valide || envoi} onPress={() => void enregistrer()}>
            {t('commun.enregistrer')}
          </Button>
        </ScrollView>
      </EvitementClavier>

      <BottomSheet
        ouvert={feuille !== null}
        titre={feuille === 'compte' ? t('avenir.choisirCompte') : t('avenir.choisirEnveloppe')}
        onFermer={() => setFeuille(null)}>
        {feuille === 'compte' ? (
          <RadioGroup
            label={t('avenir.compte')}
            encadre={false}
            options={[{ id: '', label: t('avenir.aucun') }, ...comptes.map((c) => ({ id: c.id, label: c.nom }))]}
            valeur={valCompte ?? ''}
            onChange={(choix) => {
              setCompteId(choix === '' ? null : choix);
              setFeuille(null);
            }}
          />
        ) : (
          <RadioGroup
            label={t('avenir.enveloppe')}
            encadre={false}
            options={[{ id: '', label: t('avenir.aucune') }, ...enveloppes.map((e) => ({ id: e.id, label: e.nom }))]}
            valeur={valEnveloppe ?? ''}
            onChange={(choix) => {
              setEnveloppeId(choix === '' ? null : choix);
              setFeuille(null);
            }}
          />
        )}
      </BottomSheet>

      <Dialog
        ouvert={suppression}
        danger
        icone="trash"
        titre={t('avenir.supprimerTitre')}
        confirmer={t('commun.supprimer')}
        onAnnuler={() => setSuppression(false)}
        onConfirmer={() => void supprimer()}>
        {t('avenir.supprimerTexte', { nom: valNom })}
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  espace: { flex: 1 },
});
