// « À venir » : échéances (loyer, factures, abonnements). Payer une échéance crée une dépense puis avance la date.
// Tout reste dans budget.db, sur le téléphone ; aucun rappel n'est planifié.
import { NOM_ECHEANCE_MAX, prochaineDate, repetitionValide, type Repetition } from './echeances.ts';
import type { Jour } from './cycle.ts';
import type { Carnet } from './depot.ts';
import { jourValide, montantValide, SaisieInvalide, type Contexte } from './depotCommun.ts';

export type Echeance = {
  id: string;
  nom: string;
  montant: number;
  jour: Jour;
  repetition: Repetition;
  enveloppeId: string | null;
  enveloppe: string | null;
  icone: string | null;
  compteId: string | null;
  compte: string | null;
  /** Un paiement vient d'être fait : il peut encore être annulé. */
  annulable: boolean;
};

export type NouvelleEcheance = {
  nom: string;
  montant: number;
  jour: Jour;
  repetition: Repetition;
  enveloppeId: string | null;
  compteId: string | null;
};

export type ResultatPaiement = {
  nom: string;
  montant: number;
  enveloppe: string;
  /** Prochaine date de l'échéance ; null si elle ne se répète pas (elle quitte la liste). */
  prochaine: Jour | null;
};

type Ligne = {
  id: string;
  nom: string;
  montant: number;
  jour: string;
  jour_du_mois: number;
  repetition: string;
  enveloppe_id: string | null;
  enveloppe: string | null;
  icone: string | null;
  compte_id: string | null;
  compte: string | null;
  jour_precedent: string | null;
  derniere_operation_id: string | null;
};

const SELECTION = `SELECT x.id, x.nom, x.montant, x.jour, x.jour_du_mois, x.repetition, x.enveloppe_id,
       e.nom AS enveloppe, e.icone AS icone, x.compte_id, c.nom AS compte, x.jour_precedent, x.derniere_operation_id
  FROM echeances x
  LEFT JOIN enveloppes e ON e.id = x.enveloppe_id
  LEFT JOIN comptes c ON c.id = x.compte_id`;

const versEcheance = (l: Ligne): Echeance => ({
  id: l.id,
  nom: l.nom,
  montant: l.montant,
  jour: l.jour,
  repetition: repetitionValide(l.repetition) ? l.repetition : 'jamais',
  enveloppeId: l.enveloppe_id,
  enveloppe: l.enveloppe,
  icone: l.icone,
  compteId: l.compte_id,
  compte: l.compte,
  annulable: l.derniere_operation_id !== null,
});

export function methodesEcheances({ sql, outils, cycleCourant }: Contexte) {
  /** Valide une saisie et renvoie les valeurs prêtes à écrire. */
  async function verifier(carnet: Carnet, e: NouvelleEcheance) {
    const nom = e.nom.trim();
    if (nom.length < 1 || nom.length > NOM_ECHEANCE_MAX) throw new SaisieInvalide('nomInvalide');
    if (!montantValide(e.montant)) throw new SaisieInvalide('montantInvalide');
    if (!jourValide(e.jour)) throw new SaisieInvalide('dateInvalide');
    if (!repetitionValide(e.repetition)) throw new SaisieInvalide('repetitionInvalide');
    if (e.enveloppeId !== null) {
      const env = await sql.premier<{ id: string }>(
        'SELECT id FROM enveloppes WHERE id = ? AND carnet_id = ? AND archivee = 0',
        e.enveloppeId,
        carnet.id,
      );
      if (!env) throw new SaisieInvalide('enveloppeInconnue');
    }
    if (e.compteId !== null) {
      const compte = await sql.premier<{ id: string }>(
        'SELECT id FROM comptes WHERE id = ? AND carnet_id = ?',
        e.compteId,
        carnet.id,
      );
      if (!compte) throw new SaisieInvalide('compteInconnu');
    }
    return { ...e, nom, jourDuMois: Number(e.jour.slice(8, 10)) };
  }

  async function lire(carnet: Carnet, id: string): Promise<Ligne> {
    const ligne = await sql.premier<Ligne>(
      `${SELECTION} WHERE x.id = ? AND x.carnet_id = ? AND x.archivee = 0`,
      id,
      carnet.id,
    );
    if (!ligne) throw new SaisieInvalide('echeanceInconnue');
    return ligne;
  }

  return {
    /** Les échéances à venir (non archivées), la plus proche d'abord. */
    async echeances(carnet: Carnet): Promise<Echeance[]> {
      const lignes = await sql.tous<Ligne>(
        `${SELECTION} WHERE x.carnet_id = ? AND x.archivee = 0 ORDER BY x.jour, x.montant DESC, x.nom`,
        carnet.id,
      );
      return lignes.map(versEcheance);
    },

    /** Une échéance pour le formulaire ; null si elle n'existe plus. */
    async echeance(carnet: Carnet, id: string): Promise<Echeance | null> {
      const ligne = await sql.premier<Ligne>(
        `${SELECTION} WHERE x.id = ? AND x.carnet_id = ? AND x.archivee = 0`,
        id,
        carnet.id,
      );
      return ligne ? versEcheance(ligne) : null;
    },

    async ajouterEcheance(carnet: Carnet, e: NouvelleEcheance): Promise<string> {
      const v = await verifier(carnet, e);
      const id = outils.nouvelId();
      await sql.executer(
        `INSERT INTO echeances (id, carnet_id, nom, montant, jour, jour_du_mois, repetition, enveloppe_id, compte_id, cree_le)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        carnet.id,
        v.nom,
        v.montant,
        v.jour,
        v.jourDuMois,
        v.repetition,
        v.enveloppeId,
        v.compteId,
        outils.horodatage(),
      );
      return id;
    },

    /** Modifie une échéance ; un paiement précédent ne peut plus être annulé après. */
    async modifierEcheance(carnet: Carnet, id: string, e: NouvelleEcheance): Promise<void> {
      await lire(carnet, id);
      const v = await verifier(carnet, e);
      await sql.executer(
        `UPDATE echeances SET nom = ?, montant = ?, jour = ?, jour_du_mois = ?, repetition = ?, enveloppe_id = ?, compte_id = ?,
                jour_precedent = NULL, derniere_operation_id = NULL
         WHERE id = ? AND carnet_id = ?`,
        v.nom,
        v.montant,
        v.jour,
        v.jourDuMois,
        v.repetition,
        v.enveloppeId,
        v.compteId,
        id,
        carnet.id,
      );
    },

    /** Supprime l'échéance ; les dépenses déjà payées restent dans l'historique. */
    async supprimerEcheance(carnet: Carnet, id: string): Promise<void> {
      await lire(carnet, id);
      await sql.executer('DELETE FROM echeances WHERE id = ? AND carnet_id = ?', id, carnet.id);
    },

    /**
     * Marque l'échéance payée : une dépense du jour (dans `enveloppeId`, sinon l'enveloppe de l'échéance) et la date
     * avance d'un cran ; sans répétition l'échéance est archivée. Tout ou rien. Une échéance en retard n'avance que
     * d'une période : chaque retard se paie à son tour.
     */
    async payerEcheance(carnet: Carnet, id: string, enveloppeId?: string): Promise<ResultatPaiement> {
      const e = await lire(carnet, id);
      const choisie = enveloppeId ?? e.enveloppe_id;
      if (choisie === null) throw new SaisieInvalide('enveloppeInconnue');
      const env = await sql.premier<{ id: string; nom: string }>(
        'SELECT id, nom FROM enveloppes WHERE id = ? AND carnet_id = ? AND archivee = 0',
        choisie,
        carnet.id,
      );
      if (!env) throw new SaisieInvalide('enveloppeInconnue');
      const cycle = await cycleCourant(carnet);
      const repetition = repetitionValide(e.repetition) ? e.repetition : 'jamais';
      const prochaine = prochaineDate(e.jour, repetition, e.jour_du_mois);
      const operationId = outils.nouvelId();
      await sql.transaction(async () => {
        await sql.executer(
          "INSERT INTO operations (id, carnet_id, cycle_id, type, montant, date, enveloppe_id, compte_id, note, cree_le) VALUES (?, ?, ?, 'depense', ?, ?, ?, ?, ?, ?)",
          operationId,
          carnet.id,
          cycle.id,
          e.montant,
          outils.aujourdhui(),
          env.id,
          e.compte_id,
          e.nom,
          outils.horodatage(),
        );
        await sql.executer(
          `UPDATE echeances SET jour = ?, archivee = ?, jour_precedent = ?, derniere_operation_id = ?
           WHERE id = ? AND carnet_id = ?`,
          prochaine ?? e.jour,
          prochaine === null ? 1 : 0,
          e.jour,
          operationId,
          id,
          carnet.id,
        );
      });
      return { nom: e.nom, montant: e.montant, enveloppe: env.nom, prochaine };
    },

    /** Défait le dernier paiement : la dépense disparaît et la date revient. Vaut aussi pour une échéance archivée. */
    async annulerPaiement(carnet: Carnet, id: string): Promise<void> {
      const ligne = await sql.premier<{ jour_precedent: string | null; derniere_operation_id: string | null }>(
        'SELECT jour_precedent, derniere_operation_id FROM echeances WHERE id = ? AND carnet_id = ?',
        id,
        carnet.id,
      );
      if (!ligne) throw new SaisieInvalide('echeanceInconnue');
      const operationId = ligne.derniere_operation_id;
      const jourPrecedent = ligne.jour_precedent;
      if (operationId === null || jourPrecedent === null) throw new SaisieInvalide('aucunPaiementAnnulable');
      await sql.transaction(async () => {
        await sql.executer('DELETE FROM operations WHERE id = ? AND carnet_id = ?', operationId, carnet.id);
        await sql.executer(
          `UPDATE echeances SET jour = ?, archivee = 0, jour_precedent = NULL, derniere_operation_id = NULL
           WHERE id = ? AND carnet_id = ?`,
          jourPrecedent,
          id,
          carnet.id,
        );
      });
    },
  };
}
