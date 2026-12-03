import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSens } from '@/i18n/useSens';
import { interlignes, tailles } from '@/theme/tokens.generated';
import { echelleMax } from '@/theme/typographie';
import { useTheme } from '@/theme/useTheme';
import type { PriereArc } from '@/ui/DayArc';

import { pointsFrise, segmentMaintenant, xMaintenantFrise } from './positionsFrise';

type Props = {
  /** Nom de la prochaine prière. */
  nom?: string;
  /** Heure de la prochaine prière, déjà formatée. */
  heure?: string;
  /** Délai déjà formaté (« 42 min », « 1 h 05 »). */
  dans?: string;
  /** Aucune ville choisie : « -- : -- », points vides et « --:-- » (planche « ville à choisir »). */
  sansVille?: boolean;
  prieres: readonly PriereArc[];
  /** Heure actuelle en minutes depuis minuit : le petit cercle « maintenant » entre deux prières. */
  maintenant?: number;
};

// Frise de bord à bord : la largeur est celle de la carte (mesurée), les cinq points sont régulièrement espacés, le
// premier et le dernier touchent les bords ; chaque nom est centré sous son point, aux extrémités il s'aligne sur le bord.
const RAYON_POINT = 5;
const LARGEUR_TEXTE = 80;
// Marge de dessin autour de la frise : l'anneau de la prochaine prière et le halo de « maintenant » dépassent les points.
const MARGE_SVG = 12;
const HAUTEUR_FRISE = 24;
const COTE_DECOR = 260;

type PartieDelai = { valeur: string; unite: 'heure' | 'minute' | null };

/** « 2 h 15 » → [2 h][15 min] ; « 42 min » → [42 min] ; autre forme : d'un bloc, sans unité. */
function separerDelai(dans: string): PartieDelai[] {
  const heures = /^([\d٠-٩]+)\s+h\s+([\d٠-٩]+)$/.exec(dans);
  if (heures?.[1] && heures[2]) return [{ valeur: heures[1], unite: 'heure' }, { valeur: heures[2], unite: 'minute' }];
  const minutes = /^([\d٠-٩]+)\s+min$/.exec(dans);
  if (minutes?.[1]) return [{ valeur: minutes[1], unite: 'minute' }];
  return [{ valeur: dans, unite: null }];
}

/** Carte héros de l'Accueil : la prochaine prière, le délai, l'heure, la frise du jour de bord à bord et les cinq prières. */
export function CarteHeros({ nom = '', heure = '', dans = '', sansVille = false, prieres, maintenant }: Props) {
  const { t } = useTranslation();
  // Décision du propriétaire : cette carte n'est pas en miroir en arabe. Les colonnes, la frise et le décor gardent les
  // mêmes places qu'en français ; seuls les mots arabes et le titre suivent le sens de la langue.
  const sens = useSens();
  const { couleurs, espace, rayon, typographie, ligne, nom: nomTheme } = useTheme();
  const surEmeraude = couleurs.surEmeraude;
  const [largeur, setLargeur] = useState(0);
  const parties: PartieDelai[] = sansVille ? [{ valeur: '-- : --', unite: null }] : separerDelai(dans);
  // Jour : les textes secondaires sont atténués ; la nuit, le contraste est déjà juste, seul le gras distingue.
  const attenue = nomTheme === 'nuit' ? 1 : 0.8;

  const points = pointsFrise(Math.max(largeur, 1), false, RAYON_POINT, LARGEUR_TEXTE);
  const xs = points.map((p) => p.x);
  const indiceSuivante = prieres.findIndex((p) => p.etat === 'prochaine');
  const segment = sansVille || maintenant === undefined ? null : segmentMaintenant(maintenant, prieres.map((p) => p.minutes));
  const xMaintenant = segment ? xMaintenantFrise(xs, segment) : null;
  // Trait plein de Fajr jusqu'à « maintenant » ; si l'heure est hors frise, jusqu'à la prochaine prière (ou la dernière).
  const xFin = xMaintenant ?? xs[indiceSuivante >= 0 ? indiceSuivante : prieres.length - 1] ?? xs[0] ?? 0;

  const styleLegende = [typographie.corps, ligne(styles.petit), { color: surEmeraude, opacity: attenue }];
  const hauteurNoms = Math.ceil(2 * (ligne(styles.petit).lineHeight ?? interlignes.l20) * Math.min(PixelRatio.getFontScale(), echelleMax.grand));
  const decalage = MARGE_SVG;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sansVille ? t('accueil.horairesIndisponibles') : `${t('accueil.avant', { priere: nom })}, ${t('accueil.a', { heure })}, ${dans}`}
      onPress={() => router.push('/priere')}
      style={{ paddingHorizontal: espace.espace6, paddingVertical: espace.espace4, borderRadius: rayon.rayonFeuille, backgroundColor: couleurs.emeraudeAplat, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.calqueDecor}>
        <View style={styles.decor}>
          <Svg width={COTE_DECOR} height={COTE_DECOR} viewBox={`0 0 ${COTE_DECOR} ${COTE_DECOR}`}>
            <Defs>
              <RadialGradient id="lueurCarte" cx={COTE_DECOR} cy={0} r={COTE_DECOR} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={couleurs.orSurEmeraude} stopOpacity={0.16} />
                <Stop offset="0.55" stopColor={couleurs.orSurEmeraude} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={COTE_DECOR} height={COTE_DECOR} fill="url(#lueurCarte)" />
            {/* Étoile à huit branches en filigrane, centrée près du coin. */}
            <G transform={`translate(${COTE_DECOR - 13 - 75} ${13 - 75})`}>
              <Circle cx={75} cy={75} r={68} fill="none" stroke={surEmeraude} strokeOpacity={0.1} strokeWidth={1.5} />
              <Rect x={27} y={27} width={96} height={96} fill={couleurs.orSurEmeraude} fillOpacity={0.07} stroke={surEmeraude} strokeOpacity={0.16} strokeWidth={1.5} />
              <Rect x={27} y={27} width={96} height={96} fill="none" stroke={surEmeraude} strokeOpacity={0.16} strokeWidth={1.5} transform="rotate(45 75 75)" />
              <Circle cx={75} cy={75} r={20} fill="none" stroke={couleurs.orSurEmeraude} strokeOpacity={0.3} strokeWidth={1.5} />
            </G>
          </Svg>
        </View>
      </View>

      {/* Planche : 16/24, « Prochaine prière · » atténué et le nom de la prière en gras. */}
      {sansVille ? (
        <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: surEmeraude, opacity: attenue }]}>
          {t('priere.prochaine')}
        </Text>
      ) : (
        <View style={[styles.titre, { gap: espace.espace1 }]}>
          <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, { color: surEmeraude, opacity: attenue }]}>
            {t('accueil.prochaine', { priere: '' }).trimEnd()}
          </Text>
          <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.libelle, ligne(styles.nomPriere), { color: surEmeraude }]}>
            {nom}
          </Text>
        </View>
      )}
      {/* Deux colonnes décalées : l'heure reste en haut, le délai descend d'un cran (planche « décalage B »). */}
      <View style={[styles.haut, { marginTop: espace.espace2, gap: espace.espace2, direction: 'ltr' }]}>
        <View style={[styles.colonneDelai, { marginTop: sansVille ? 0 : espace.espace4 }]}>
          {sansVille ? null : (
            // Planche « légende serrée » : le mot (« Dans », « بعد ») se colle au chiffre, comme la légende de l'heure.
            // Interligne 16 et retrait de 4 sous la légende ; la légende de l'heure ne change pas.
            <Text
              maxFontSizeMultiplier={echelleMax.grand}
              style={[typographie.corps, ligne(styles.legendeDelai), { color: surEmeraude, opacity: attenue, marginBottom: -espace.espace1 }]}>
              {t('accueil.delaiLegende')}
            </Text>
          )}
          {/* Le temps (« 2 س 15 د ») garde l'ordre de lecture de la langue, même si la colonne ne change pas de place. */}
          <View style={[styles.delai, { gap: espace.espace1, direction: sens }]}>
            {parties.map((partie, i) => (
              <View key={`${partie.valeur}-${i}`} style={[styles.delai, { gap: espace.espace1, marginEnd: espace.espace2 }]}>
                <Text maxFontSizeMultiplier={echelleMax.grand} style={[typographie.chiffre, styles.chiffreDelai, { color: surEmeraude }]}>
                  {partie.valeur}
                </Text>
                {partie.unite ? (
                  <Text maxFontSizeMultiplier={echelleMax.grand} style={[typographie.corps, ligne(styles.unite), { color: couleurs.surEmeraude2 }]}>
                    {t(partie.unite === 'heure' ? 'accueil.uniteHeure' : 'accueil.uniteMinute')}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
        {sansVille ? null : (
          <View style={styles.colonneHeure}>
            <Text maxFontSizeMultiplier={echelleMax.grand} style={styleLegende}>
              {t('accueil.heureLegende', { priere: nom })}
            </Text>
            <Text maxFontSizeMultiplier={echelleMax.grand} style={[typographie.chiffre, styles.heure, { color: surEmeraude }]}>
              {heure}
            </Text>
          </View>
        )}
      </View>

      <View
        onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={{ height: HAUTEUR_FRISE, marginTop: espace.espace3, direction: 'ltr' }}>
        {largeur > 0 ? (
          <Svg width={largeur + 2 * decalage} height={HAUTEUR_FRISE} style={{ marginStart: -decalage }}>
            <G x={decalage}>
              <Line x1={xs[0]} y1={12} x2={xs[4]} y2={12} stroke={surEmeraude} strokeOpacity={0.35} strokeWidth={2.5} strokeLinecap="round" />
              {sansVille ? null : <Line x1={xs[0]} y1={12} x2={xFin} y2={12} stroke={surEmeraude} strokeWidth={2.5} strokeLinecap="round" />}
              {prieres.map((p, i) => {
                const cx = xs[i] ?? 0;
                // Fond de la carte = émeraude : la prochaine est un anneau épais, les passées pleines, les à venir creuses.
                if (p.etat === 'prochaine')
                  return <Circle key={p.nom} cx={cx} cy={12} r={9} fill={couleurs.emeraudeAplat} stroke={surEmeraude} strokeWidth={3} />;
                if (p.etat === 'passee') return <Circle key={p.nom} cx={cx} cy={12} r={RAYON_POINT} fill={surEmeraude} />;
                return <Circle key={p.nom} cx={cx} cy={12} r={RAYON_POINT} fill={couleurs.emeraudeAplat} stroke={surEmeraude} strokeOpacity={0.7} strokeWidth={2} />;
              })}
              {xMaintenant !== null ? (
                <>
                  <Circle cx={xMaintenant} cy={12} r={11} fill={couleurs.orSurEmeraude} fillOpacity={0.3} />
                  <Circle cx={xMaintenant} cy={12} r={4} fill={couleurs.orSurEmeraude} />
                </>
              ) : null}
            </G>
          </Svg>
        ) : null}
      </View>

      {/* Les noms se posent sur les mêmes coordonnées d'écran que le dessin de la frise (Fajr à gauche, aussi en arabe). Zone en
          `direction: 'ltr'` : sans cela, React Native lit `left` et `alignItems` selon le sens de lecture et les noms
          glissent d'un cran. Le texte arabe lui-même s'écrit toujours de droite à gauche. */}
      <View style={{ height: hauteurNoms, direction: 'ltr' }}>
        {prieres.map((p, i) => {
          const point = points[i];
          if (!point) return null;
          const prochaine = p.etat === 'prochaine';
          const style = [
            prochaine ? typographie.libelle : typographie.corps,
            ligne(styles.petit),
            { color: surEmeraude, opacity: prochaine ? 1 : attenue },
          ];
          // Bord gauche, centre ou bord droit de la zone, en coordonnées d'écran.
          const alignement = point.alignement === 'left' ? 'flex-start' : point.alignement === 'right' ? 'flex-end' : 'center';
          return (
            <View key={p.nom} style={{ position: 'absolute', top: 0, left: point.gauche, width: LARGEUR_TEXTE, alignItems: alignement }}>
              <Text maxFontSizeMultiplier={echelleMax.grand} style={style}>
                {p.nom}
              </Text>
              <Text maxFontSizeMultiplier={echelleMax.grand} style={style}>
                {p.heure}
              </Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  titre: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  // Nom de la prochaine prière : gras (typographie.libelle) en 16/24 comme le libellé.
  nomPriere: { fontSize: tailles.t16, lineHeight: interlignes.l24 },
  // Légendes, noms et heures des prières : 14/20 (planche).
  petit: { fontSize: tailles.t14, lineHeight: interlignes.l20, fontVariant: ['tabular-nums'] },
  // Légende du délai, serrée contre le chiffre : 14/16 au lieu de 14/20.
  legendeDelai: { fontSize: tailles.t14, lineHeight: interlignes.l16, fontVariant: ['tabular-nums'] },
  // Deux colonnes côte à côte, en haut ; retour à la ligne permis si le délai et l'heure, au plafond de taille, ne tiennent pas.
  haut: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start' },
  colonneDelai: { alignItems: 'flex-start' },
  colonneHeure: { alignItems: 'flex-end' },
  delai: { flexDirection: 'row', alignItems: 'baseline' },
  // Planche : 56/60 pour le chiffre, 18/24 pour l'unité, 44/48 pour l'heure.
  // Chiffres latins : pas d'interligne arabe élargi (1,6 × 56 = 90 écartait le mot « بعد » de 30 points).
  chiffreDelai: { fontSize: tailles.t56, lineHeight: interlignes.l60, fontVariant: ['tabular-nums'] },
  unite: { fontSize: tailles.t18, lineHeight: interlignes.l24 },
  heure: { fontVariant: ['tabular-nums'] },
  // Calque de pleine taille forcé de gauche à droite : le décor garde son coin droit dans toutes les langues
  // (`end` dans un parent en arabe voudrait dire « à gauche »).
  calqueDecor: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, direction: 'ltr' },
  decor: { position: 'absolute', top: 0, end: 0, width: COTE_DECOR, height: COTE_DECOR },
});
