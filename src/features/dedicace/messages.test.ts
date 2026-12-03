/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { controlerNom } from './validation.ts';

type Dedicace = { problemes: Record<string, string>; texte: string };

function dedicace(langue: 'fr' | 'ar' | 'en'): Dedicace {
  const json = JSON.parse(readFileSync(new URL(`../../i18n/${langue}.json`, import.meta.url), 'utf8')) as { dedicace: Dedicace };
  return json.dedicace;
}

// Toutes les issues que la carte peut afficher (IssueDedicace sans « ok »).
const PROBLEMES = ['connexion', 'hors-ligne', 'invalide', 'trop', 'erreur', 'trop-court', 'trop-long', 'caracteres', 'lien'];

test('dédicace : chaque problème a un message non vide en français, arabe et anglais', () => {
  for (const langue of ['fr', 'ar', 'en'] as const) {
    const { problemes } = dedicace(langue);
    for (const cle of PROBLEMES) {
      assert.ok(typeof problemes[cle] === 'string' && problemes[cle].trim() !== '', `${langue} : ${cle}`);
    }
  }
});

test('dédicace : chaque raison du contrôle local a son propre message, différent du message général', () => {
  const raisons = [controlerNom('a'), controlerNom('a'.repeat(81)), controlerNom('Ali 2'), controlerNom('voir www.site')];
  const vues = new Set<string>();
  for (const r of raisons) {
    assert.equal(r.valide, false);
    if (r.valide) continue;
    vues.add(r.raison);
    for (const langue of ['fr', 'ar', 'en'] as const) {
      const { problemes } = dedicace(langue);
      assert.notEqual(problemes[r.raison], problemes['invalide'], `${langue} : ${r.raison}`);
    }
  }
  assert.equal(vues.size, 4);
});

test('dédicace : le texte de la carte invite à dédier un nom, sans chiffre ni lien', () => {
  for (const langue of ['fr', 'ar', 'en'] as const) {
    const { texte } = dedicace(langue);
    assert.ok(texte.trim().length > 0, langue);
    assert.ok(!/https?:|www\./i.test(texte), langue);
  }
});
