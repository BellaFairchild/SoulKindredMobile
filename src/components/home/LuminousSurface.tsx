import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

export const SANCTUARY_FONTS = {
  serif: Platform.select({
    web: '"Fraunces", Georgia, serif',
    default: 'Georgia',
  }),
  sans: Platform.select({
    web: '"Manrope", system-ui, -apple-system, sans-serif',
    default: Platform.OS === 'android' ? 'sans-serif' : 'System',
  }),
};

export const SANCTUARY_TOKENS = {
  bgBase: '#070E20',
  bgGradient: ['#060C1B', '#091329', '#070D1F'] as const,
  glassGradient: ['rgba(16, 35, 70, 0.84)', 'rgba(10, 20, 44, 0.92)', 'rgba(14, 30, 62, 0.88)'] as const,
  glassBorder: 'rgba(92, 235, 255, 0.42)',
  glassBorderStrong: 'rgba(103, 243, 255, 0.67)',
  lightPassGradient: ['#5CEBFF', '#38BDF8', '#93C5FD', '#7C5CFF', '#5CEBFF'] as const,
  ctaGradient: ['#0B8DB5', '#2B6EF5', '#7C3AED'] as const,
  ctaBorder: 'rgba(138, 246, 255, 0.85)',
  cyan: '#5CEBFF',
  cyanBright: '#67F3FF',
  cyanSoft: '#9DF6FF',
  gold: '#F2D082',
  textPrimary: '#F2FAFF',
  textHero: '#F8F7FC',
  textMuted: '#A6CAE2',
  textQuote: '#EEE8FC',
  headerBg: 'rgba(8, 17, 38, 0.82)',
};

/**
 * Smooth SVG radial aurora backdrop matching the exact 3 Figma canvas gradients
 * without hard circular edges on iOS, Android, or Web.
 */
export function SanctuaryAuroraBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={SANCTUARY_TOKENS.bgGradient}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 1280 1360"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="skAuroraCyan" cx="14%" cy="4%" rx="65%" ry="46%">
            <Stop offset="0%" stopColor="#38D7FF" stopOpacity="0.16" />
            <Stop offset="58%" stopColor="#38D7FF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="skAuroraViolet" cx="88%" cy="10%" rx="58%" ry="48%">
            <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.18" />
            <Stop offset="60%" stopColor="#8B5CF6" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="skAuroraBottom" cx="50%" cy="102%" rx="60%" ry="42%">
            <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.14" />
            <Stop offset="58%" stopColor="#38BDF8" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="1280" height="1360" fill="url(#skAuroraCyan)" />
        <Rect x="0" y="0" width="1280" height="1360" fill="url(#skAuroraViolet)" />
        <Rect x="0" y="0" width="1280" height="1360" fill="url(#skAuroraBottom)" />
      </Svg>
    </View>
  );
}

type LuminousGlassProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  showTopLightPass?: boolean;
  strongBorder?: boolean;
};

/**
 * Luminous dark aurora glass surface matching the Figma SoulKindred glass cards & pills.
 */
export function LuminousGlass({
  children,
  style,
  contentStyle,
  radius = 16,
  showTopLightPass = false,
  strongBorder = false,
}: LuminousGlassProps) {
  return (
    <View
      style={[
        styles.outer,
        {
          borderRadius: radius,
          borderColor: strongBorder ? SANCTUARY_TOKENS.glassBorderStrong : SANCTUARY_TOKENS.glassBorder,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={SANCTUARY_TOKENS.glassGradient}
        locations={[0, 0.56, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: Math.max(0, radius - 1.5) }]}
      />
      {showTopLightPass && (
        <View pointerEvents="none" style={[styles.lightPassWrap, { borderRadius: Math.max(0, radius - 1.5) }]}>
          <LinearGradient
            colors={SANCTUARY_TOKENS.lightPassGradient}
            locations={[0.04, 0.35, 0.52, 0.74, 0.96]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.lightPassLine}
          />
        </View>
      )}
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
}

export function AuroraHairline({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={SANCTUARY_TOKENS.lightPassGradient}
      locations={[0.04, 0.35, 0.52, 0.74, 0.96]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={[styles.hairline, style]}
    />
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#38D7FF',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.28,
        shadowRadius: 18,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow:
          '0px 0px 22px 0px rgba(56, 215, 255, 0.34), 0px 0px 38px 0px rgba(139, 92, 246, 0.28), 0px 14px 32px 0px rgba(2, 6, 18, 0.88)',
      } as any,
    }),
  },
  lightPassWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  lightPassLine: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.5,
    opacity: 0.9,
    borderRadius: 999,
  },
  content: {
    position: 'relative',
  },
  hairline: {
    height: 1.5,
    width: '100%',
    opacity: 0.9,
  },
});
