/// <reference types="node" />
import assert from 'node:assert/strict';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { test } from 'node:test';

import { creerDepot, SaisieInvalide, type NouvelleEcheance, type Parametre, type Sql } from './depot.ts';
import { migrations } from './schema.ts';

function sqlEnMemoire(): Sql {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const m of migrations) db.exec(m);
  db.exec(`INSERT INTO devises VALUES ('MRU','Ouguiya','UM','apres',0,5,0);`);
  const p = (ps: Parametre[]) => ps as SQLInputValue[];
  return {
    tous: async <T>(r: string, ...ps: Parametre[]) => db.prepare(r).all(...p(ps)) as T[],
    premier: async <T>(r: string, ...ps: Parametre[]) => (db.prepare(r).get(...p(ps)) as T | undefined) ?? null,
    executer: async (r: string, ...ps: Parametre[]) => {
      db.prepare(r).run(...p(ps));
    },
    transaction: async (travail) => {
      db.exec('BEGIN');
      try {
        await travail();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

async function monde() {
  let n = 0;
  let jour = '2026-12-02';
  const depot = creerDepot(sqlEnMemoire(), {
    nouvelId: () => `id-${String(++n).padStart(4, '0')}`,
    aujourdhui: () => jour,
    horodatage: () => `${jour}T10:00:00Z`,
  });
  await depot.creerCarnet({
    nom: 'Foyer',
    deviseCode: 'MRU',
    jourPaie: 1,
    revenu: 100_000,
    nomCompte: 'Espèces',
    enveloppes: [
      { nom: 'Logement', icone: 'home', fixe: true, plafond: 50_000 },
      { nom: 'Courses', icone: 'cart', fixe: false, plafond: 10_000 },
    ],
  });
  const carnet = (await depot.carnetActif())!;
  const enveloppes = (await depot.mois(carnet)).enveloppes;
  const id = (nom: string) => enveloppes.find((e) => e.nom === nom)!.id;
  const [compte] = await depot.comptes(carnet.id);
  const modele = (surcharge: Partial<NouvelleEcheance> = {}): NouvelleEcheance => ({
    nom: 'Loyer',
    montant: 25_000,
    jour: '2026-12-08',
    repetition: 'mois',
    enveloppeId: id('Logement'),
    compteId: compte!.id,
    ...surcharge,
  });
  const depenseDe = async (enveloppe: string) =>
    (await depot.mois(carnet)).enveloppes.find((e) => e.nom === enveloppe)!.depense;
  return { depot, carnet, id, modele, depenseDe, allerAu: (j: string) => (jour = j) };
}

test("créer une échéance : elle apparaît avec son enveloppe et son compte, la plus proche d'abord", async () => {
  const { depot, carnet, modele } = await monde();
  await depot.ajouterEcheance(carnet, modele({ nom: 'Internet', montant: 6_000, jour: '2026-12-17' }));
  await depot.ajouterEcheance(carnet, modele());
  const liste = await depot.echeances(carnet);
  assert.deepEqual(
    liste.map((e) => [e.nom, e.jour, e.enveloppe, e.compte, e.repetition, e.annulable]),
    [
      ['Loyer', '2026-12-08', 'Logement', 'Espèces', 'mois', false],
      ['Internet', '2026-12-17', 'Logement', 'Espèces', 'mois', false],
    ],
  );
});

test('une saisie invalide est refusée et rien n’est écrit', async () => {
  const { depot, carnet, modele } = await monde();
  const refus = async (surcharge: Partial<NouvelleEcheance>, cle: string) =>
    assert.rejects(
      depot.ajouterEcheance(carnet, modele(surcharge)),
      (e: unknown) => e instanceof SaisieInvalide && e.cle === cle,
    );
  await refus({ nom: '   ' }, 'nomInvalide');
  await refus({ nom: 'x'.repeat(41) }, 'nomInvalide');
  await refus({ montant: 0 }, 'montantInvalide');
  await refus({ montant: 12.5 }, 'montantInvalide');
  await refus({ jour: '2026-02-30' }, 'dateInvalide');
  await refus({ enveloppeId: 'inconnue' }, 'enveloppeInconnue');
  await refus({ compteId: 'inconnu' }, 'compteInconnu');
  assert.deepEqual(await depot.echeances(carnet), []);
});

test("payer : la dépense est créée à la date du jour et la date avance d'un mois", async () => {
  const { depot, carnet, modele, depenseDe, allerAu } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele());
  allerAu('2026-12-07');
  const r = await depot.payerEcheance(carnet, id);
  assert.deepEqual(r, { nom: 'Loyer', montant: 25_000, enveloppe: 'Logement', prochaine: '2027-01-08' });
  assert.equal(await depenseDe('Logement'), 25_000);
  const [e] = await depot.echeances(carnet);
  assert.equal(e!.jour, '2027-01-08');
  assert.equal(e!.annulable, true);
  const historique = await depot.historique(carnet, 'depenses');
  assert.equal(historique.operations[0]!.note, 'Loyer');
  assert.equal(historique.operations[0]!.date, '2026-12-07');
});

test('payer une échéance sans répétition la fait quitter la liste', async () => {
  const { depot, carnet, modele } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele({ repetition: 'jamais' }));
  const r = await depot.payerEcheance(carnet, id);
  assert.equal(r.prochaine, null);
  assert.deepEqual(await depot.echeances(carnet), []);
});

test("le 31 revient au 31 après un mois court, même si l'échéance a été payée en février", async () => {
  const { depot, carnet, modele, allerAu } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele({ jour: '2027-01-31' }));
  allerAu('2027-01-31');
  await depot.payerEcheance(carnet, id);
  assert.equal((await depot.echeances(carnet))[0]!.jour, '2027-02-28');
  allerAu('2027-02-28');
  await depot.payerEcheance(carnet, id);
  assert.equal((await depot.echeances(carnet))[0]!.jour, '2027-03-31');
});

test("sans enveloppe, payer demande d'en choisir une ; avec une enveloppe choisie, ça passe", async () => {
  const { depot, carnet, modele, id, depenseDe } = await monde();
  const sans = await depot.ajouterEcheance(carnet, modele({ enveloppeId: null }));
  await assert.rejects(
    depot.payerEcheance(carnet, sans),
    (e: unknown) => e instanceof SaisieInvalide && e.cle === 'enveloppeInconnue',
  );
  assert.equal(await depenseDe('Courses'), 0);
  const r = await depot.payerEcheance(carnet, sans, id('Courses'));
  assert.equal(r.enveloppe, 'Courses');
  assert.equal(await depenseDe('Courses'), 25_000);
});

test('annuler le paiement : la dépense disparaît et la date revient ; une seule fois', async () => {
  const { depot, carnet, modele, depenseDe } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele());
  await depot.payerEcheance(carnet, id);
  await depot.annulerPaiement(carnet, id);
  assert.equal(await depenseDe('Logement'), 0);
  const [e] = await depot.echeances(carnet);
  assert.deepEqual([e!.jour, e!.annulable], ['2026-12-08', false]);
  await assert.rejects(
    depot.annulerPaiement(carnet, id),
    (x: unknown) => x instanceof SaisieInvalide && x.cle === 'aucunPaiementAnnulable',
  );
});

test("annuler le paiement d'une échéance sans répétition la remet dans la liste", async () => {
  const { depot, carnet, modele } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele({ repetition: 'jamais' }));
  await depot.payerEcheance(carnet, id);
  assert.deepEqual(await depot.echeances(carnet), []);
  await depot.annulerPaiement(carnet, id);
  assert.equal((await depot.echeances(carnet)).length, 1);
});

test("modifier change l'échéance et rend le paiement précédent non annulable", async () => {
  const { depot, carnet, modele } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele());
  await depot.payerEcheance(carnet, id);
  await depot.modifierEcheance(carnet, id, modele({ nom: 'Loyer neuf', montant: 30_000, jour: '2027-01-10' }));
  const e = (await depot.echeance(carnet, id))!;
  assert.deepEqual([e.nom, e.montant, e.jour, e.annulable], ['Loyer neuf', 30_000, '2027-01-10', false]);
});

test('supprimer une échéance garde les dépenses déjà payées ; une échéance inconnue est refusée', async () => {
  const { depot, carnet, modele, depenseDe } = await monde();
  const id = await depot.ajouterEcheance(carnet, modele());
  await depot.payerEcheance(carnet, id);
  await depot.supprimerEcheance(carnet, id);
  assert.deepEqual(await depot.echeances(carnet), []);
  assert.equal(await depenseDe('Logement'), 25_000);
  await assert.rejects(
    depot.supprimerEcheance(carnet, id),
    (e: unknown) => e instanceof SaisieInvalide && e.cle === 'echeanceInconnue',
  );
});

test("supprimer l'enveloppe d'une échéance ne bloque pas : l'échéance reste, sans enveloppe", async () => {
  const { depot, carnet, modele, id } = await monde();
  await depot.ajouterEcheance(carnet, modele({ enveloppeId: id('Courses') }));
  await depot.supprimerEnveloppe(carnet, id('Courses'));
  const [e] = await depot.echeances(carnet);
  assert.deepEqual([e!.nom, e!.enveloppeId, e!.enveloppe], ['Loyer', null, null]);
});
