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
      { nom: 'Courses', icone: 'cart', fixe: false, plafond: 30_000 },
      { nom: 'Transport', icone: 'car', fixe: false, plafond: 10_000 },
      { nom: 'Loisirs', icone: 'heart', fixe: false, plafond: 5_000 },
      { nom: 'Santé', icone: 'heart', fixe: false, plafond: 5_000 },
    ],
  });
  const carnet = (await depot.carnetActif())!;
  const enveloppes = await depot.mois(carnet).then((m) => m.enveloppes);
  const depenser = (nom: string, montant: number) =>
    depot.ajouterDepense(carnet, { carnetId: carnet.id, enveloppeId: enveloppes.find((e) => e.nom === nom)!.id, montant, note: null, compteId: null });
  return { depot, carnet, depenser, allerAu: (j: string) => (jour = j) };
}

test('rapports : un seul cycle, pas de comparaison possible', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 5_000);
  const r = await depot.rapports(carnet);
  assert.equal(r.cycles.length, 1);
  assert.equal(r.cycles[0]?.depense, 5_000);
});

test('rapports : cycles du plus ancien au plus récent, dépensé par cycle, trois enveloppes au plus', async () => {
  const { depot, carnet, depenser, allerAu } = await monde();
  await depenser('Courses', 4_000);
  await depenser('Transport', 1_000);
  allerAu('2026-10-12');
  await depenser('Courses', 6_000);
  await depenser('Transport', 500);
  await depenser('Loisirs', 300);
  await depenser('Santé', 100);
  const r = await depot.rapports(carnet);
  assert.deepEqual(r.cycles.map((c) => c.depense), [5_000, 6_900]);
  assert.deepEqual(r.cycles.map((c) => c.debut), ['2026-09-01', '2026-10-01']);
  assert.deepEqual(r.enveloppes.map((e) => [e.nom, e.courant, e.precedent]), [
    ['Courses', 6_000, 4_000],
    ['Transport', 500, 1_000],
    ['Loisirs', 300, 0],
  ]);
});

test('rapports : seules les dépenses comptent, pas les revenus ni l’épargne', async () => {
  const { depot, carnet, depenser } = await monde();
  await depenser('Courses', 2_000);
  await depot.ajouterRevenu(carnet, { montant: 50_000, note: null, compteId: null });
  const r = await depot.rapports(carnet);
  assert.equal(r.cycles[0]?.depense, 2_000);
});
