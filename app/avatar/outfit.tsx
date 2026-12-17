import React, { useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, Linking, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSoulKindred } from '@/state/useSoulKindred';
import { extractRpmId } from '@/utils/rpm';
import { rpm2dUrl } from '@/utils/rpm2d';
import { cacheRpmIcon, rpmIconKey } from '@/services/cache/rpmIconCache';
import {
  LuminousGlass,
  SanctuaryAuroraBackdrop,
  SANCTUARY_FONTS,
  SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';
import { SanctuarySubHeader } from '@/components/home/SanctuaryTopHeader';

function isAllowedRpmHost(rawUrl: string, exactHost?: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (exactHost) return parsed.hostname === exactHost;
    return parsed.hostname === 'readyplayer.me' || parsed.hostname.endsWith('.readyplayer.me');
  } catch {
    return false;
  }
}

export default function OutfitCreator() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const rpmAvatarId = useSoulKindred((s) => s.rpmAvatarId);
  const setFriend = useSoulKindred((s) => s.setFriend);
  const [version, bumpVersion] = React.useState(1);

  const creatorUrl = useMemo(() => {
    const base = 'https://soulkindred.readyplayer.me/avatar?frameApi';
    return rpmAvatarId ? `${base}&id=${rpmAvatarId}` : base;
  }, [rpmAvatarId]);

  const onMessage = async (event: any) => {
    try {
      const raw = event?.nativeEvent?.data;
      if (!raw) return;

      let msg: any = raw;
      if (typeof raw === 'string' && raw.trim().startsWith('{')) msg = JSON.parse(raw);

      const eventName = msg?.eventName;
      const data = msg?.data ?? msg;

      if (eventName === 'v1.frame.ready') return;

      const glbUrl =
        (eventName === 'v1.avatar.exported' && data?.url) ||
        data?.url ||
        data?.avatarUrl ||
        (typeof data === 'string' ? data : undefined);

      if (!glbUrl || typeof glbUrl !== 'string') return;
      if (!isAllowedRpmHost(glbUrl, 'models.readyplayer.me')) return;

      const id = extractRpmId(glbUrl);
      if (!id) return;

      const glb = `https://models.readyplayer.me/${id}.glb`;
      const remoteIcon = rpm2dUrl(id);

      const nextVersion = version + 1;
      bumpVersion(nextVersion);

      const localIcon = await cacheRpmIcon(remoteIcon, rpmIconKey(id, nextVersion));
      setFriend({ id, glbUrl: glb, iconUrl: localIcon });
      router.back();
    } catch {
      // Ignore malformed frame messages safely
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SanctuaryAuroraBackdrop />
      <SanctuarySubHeader
        kicker="COMPANION STYLE"
        title="Change Outfit"
        accentColor={SANCTUARY_TOKENS.cyan}
      />

      {Platform.OS === 'web' ? (
        <View style={styles.webWrap}>
          <LuminousGlass radius={26} showTopLightPass contentStyle={styles.webCard}>
            <View style={styles.iconCircle}>
              <Ionicons name="shirt-outline" size={28} color={SANCTUARY_TOKENS.cyan} />
            </View>
            <Text style={styles.webTitle}>3D Avatar Studio</Text>
            <Text style={styles.webSub}>
              Interactive 3D outfit customization runs inside the SoulKindred iOS and Android app.
              You can also preview Ready Player Me directly or customize your companion settings
              here.
            </Text>
            <Pressable
              onPress={() => router.replace('/(drawer)/companion')}
              style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
            >
              <LinearGradient
                colors={SANCTUARY_TOKENS.ctaGradient}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.ctaGrad}
              >
                <Text style={styles.ctaText}>Back to Companion Settings</Text>
              </LinearGradient>
            </Pressable>
          </LuminousGlass>
        </View>
      ) : (
        <>
          <WebView
            source={{ uri: creatorUrl }}
            onMessage={onMessage}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            javaScriptCanOpenWindowsAutomatically
            setSupportMultipleWindows={false}
            originWhitelist={['https://*']}
            onShouldStartLoadWithRequest={(req) => {
              const url = req.url ?? '';
              if (!isAllowedRpmHost(url) && url.startsWith('https://')) {
                Linking.openURL(url);
                return false;
              }
              return isAllowedRpmHost(url);
            }}
            style={styles.webview}
          />
          <View style={[styles.hintBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Text style={styles.hint}>
              Export your avatar in the studio to update your companion instantly.
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SANCTUARY_TOKENS.bgBase },
  webview: { flex: 1 },
  hintBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: 'rgba(7, 14, 32, 0.9)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(92, 235, 255, 0.18)',
  },
  hint: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '700',
    fontSize: 12,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  webWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  webCard: { padding: 26, alignItems: 'center', gap: 14 },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: 'rgba(92, 235, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(92, 235, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webTitle: {
    fontFamily: SANCTUARY_FONTS.serif,
    fontSize: 26,
    color: SANCTUARY_TOKENS.textPrimary,
  },
  webSub: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontSize: 14,
    lineHeight: 21,
    color: SANCTUARY_TOKENS.textMuted,
    textAlign: 'center',
  },
  ctaWrap: {
    width: '100%',
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: SANCTUARY_TOKENS.ctaBorder,
    marginTop: 6,
  },
  ctaGrad: { height: 50, alignItems: 'center', justifyContent: 'center' },
  ctaText: {
    fontFamily: SANCTUARY_FONTS.sans,
    fontWeight: '800',
    fontSize: 15,
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
});
