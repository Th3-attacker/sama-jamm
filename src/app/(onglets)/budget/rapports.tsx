import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EcranBudgetIncomplet } from '@/features/budget/EcranBudgetIncomplet';
import type { EnveloppeRapport } from '@/features/budget/depot';
import { iconeEnveloppe } from '@/features/budget/enveloppesDeDepart';
import { hauteurBarre, moyenne, rapportsDisponibles, variation } from '@/features/budget/rapports';
import { useBudget } from '@/features/budget/useBudget';
import { useFormatMontant } from '@/features/budget/verrou';
import { useMargeBasse } from '@/features/ecouter/placeMiniLecteur';
import { formatMoisCourtCle } from '@/lib/dates';
import { interlignes, rayon as rayons, tailles } from '@/theme/tokens.generated';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import { EmptyState } from '@/ui/EmptyState';
import { EnteteRetour } from '@/ui/EnteteRetour';
import { Icon } from '@/ui/Icon';
import { ListGroup } from '@/ui/ListGroup';
import { ListItem } from '@/ui/ListItem';

const HAUTEUR_BARRES = 100;

/** Planche « Budget · rapports » : le dépensé du cycle, les cycles récents côte à côte, les enveloppes comparées. */
export default function Rapports() {
  const { t, i18n } = useTranslation();
  const f = useFormatMontant();
  const { couleurs, espace, rayon, typographie } = useTheme();
  const insets = useSafeAreaInsets();
  const marge = useMargeBasse();
  const etat = useBudget((depot, carnet) => depot.rapports(carnet));

  if (etat.etat !== 'pret') return <EcranBudgetIncomplet titre={t('rapports.titre')} etat={etat} />;

  const { devise } = etat.carnet;
  const { cycles, enveloppes } = etat.donnees;
  const surTexte = { maxFontSizeMultiplier: echelleMax.courant } as const;
  const corps14 = { ...typographie.corps, fontSize: tailles.t14, lineHeight: interlignes.l20 };
  const legende = { ...typographie.legende, fontVariant: ['tabular-nums' as const] };
  // Montant sans le symbole de la devise : les colonnes du graphique sont étroites (le symbole est dans la moyenne).
  const nombre = (minimes: number) => f(minimes, devise).replace(devise.symbole, '').trim();
  const carte = {
    padding: espace.espace4,
    borderRadius: rayon.rayonCarte,
    backgroundColor: couleurs.surface,
    borderColor: couleurs.ligne,
    gap: espace.espace3,
  };

  const contenu = () => {
    if (!rapportsDisponibles(cycles.length)) {
      return <EmptyState titre={t('rapports.videTitre')} lang={i18n.language} texte={t('rapports.videTexte')} icone="list" />;
    }
    const actuel = cycles[cycles.length - 1];
    const avant = cycles[cycles.length - 2];
    if (!actuel || !avant) return null;
    const evolution = variation(actuel.depense, avant.depense);
    const maximum = Math.max(...cycles.map((c) => c.depense));
    const moy = moyenne(cycles.map((c) => c.depense));
    const libelleCycle = (i: number, debut: string) =>
      i === cycles.length - 1 ? t('rapports.ceCycle') : formatMoisCourtCle(debut, i18n.language);
    const liste = cycles.map((c, i) => `${libelleCycle(i, c.debut)} ${nombre(c.depense)}`).join(', ');
    const ligneEvolution = !evolution
      ? null
      : evolution.sens === 'stable'
        ? t('rapports.stable')
        : t(evolution.sens === 'hausse' ? 'rapports.hausse' : 'rapports.baisse', { pourcent: evolution.pourcent });
    const couleurEvolution = evolution?.sens === 'hausse' ? couleurs.alerte : couleurs.encre2;

    const sousTitreEnveloppe = (e: EnveloppeRapport) => {
      if (e.precedent === 0) return t('rapports.enveloppeNouvelle');
      const ecart = Math.abs(e.courant - e.precedent);
      const montants = { montant: f(ecart, devise), avant: f(e.precedent, devise) };
      if (e.courant > e.precedent) return t('rapports.enveloppePlus', montants);
      if (e.courant < e.precedent) return t('rapports.enveloppeMoins', montants);
      return t('rapports.enveloppeEgal', montants);
    };

    return (
      <>
        <View style={[styles.carte, carte]}>
          <Text {...surTexte} style={[typographie.legende, styles.majuscules, { color: couleurs.encre2 }]}>
            {t('rapports.depenseCycle')}
          </Text>
          <Text
            {...surTexte}
            style={[typographie.titre1, { color: couleurs.encre, fontVariant: ['tabular-nums'] }]}>
            {f(actuel.depense, devise)}
          </Text>
          {ligneEvolution && evolution ? (
            <View style={[styles.ligne, { gap: espace.espace2 }]}>
              {evolution.sens === 'stable' ? null : (
                <Icon name={evolution.sens === 'hausse' ? 'arrow-up' : 'arrow-down'} size={16} color={couleurEvolution} />
              )}
              <Text {...surTexte} style={[corps14, styles.gras, styles.flexible, { color: couleurEvolution }]}>
                {ligneEvolution}{' '}
                <Text style={[styles.normal, { color: couleurs.encre2 }]}>
                  {t('rapports.montantPrecedent', { montant: f(avant.depense, devise) })}
                </Text>
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.carte, carte]}>
          <View style={[styles.ligne, styles.entre, { gap: espace.espace3 }]}>
            <Text accessibilityRole="header" {...surTexte} style={[typographie.libelle, { color: couleurs.encre }]}>
              {t('rapports.parCycle')}
            </Text>
            <Text {...surTexte} style={[legende, { color: couleurs.encre2 }]}>
              {t('rapports.moyenne', { montant: f(moy, devise) })}
            </Text>
          </View>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('rapports.graphique', { liste, moyenne: f(moy, devise) })}>
            <View style={[styles.barres, { gap: espace.espace2, borderBottomColor: couleurs.ligneForte }]}>
              {maximum > 0 ? (
                <View
                  style={[
                    styles.moyenne,
                    { bottom: hauteurBarre(moy, maximum, HAUTEUR_BARRES) + LIBELLE_HAUTEUR, borderTopColor: couleurs.ligneForte },
                  ]}
                />
              ) : null}
              {cycles.map((c, i) => {
                const courant = i === cycles.length - 1;
                return (
                  <View key={c.id} style={[styles.colonne, { gap: espace.espace1 }]}>
                    <Text
                      {...surTexte}
                      style={[legende, { color: courant ? couleurs.encre : couleurs.encre2 }, courant && styles.gras]}>
                      {nombre(c.depense)}
                    </Text>
                    <View
                      style={{
                        width: '100%',
                        height: hauteurBarre(c.depense, maximum, HAUTEUR_BARRES),
                        borderTopLeftRadius: rayons.rayonPuce,
                        borderTopRightRadius: rayons.rayonPuce,
                        backgroundColor: courant ? couleurs.emeraudeAplat : couleurs.emeraudeDoux,
                        borderWidth: courant ? 0 : 1,
                        borderBottomWidth: 0,
                        borderColor: couleurs.emeraude,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            <View style={[styles.ligne, { gap: espace.espace2, marginTop: espace.espace2 }]}>
              {cycles.map((c, i) => (
                <Text
                  key={c.id}
                  {...surTexte}
                  style={[
                    legende,
                    styles.flexible,
                    styles.centre,
                    { color: i === cycles.length - 1 ? couleurs.encre : couleurs.encre2 },
                    i === cycles.length - 1 && styles.gras,
                  ]}>
                  {libelleCycle(i, c.debut)}
                </Text>
              ))}
            </View>
          </View>
        </View>

        {enveloppes.length > 0 ? (
          <ListGroup titre={t('rapports.parEnveloppe')}>
            {enveloppes.map((e) => (
              <ListItem
                key={e.id}
                icone={iconeEnveloppe(e.icone)}
                titre={e.nom}
                sousTitre={sousTitreEnveloppe(e)}
                valeur={f(e.courant, devise)}
              />
            ))}
          </ListGroup>
        ) : null}
      </>
    );
  };

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fond }]}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: espace.espace6,
          paddingBottom: espace.espace8 + marge + insets.bottom,
          gap: espace.espace4,
        }}>
        <EnteteRetour titre={t('rapports.titre')} sousTitre={t('rapports.intro')} italique />
        {contenu()}
      </ScrollView>
    </View>
  );
}

/** Hauteur de la ligne de montant au-dessus d'une barre (12/16 + espace) : place le trait de la moyenne. */
const LIBELLE_HAUTEUR = 20;

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  carte: { borderWidth: 1 },
  ligne: { flexDirection: 'row', alignItems: 'center' },
  entre: { justifyContent: 'space-between' },
  flexible: { flex: 1 },
  centre: { textAlign: 'center' },
  gras: { fontFamily: 'SourceSans3_600SemiBold' },
  normal: { fontFamily: 'SourceSans3_400Regular' },
  majuscules: { textTransform: 'uppercase', letterSpacing: 1 },
  barres: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: HAUTEUR_BARRES + LIBELLE_HAUTEUR,
    borderBottomWidth: 1,
  },
  colonne: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  moyenne: { position: 'absolute', start: 0, end: 0, borderTopWidth: 1, borderStyle: 'dashed' },
});
