import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
  TextStyle,
  ScrollViewProps,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage, ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabBarScrollPadding } from '@/constants/layout';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from './LuminousSurface';
import { SanctuaryTopHeader, SANCTUARY_HEADER_HEIGHT } from './SanctuaryTopHeader';

/**
 * SoulKindred Figma design-system kit (prototype "Soul-Kindred", 390 × 844 canvas).
 *
 * Shared building blocks so every screen matches the Figma layout:
 *  - persistent top app header (menu · brand · Sparks · companion avatar)
 *  - page title row (glass back button + cyan eyebrow + Fraunces title)
 *  - glass cards, gradient primary buttons, glass secondary buttons
 *  - row cards (icon well · title · subtitle · cyan chevron) and filter chips
 */

export const SOUL_COLORS = {
  cyan: '#5CEBFF',
  midnight: '#0A142C',
  indigo: '#292449',
  lavender: '#A78BFA',
  lilac: '#DDD6FE',
  teal: '#45B8BE',
  blush: '#F49BE3',
  gold: '#EAC477',
  moonlight: '#F2FAFF',
  muted: '#9FB2CC',
  inactiveLabel: '#C8D6EB',
  inputBg: 'rgba(4, 10, 26, 0.72)',
  inputBorder: 'rgba(92, 235, 255, 0.28)',
  cardBorder: 'rgba(92, 235, 255, 0.25)',
  cardBorderActive: 'rgba(92, 235, 255, 0.75)',
  disabledBg: 'rgba(25, 35, 62, 0.6)',
  disabledText: '#6E7F9B',
} as const;

export const SOUL_GRADIENTS = {
  primary: ['#22D3EE', '#38BDF8', '#7C3AED'] as const,
  orb: ['#5CEBFF', '#A78BFA', '#6D28D9'] as const,
};

const glow = (color: string, radius: number, opacity: number) =>
  Platform.select<ViewStyle>({
    ios: { shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: opacity, shadowRadius: radius },
    android: { elevation: 6 },
    web: { boxShadow: `0px 0px ${radius * 1.4}px 0px ${color}` } as any,
    default: {},
  });

/* -------------------------------------------------------------------------- */
/* Typography                                                                 */
/* -------------------------------------------------------------------------- */

export function Eyebrow({
  children,
  color = SOUL_COLORS.cyan,
  style,
}: {
  children: React.ReactNode;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return <Text style={[styles.eyebrow, { color }, style]}>{children}</Text>;
}

/** Fraunces display heading. Pass `accentDot` to add the cyan trailing period used across Figma. */
export function DisplayTitle({
  children,
  size = 28,
  accentDot = false,
  style,
  numberOfLines,
}: {
  children: React.ReactNode;
  size?: number;
  accentDot?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={numberOfLines}
      style={[styles.display, { fontSize: size, lineHeight: Math.round(size * 1.22) }, style]}
    >
      {children}
      {accentDot && <Text style={{ color: SOUL_COLORS.cyan }}>.</Text>}
    </Text>
  );
}

export function BodyText({
  children,
  muted = true,
  style,
  alert,
}: {
  children: React.ReactNode;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
  alert?: boolean;
}) {
  return (
    <Text
      accessibilityRole={alert ? 'alert' : undefined}
      style={[styles.body, { color: alert ? '#FDA4AF' : muted ? SOUL_COLORS.muted : SOUL_COLORS.moonlight }, style]}
    >
      {children}
    </Text>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

/* -------------------------------------------------------------------------- */
/* Page title row                                                             */
/* -------------------------------------------------------------------------- */

export function PageTitle({
  title,
  eyebrow = 'SOULKINDRED',
  showBack = true,
  onBack,
  fallbackHref = '/(drawer)/(tabs)',
  rightSlot,
}: {
  title: string;
  eyebrow?: string;
  showBack?: boolean;
  onBack?: () => void;
  fallbackHref?: string;
  rightSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref as never);
  };
  return (
    <View style={styles.pageTitleRow}>
      {showBack && (
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={4}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <LuminousGlass radius={12} style={styles.backBtn} contentStyle={styles.centerFill}>
            <Ionicons name="arrow-back" size={22} color={SOUL_COLORS.moonlight} />
          </LuminousGlass>
        </Pressable>
      )}
      <View style={styles.flex1}>
        <Eyebrow>{eyebrow}</Eyebrow>
        <DisplayTitle size={30}>{title}</DisplayTitle>
      </View>
      {rightSlot}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen scaffold                                                            */
/* -------------------------------------------------------------------------- */

type SoulScreenProps = {
  children: React.ReactNode;
  /** Page title shown under the app header (omit on Home). */
  title?: string;
  eyebrow?: string;
  showBack?: boolean;
  onBack?: () => void;
  fallbackHref?: string;
  titleRight?: React.ReactNode;
  /** True for the four bottom-tab screens so content clears the floating nav. */
  tab?: boolean;
  /** Hide the persistent app header (onboarding / auth / pre-login help). */
  hideAppHeader?: boolean;
  /** Render children without a ScrollView (e.g. chat with its own list). */
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: Omit<ScrollViewProps, 'contentContainerStyle' | 'children'>;
  /** Rendered outside the ScrollView (modals, sticky composers). */
  overlay?: React.ReactNode;
};

export function SoulScreen({
  children,
  title,
  eyebrow,
  showBack = true,
  onBack,
  fallbackHref,
  titleRight,
  tab = false,
  hideAppHeader = false,
  scroll = true,
  contentStyle,
  scrollProps,
  overlay,
}: SoulScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const topPad = hideAppHeader ? insets.top + 20 : insets.top + SANCTUARY_HEADER_HEIGHT + 20;
  const bottomPad = tab ? tabBarScrollPadding(insets.bottom) : insets.bottom + 32;

  const inner = (
    <>
      {!!title && (
        <PageTitle
          title={title}
          eyebrow={eyebrow}
          showBack={showBack}
          onBack={onBack}
          fallbackHref={fallbackHref}
          rightSlot={titleRight}
        />
      )}
      {children}
    </>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          {...scrollProps}
          contentContainerStyle={[
            styles.content,
            { paddingTop: topPad, paddingBottom: bottomPad },
            isWide && styles.contentWide,
            contentStyle,
          ]}
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.flex1, { paddingTop: topPad }, isWide && styles.contentWide, contentStyle]}>
          {inner}
        </View>
      )}
      {overlay}
      {!hideAppHeader && <SanctuaryTopHeader />}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Surfaces                                                                   */
/* -------------------------------------------------------------------------- */

export function GlassCard({
  children,
  style,
  contentStyle,
  radius = 20,
  selected = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  selected?: boolean;
}) {
  return (
    <LuminousGlass
      radius={radius}
      strongBorder={selected}
      style={style}
      contentStyle={[styles.cardContent, contentStyle]}
    >
      {children}
    </LuminousGlass>
  );
}

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

type ButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function GradientButton({
  label,
  onPress,
  icon,
  trailingIcon,
  disabled,
  full,
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.btnBase,
        full ? styles.btnFull : styles.btnHug,
        !disabled && glow('rgba(92, 235, 255, 0.55)', 14, 0.5),
        disabled && styles.btnDisabledShell,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {!disabled && (
        <LinearGradient
          colors={SOUL_GRADIENTS.primary}
          locations={[0, 0.4, 1]}
          start={{ x: 0, y: 0.3 }}
          end={{ x: 1, y: 0.7 }}
          style={[StyleSheet.absoluteFill, styles.btnRadius]}
        />
      )}
      {icon && <Ionicons name={icon} size={20} color={disabled ? SOUL_COLORS.disabledText : '#FFFFFF'} />}
      <Text style={[styles.btnText, disabled && { color: SOUL_COLORS.disabledText }]}>{label}</Text>
      {trailingIcon && (
        <Ionicons name={trailingIcon} size={18} color={disabled ? SOUL_COLORS.disabledText : '#FFFFFF'} />
      )}
    </Pressable>
  );
}

export function GlassButton({
  label,
  onPress,
  icon,
  trailingIcon,
  disabled,
  full,
  style,
  selected,
  tone = 'default',
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps & { selected?: boolean; tone?: 'default' | 'danger' }) {
  const color = tone === 'danger' ? '#FDA4AF' : SOUL_COLORS.moonlight;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, selected }}
      style={({ pressed }) => [
        styles.btnBase,
        styles.glassBtn,
        full ? styles.btnFull : styles.btnHug,
        selected && styles.glassBtnSelected,
        tone === 'danger' && { borderColor: 'rgba(253, 164, 175, 0.45)' },
        disabled && styles.btnDisabledShell,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={disabled ? SOUL_COLORS.disabledText : color} />}
      <Text style={[styles.btnText, { color }, disabled && { color: SOUL_COLORS.disabledText }]}>{label}</Text>
      {trailingIcon && <Ionicons name={trailingIcon} size={18} color={SOUL_COLORS.cyan} />}
    </Pressable>
  );
}

/** Text link styled like the Figma cyan inline actions (e.g. "View world map →", "Play response"). */
export function CyanLink({
  label,
  onPress,
  icon,
  trailingIcon,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={8}
      style={({ pressed }) => [styles.cyanLink, pressed && styles.pressed]}
    >
      {icon && <Ionicons name={icon} size={18} color={SOUL_COLORS.cyan} />}
      <Text style={styles.cyanLinkText}>{label}</Text>
      {trailingIcon && <Ionicons name={trailingIcon} size={16} color={SOUL_COLORS.cyan} />}
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Icon well + row card                                                       */
/* -------------------------------------------------------------------------- */

export type SoulIcon =
  | { image: ImageSource | number; size?: number }
  | { ionicon: keyof typeof Ionicons.glyphMap; color?: string };

export function IconWell({ icon, size = 48 }: { icon: SoulIcon; size?: number }) {
  return (
    <View style={[styles.iconWell, { width: size, height: size, borderRadius: size / 2 }]}>
      <LinearGradient
        colors={['rgba(41, 36, 73, 0.95)', 'rgba(13, 24, 52, 0.95)']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
      />
      {'image' in icon ? (
        <ExpoImage
          source={icon.image}
          style={{ width: icon.size ?? size * 0.72, height: icon.size ?? size * 0.72 }}
          contentFit="contain"
        />
      ) : (
        <Ionicons name={icon.ionicon} size={size * 0.46} color={icon.color ?? SOUL_COLORS.cyan} />
      )}
    </View>
  );
}

export function RowCard({
  title,
  subtitle,
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  right,
  selected,
  disabled,
}: {
  title: string;
  subtitle?: string;
  icon?: SoulIcon;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  right?: React.ReactNode;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}. ${subtitle}` : title)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected, disabled: !!disabled }}
      style={({ pressed }) => [pressed && styles.pressed, disabled && { opacity: 0.55 }]}
    >
      <LuminousGlass radius={16} strongBorder={selected} contentStyle={styles.rowCard}>
        {icon && <IconWell icon={icon} />}
        <View style={styles.flex1}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={styles.rowSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          )}
        </View>
        {right ?? (onPress ? <Ionicons name="chevron-forward" size={20} color={SOUL_COLORS.cyan} /> : null)}
      </LuminousGlass>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Chips                                                                      */
/* -------------------------------------------------------------------------- */

export function Chip({
  label,
  selected,
  onPress,
  icon,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: SoulIcon;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        disabled && { opacity: 0.55 },
        pressed && styles.pressed,
      ]}
    >
      {selected && (
        <LinearGradient
          colors={SOUL_GRADIENTS.primary}
          start={{ x: 0, y: 0.3 }}
          end={{ x: 1, y: 0.7 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
        />
      )}
      {icon &&
        ('image' in icon ? (
          <ExpoImage source={icon.image} style={{ width: icon.size ?? 22, height: icon.size ?? 22 }} contentFit="contain" />
        ) : (
          <Ionicons name={icon.ionicon} size={18} color={selected ? '#FFFFFF' : icon.color ?? SOUL_COLORS.cyan} />
        ))}
      <Text style={[styles.chipText, selected && { color: '#FFFFFF' }]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

export const SOUL_INPUT_STYLE: TextStyle = {
  minHeight: 52,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: SOUL_COLORS.inputBorder,
  backgroundColor: SOUL_COLORS.inputBg,
  color: SOUL_COLORS.moonlight,
  paddingHorizontal: 16,
  paddingVertical: 12,
  fontFamily: SANCTUARY_FONTS.sans,
  fontSize: 15,
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  flex1: { flex: 1 },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 16,
    gap: 16,
  },
  contentWide: { maxWidth: 720 },
  pressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },

  eyebrow: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  display: {
    fontFamily: SANCTUARY_FONTS.serif,
    color: SOUL_COLORS.moonlight,
    letterSpacing: -0.4,
  },
  body: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
  },
  fieldLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SOUL_COLORS.moonlight,
  },

  pageTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 2 },
  backBtn: { width: 48, height: 48 },

  cardContent: { padding: 20, gap: 14 },

  btnBase: {
    minHeight: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
    borderWidth: 1,
    borderColor: 'rgba(138, 246, 255, 0.6)',
  },
  btnRadius: { borderRadius: 13 },
  btnFull: { alignSelf: 'stretch' },
  btnHug: { alignSelf: 'flex-start' },
  btnDisabledShell: {
    backgroundColor: SOUL_COLORS.disabledBg,
    borderColor: 'rgba(110, 127, 155, 0.35)',
  },
  btnText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: '#FFFFFF',
  },
  glassBtn: {
    backgroundColor: 'rgba(10, 20, 44, 0.85)',
    borderColor: 'rgba(92, 235, 255, 0.35)',
  },
  glassBtnSelected: {
    borderColor: SOUL_COLORS.cardBorderActive,
    backgroundColor: 'rgba(92, 235, 255, 0.12)',
  },

  cyanLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  cyanLinkText: { fontFamily: SANCTUARY_FONTS.sans, fontWeight: '800', fontSize: 15, color: SOUL_COLORS.cyan },

  iconWell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    overflow: 'hidden',
  },
  rowCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowTitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 16,
    color: SOUL_COLORS.moonlight,
  },
  rowSubtitle: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    color: SOUL_COLORS.muted,
    marginTop: 2,
  },

  chip: {
    minHeight: 44,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.3)',
    backgroundColor: 'rgba(10, 20, 44, 0.85)',
  },
  chipSelected: { borderColor: 'rgba(138, 246, 255, 0.85)' },
  chipText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 15,
    color: SOUL_COLORS.moonlight,
  },
});
