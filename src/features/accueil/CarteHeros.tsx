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
  /** Heure de la prochaine prière, déjà formatée : lue par les lecteurs d'écran, plus affichée sur la carte. */
  heure?: string;
  /** Délai déjà formaté (« 42 min », « 1 h 05 »). */
  dans?: string;
  /** Aucune ville choisie : « -- : -- » à la place du délai (planche « ville à choisir »). */
  sansVille?: boolean;
  /** Les cinq prières du jour : la frise et leurs horaires, en bas de la carte. */
  prieres: readonly PriereArc[];
  /** Heure actuelle en minutes depuis minuit : le petit cercle « maintenant » entre deux prières. */
  maintenant?: number;
};

// Frise de bord à bord en bas de la carte : la largeur est celle de la carte (mesurée), les cinq points sont
// régulièrement espacés, le premier et le dernier touchent les bords ; chaque nom est centré sous son point, aux
// extrémités il s'aligne sur le bord.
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

/**
 * Carte héros de l'Accueil : en haut, la prochaine prière et le temps restant avant elle, centrés (planche « heure
 * restante seule 2 : centrée », 3 décembre 2026) ; en bas, la frise du jour et les cinq horaires, gardés à la demande
 * du propriétaire. Mêmes emplacements en arabe et en français : la mise en page est de gauche à droite, seuls les mots
 * et l'ordre de lecture du temps (« 2 س 15 د ») suivent la langue.
 */
export function CarteHeros({ nom = '', heure = '', dans = '', sansVille = false, prieres, maintenant }: Props) {
  const { t } = useTranslation();
  const sens = useSens();
  const { couleurs, espace, rayon, typographie, ligne, nom: nomTheme } = useTheme();
  const surEmeraude = couleurs.surEmeraude;
  const [largeur, setLargeur] = useState(0);
  const parties: PartieDelai[] = sansVille ? [{ valeur: '-- : --', unite: null }] : separerDelai(dans);
  // Jour : les textes secondaires sont atténués ; la nuit, le contraste est déjà juste.
  const attenue = nomTheme === 'nuit' ? 1 : 0.8;

  // Frise et noms en coordonnées d'écran, de gauche à droite dans toutes les langues (Fajr à gauche, aussi en arabe).
  const points = pointsFrise(Math.max(largeur, 1), false, RAYON_POINT, LARGEUR_TEXTE);
  const xs = points.map((p) => p.x);
  const indiceSuivante = prieres.findIndex((p) => p.etat === 'prochaine');
  const segment = sansVille || maintenant === undefined ? null : segmentMaintenant(maintenant, prieres.map((p) => p.minutes));
  const xMaintenant = segment ? xMaintenantFrise(xs, segment) : null;
  // Trait plein de Fajr jusqu'à « maintenant » ; si l'heure est hors frise, jusqu'à la prochaine prière (ou la dernière).
  const xFin = xMaintenant ?? xs[indiceSuivante >= 0 ? indiceSuivante : prieres.length - 1] ?? xs[0] ?? 0;
  const hauteurNoms = Math.ceil(2 * (ligne(styles.petit).lineHeight ?? interlignes.l20) * Math.min(PixelRatio.getFontScale(), echelleMax.grand));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sansVille ? t('accueil.horairesIndisponibles') : `${t('accueil.avant', { priere: nom })}, ${t('accueil.a', { heure })}, ${dans}`}
      onPress={() => router.push('/priere')}
      style={{ paddingHorizontal: espace.espace6, paddingVertical: espace.espace6, borderRadius: rayon.rayonFeuille, backgroundColor: couleurs.emeraudeAplat, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.calqueDecor}>
        {/* Le décor est du côté opposé au titre : à droite en français, à gauche en arabe (dessin retourné). Le calque
            étant de gauche à droite, `start` est le bord gauche et `end` le bord droit, quelle que soit la langue. */}
        <View style={[styles.decor, sens === 'rtl' ? { start: 0, transform: [{ scaleX: -1 }] } : { end: 0 }]}>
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

      <View style={styles.centre}>
        {/* Le titre est en position start : à gauche en français, à droite en arabe (demande du propriétaire). */}
        <View style={[styles.titre, { direction: sens }]}>
          <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.corps, ligne(styles.petit), { color: surEmeraude, opacity: attenue }]}>
            {t('priere.prochaine')}
          </Text>
          {sansVille ? null : (
            <Text maxFontSizeMultiplier={echelleMax.courant} style={[typographie.libelle, ligne(styles.nomPriere), { color: surEmeraude }]}>
              {nom}
            </Text>
          )}
        </View>
        {/* Le mot (« Dans », « بعد ») et le temps (« 2 س 15 د ») gardent l'ordre de lecture de la langue. */}
        <View style={[styles.delai, { gap: espace.espace2, marginTop: espace.espace2, direction: sens }]}>
          {sansVille ? null : (
            <Text maxFontSizeMultiplier={echelleMax.grand} style={[typographie.corps, ligne(styles.unite), { color: surEmeraude, opacity: attenue }]}>
              {t('accueil.delaiLegende')}
            </Text>
          )}
          {parties.map((partie, i) => (
            <View key={`${partie.valeur}-${i}`} style={[styles.partie, { gap: espace.espace1 }]}>
              {/* Chiffres latins : pas d'interligne arabe élargi (1,6 × 56 = 90 allongeait la carte en arabe). */}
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

      {/* La frise du jour et les cinq horaires restent en bas de la carte (demande du propriétaire). */}
      <View
        onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={{ height: HAUTEUR_FRISE, marginTop: espace.espace6, direction: 'ltr' }}>
        {largeur > 0 ? (
          <Svg width={largeur + 2 * MARGE_SVG} height={HAUTEUR_FRISE} style={{ marginStart: -MARGE_SVG }}>
            <G x={MARGE_SVG}>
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

      {/* Les noms se posent sur les mêmes coordonnées d'écran que le dessin de la frise. Zone en `direction: 'ltr'` :
          sans cela, React Native lit `left` et `alignItems` selon le sens de lecture et les noms glissent d'un cran.
          Le texte arabe lui-même s'écrit toujours de droite à gauche. */}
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
  // Tout est centré ; la zone est de gauche à droite dans toutes les langues.
  centre: { alignItems: 'center', direction: 'ltr' },
  // Légendes, noms et heures des prières : 14/20.
  petit: { fontSize: tailles.t14, lineHeight: interlignes.l20, fontVariant: ['tabular-nums'] },
  // Nom de la prochaine prière : gras (typographie.libelle) en 24/30.
  nomPriere: { fontSize: tailles.t24, lineHeight: interlignes.l30 },
  // Titre sur toute la largeur de la carte, aligné au bord de départ de la langue (le temps reste centré dessous).
  titre: { alignSelf: 'stretch', alignItems: 'flex-start' },
  // Le mot et le temps sur une ligne, à la ligne si le texte est très agrandi.
  delai: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'center' },
  partie: { flexDirection: 'row', alignItems: 'baseline' },
  // 56/60 pour le chiffre, 18/24 pour l'unité et le mot.
  chiffreDelai: { fontSize: tailles.t56, lineHeight: interlignes.l60, fontVariant: ['tabular-nums'] },
  unite: { fontSize: tailles.t18, lineHeight: interlignes.l24 },
  // Calque de pleine taille forcé de gauche à droite : le décor garde son coin droit dans toutes les langues
  // (`end` dans un parent en arabe voudrait dire « à gauche »).
  calqueDecor: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, direction: 'ltr' },
  decor: { position: 'absolute', top: 0, width: COTE_DECOR, height: COTE_DECOR },
});
