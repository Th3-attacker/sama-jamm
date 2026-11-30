/// <reference types="node" />
import assert from 'node:assert/strict';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { test } from 'node:test';

import { creerDepot, type Parametre, type Sql } from './depot.ts';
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
  let jour = '2026-09-10';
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
      { nom: 'Courses', icone: 'cart', fixe: false, plafond: 10_000 },
      { nom: 'Transport', icone: 'car', fixe: false, plafond: 10_000 },
      { nom: 'Sans plafond', icone: 'heart', fixe: false, plafond: 0 },
    ],
  });
  const carnet = (await depot.carnetActif())!;
  const enveloppes = await depot.mois(carnet).then((m) => m.enveloppes);
  const id = (nom: string) => enveloppes.find((e) => e.nom === nom)!.id;
  const depenser = (nom: string, montant: number) =>
    depot.ajouterDepense(carnet, { carnetId: carnet.id, enveloppeId: id(nom), montant, note: null, compteId: null });
  return { depot, carnet, depenser, id, allerAu: (j: string) => (jour = j) };
}

test('alertes : actives à 85 par défaut, se règlent, et seuls 70, 85 ou 90 sont acceptés', async () => {
  const { depot, carnet } = await monde();
  assert.deepEqual(await depot.reglagesAlertes(carnet), { actif: true, seuil: 85 });
  await depot.reglerAlertes(carnet, { actif: true, seuil: 70 });
  assert.deepEqual(await depot.reglagesAlertes(carnet), { actif: true, seuil: 70 });
  await depot.reglerAlertes(carnet, { actif: false, seuil: 90 });
  assert.deepEqual(await depot.reglagesAlertes(carnet), { actif: false, seuil: 90 });
  // Valeur venue de l'extérieur : le type ne remplace pas la validation à l'exécution.
  const invalide = { actif: true, seuil: 80 } as unknown as Parameters<typeof depot.reglerAlertes>[1];
  await assert.rejects(() => depot.reglerAlertes(carnet, invalide), RangeError);
  assert.deepEqual(await depot.reglagesAlertes(carnet), { actif: false, seuil: 90 });
});

test('alertes : interrupteur éteint, aucun message ; rallumé, ils reviennent', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 9_000);
  await depot.reglerAlertes(carnet, { actif: false, seuil: 85 });
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
  await depot.reglerAlertes(carnet, { actif: true, seuil: 85 });
  assert.equal((await depot.alertes(carnet)).alertes.length, 1);
});

test('alertes : rien sous le seuil, un message au seuil, un autre au dépassement', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 8_000);
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
  await depenser('Courses', 600);
  const a = (await depot.alertes(carnet)).alertes;
  assert.equal(a.length, 1);
  assert.equal(a[0]?.niveau, 'seuil');
  assert.equal(a[0]?.pourcent, 86);
  assert.equal(a[0]?.reste, 1_400);
  assert.equal(a[0]?.icone, 'cart');
  await depenser('Courses', 2_000);
  const b = (await depot.alertes(carnet)).alertes;
  assert.equal(b[0]?.niveau, 'depasse');
  assert.equal(b[0]?.ecart, 600);
});

test('alertes : un changement de seuil joue tout de suite ; sans plafond, aucune alerte', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 7_000);
  await depenser('Sans plafond', 50_000);
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
  await depot.reglerAlertes(carnet, { actif: true, seuil: 70 });
  assert.deepEqual((await depot.alertes(carnet)).alertes.map((x) => x.nom), ['Courses']);
});

test('alertes : fermé, un message ne revient pas ; fermer un dépassement ferme aussi le seuil', async () => {
  const { depot, carnet, depenser, id } = await monde();
  await depenser('Courses', 9_000);
  await depot.fermerAlerte(carnet, id('Courses'), 'seuil');
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
  await depenser('Courses', 2_000);
  const a = (await depot.alertes(carnet)).alertes;
  assert.equal(a[0]?.niveau, 'depasse');
  await depot.fermerAlerte(carnet, id('Courses'), 'depasse');
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
  // Fermer deux fois ne casse rien.
  await depot.fermerAlerte(carnet, id('Courses'), 'depasse');
});

test('alertes : un nouveau cycle repart de zéro, les messages fermés avant ne comptent plus', async () => {
  const { depot, carnet, depenser, id, allerAu } = await monde();
  await depenser('Courses', 11_000);
  await depot.fermerAlerte(carnet, id('Courses'), 'depasse');
  allerAu('2026-10-05');
  await depenser('Courses', 9_500);
  const a = (await depot.alertes(carnet)).alertes;
  assert.equal(a.length, 1);
  assert.equal(a[0]?.niveau, 'seuil');
  assert.ok((a[0]?.joursRestants ?? 0) >= 1);
});

test('alertes : une enveloppe d’un autre carnet est refusée ; supprimer une enveloppe efface ses messages vus', async () => {
  const { depot, carnet, depenser, id } = await monde();
  await assert.rejects(() => depot.fermerAlerte(carnet, 'inconnue', 'seuil'));
  await depenser('Courses', 9_000);
  await depot.fermerAlerte(carnet, id('Courses'), 'seuil');
  await depot.supprimerEnveloppe(carnet, id('Courses'));
  assert.deepEqual((await depot.alertes(carnet)).alertes, []);
});

test('alertes : au plus deux messages, le dépassement en premier', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 9_000);
  await depenser('Transport', 11_000);
  await depenser('Sans plafond', 1);
  const a = (await depot.alertes(carnet)).alertes;
  assert.deepEqual(a.map((x) => [x.nom, x.niveau]), [['Transport', 'depasse'], ['Courses', 'seuil']]);
});
