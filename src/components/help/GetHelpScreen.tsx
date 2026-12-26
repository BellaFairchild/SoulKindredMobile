import React, { useEffect } from 'react';
import { stopSanctuaryAmbient } from '@/audio/sanctuaryAmbientPlayer';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

async function openLink(url: string, fallback: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Please use this number', fallback);
  }
}

type ActionProps = {
  label: string;
  accessibilityLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  tone?: 'solid' | 'outline' | 'emergency';
};

function HelpAction({
  label,
  accessibilityLabel,
  icon,
  onPress,
  tone = 'solid',
}: ActionProps) {
  if (tone === 'solid') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.solidWrap, pressed && styles.pressed]}
      >
        <LinearGradient
          colors={['#0D9488', '#0B8DB5', '#2563EB']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.solidGrad}
        >
          <Ionicons name={icon} size={20} color="#FFFFFF" />
          <Text style={styles.solidLabel}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  if (tone === 'emergency') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.emergencyBtn, pressed && styles.pressed]}
      >
        <Ionicons name={icon} size={20} color="#FFFFFF" />
        <Text style={styles.solidLabel}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={19} color={SANCTUARY_TOKENS.cyanBright} />
      <Text style={styles.outlineLabel}>{label}</Text>
    </Pressable>
  );
}

export default function GetHelpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;

  useEffect(() => {
    void stopSanctuaryAmbient("get_help");
  }, []);

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="24/7 HUMAN SUPPORT"
        title="Get help"
        accentColor="#2DD4BF"
        onBack={goBack}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, isWide ? styles.maxWide : styles.maxMobile]}>
          {/* Calm Intro Card */}
          <LuminousGlass radius={24} showTopLightPass contentStyle={styles.heroCard}>
            <View style={styles.heroBadge}>
              <Ionicons name="shield-checkmark" size={16} color="#5EEAD4" />
              <Text style={styles.heroBadgeText}>ALWAYS FREE · CONFIDENTIAL</Text>
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              You are not alone<Text style={{ color: '#2DD4BF' }}>.</Text>
            </Text>
            <Text style={styles.lead}>
              If you are hurting or in danger, please reach a real person. These lines are free and
              confidential. Soul Kindred is not a crisis service.
            </Text>
          </LuminousGlass>

          {/* 988 Card */}
          <LuminousGlass radius={24} strongBorder contentStyle={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, styles.tealIcon]}>
                <Ionicons name="call" size={20} color="#5EEAD4" />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.cardKicker}>CANADA & UNITED STATES · 24/7</Text>
                <Text style={styles.cardTitle}>988 Suicide Crisis Helpline</Text>
              </View>
            </View>
            <Text style={styles.cardBody}>
              Call or text anytime. Free, confidential support from trained crisis responders, 24
              hours a day.
            </Text>
            <View style={styles.actionGroup}>
              <HelpAction
                label="Call 988"
                icon="call-outline"
                accessibilityLabel="Call 988, the Suicide Crisis Helpline, in Canada and the United States"
                onPress={() => openLink('tel:988', 'Call 988.')}
                tone="solid"
              />
              <HelpAction
                label="Text 988"
                icon="chatbubble-ellipses-outline"
                accessibilityLabel="Text 988, the Suicide Crisis Helpline, in Canada and the United States"
                onPress={() => openLink('sms:988', 'Text 988.')}
                tone="outline"
              />
            </View>
          </LuminousGlass>

          {/* 911 Card */}
          <LuminousGlass
            radius={24}
            style={styles.emergencyCardBorder}
            contentStyle={styles.card}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, styles.redIcon]}>
                <Ionicons name="alert-circle" size={22} color="#FCA5A5" />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.cardKicker, { color: '#FCA5A5' }]}>EMERGENCY SERVICES</Text>
                <Text style={styles.cardTitle}>Immediate danger</Text>
              </View>
            </View>
            <Text style={styles.cardBody}>
              If you or someone else is in danger right now, call emergency services. In Canada and
              the United States that number is 911.
            </Text>
            <HelpAction
              label="Call 911"
              icon="warning-outline"
              accessibilityLabel="Call 911 for immediate danger"
              tone="emergency"
              onPress={() => openLink('tel:911', 'Call 911.')}
            />
          </LuminousGlass>

          {/* International Card */}
          <LuminousGlass radius={24} contentStyle={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIcon, styles.cyanIcon]}>
                <Ionicons name="globe-outline" size={21} color={SANCTUARY_TOKENS.cyan} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.cardKicker}>INTERNATIONAL DIRECTORY</Text>
                <Text style={styles.cardTitle}>Somewhere else in the world</Text>
              </View>
            </View>
            <Text style={styles.cardBody}>
              Find a free, confidential local helpline for your country at findahelpline.com.
            </Text>
            <HelpAction
              label="Find a local line"
              icon="open-outline"
              accessibilityLabel="Find a local helpline at findahelpline.com"
              tone="outline"
              onPress={() =>
                openLink(
                  'https://findahelpline.com',
                  'Open findahelpline.com in your browser.'
                )
              }
            />
          </LuminousGlass>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SANCTUARY_TOKENS.bgBase,
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
  },
  container: {
    alignSelf: 'center',
    width: '100%',
    gap: 16,
  },
  maxWide: {
    maxWidth: 760,
    paddingHorizontal: 28,
  },
  maxMobile: {
    paddingHorizontal: 16,
  },
  heroCard: {
    padding: 22,
    gap: 10,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.45)',
  },
  heroBadgeText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.3,
    color: '#5EEAD4',
  },
  title: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 30,
    lineHeight: 36,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  lead: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 16,
    lineHeight: 24,
    color: '#D7E9F7',
  },
  card: {
    padding: 20,
    gap: 14,
  },
  emergencyCardBorder: {
    borderColor: 'rgba(248, 113, 113, 0.55)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  tealIcon: {
    backgroundColor: 'rgba(45, 212, 191, 0.15)',
    borderColor: 'rgba(45, 212, 191, 0.5)',
  },
  redIcon: {
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    borderColor: 'rgba(248, 113, 113, 0.55)',
  },
  cyanIcon: {
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderColor: 'rgba(92, 235, 255, 0.45)',
  },
  cardKicker: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 1.4,
    color: '#5EEAD4',
  },
  cardTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 22,
    lineHeight: 28,
    color: SANCTUARY_TOKENS.textPrimary,
    marginTop: 2,
  },
  cardBody: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 15,
    lineHeight: 23,
    color: '#D7E9F7',
  },
  actionGroup: {
    gap: 10,
  },
  solidWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(138, 246, 255, 0.75)',
  },
  solidGrad: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18,
  },
  emergencyBtn: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: '#B91C1C',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18,
  },
  outlineBtn: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(13, 27, 56, 0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 255, 0.55)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 18,
  },
  solidLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 17,
    color: '#FFFFFF',
  },
  outlineLabel: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 17,
    color: '#F2FAFF',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
});
