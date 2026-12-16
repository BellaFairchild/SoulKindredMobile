import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
import {
    COMPANION_CABIN_MANIFEST,
    isAllowedSceneState,
    resolveTimeOfDay,
    type CompanionVisualState,
    type SceneBackdropKind,
    type SceneManifest,
    type TimeOfDayLighting,
} from "@/sanctuary/sceneManifest";
import {
    describeFallbackReason,
    detectDeviceMemoryGb,
    detectWebGLSupport,
    resolveSanctuaryRenderer,
} from "@/sanctuary/rendererCapability";
import { LivingSanctuary3DCanvas } from "@/sanctuary/LivingSanctuary3DCanvas";
import { useAmbientSanctuaryAudio } from "@/sanctuary/ambientAudio";
import { getAppearancePreset, type AppearancePreset } from "../../convex/lib/companionCatalog";

const CABIN_PLATE = require("../../assets/images/cabin_final.png");

type Props = {
    companionName: string;
    appearancePresetId?: string;
    personaPreset?: string;
    manifest?: SceneManifest;
    equippedItemIds?: readonly string[];
    forceReducedMotion?: boolean;
    lowPowerMode?: boolean;
    externalStateCue?: {
        state: CompanionVisualState;
        copy: string;
        seq: number;
    } | null;
};

const LIGHTING_ORDER: readonly TimeOfDayLighting[] = ["dawn", "day", "dusk", "night"];

function SanctuaryBackdropPlate({ kind }: { kind: SceneBackdropKind }) {
    if (kind === "cabin_plate") {
        return (
            <Image
                source={CABIN_PLATE}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
                style={styles.plateImage}
            />
        );
    }

    if (kind === "reflection_lake") {
        return (
            <View style={styles.plateImage}>
                <LinearGradient
                    colors={["#0F172A", "#1E3A5F", "#0E4A5C", "#092536"]}
                    style={StyleSheet.absoluteFill}
                />
                <Svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 360 280"
                    preserveAspectRatio="none"
                    style={StyleSheet.absoluteFill}
                >
                    <Circle cx={110} cy={62} r={22} fill="rgba(224, 242, 254, 0.85)" />
                    <Circle cx={110} cy={62} r={42} fill="rgba(56, 189, 248, 0.16)" />
                    <Path
                        d="M0 155 Q70 110 150 142 T360 132 L360 185 L0 185 Z"
                        fill="rgba(15, 23, 42, 0.72)"
                    />
                    <Rect x={0} y={168} width={360} height={112} fill="rgba(8, 47, 73, 0.82)" />
                    <Ellipse cx={125} cy={205} rx={58} ry={8} fill="none" stroke="rgba(125, 211, 252, 0.45)" strokeWidth={1.6} />
                    <Ellipse cx={125} cy={205} rx={94} ry={14} fill="none" stroke="rgba(125, 211, 252, 0.25)" strokeWidth={1.2} />
                </Svg>
            </View>
        );
    }

    if (kind === "worry_fire") {
        return (
            <View style={styles.plateImage}>
                <LinearGradient
                    colors={["#090D1F", "#1A1636", "#311B2E", "#1A1216"]}
                    style={StyleSheet.absoluteFill}
                />
                <Svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 360 280"
                    preserveAspectRatio="none"
                    style={StyleSheet.absoluteFill}
                >
                    <Circle cx={62} cy={46} r={1.8} fill="#E2E8F0" />
                    <Circle cx={142} cy={32} r={1.4} fill="#FDE68A" />
                    <Circle cx={245} cy={52} r={2} fill="#E2E8F0" />
                    <Circle cx={308} cy={38} r={1.5} fill="#C4B5FD" />
                    <Path
                        d="M0 165 Q95 130 190 158 T360 150 L360 280 L0 280 Z"
                        fill="rgba(15, 13, 24, 0.86)"
                    />
                    <Ellipse cx={124} cy={196} rx={48} ry={16} fill="rgba(251, 146, 60, 0.22)" />
                    <Path
                        d="M124 134 C138 154 148 168 140 186 C134 196 114 196 108 186 C100 168 112 152 124 134 Z"
                        fill="rgba(251, 146, 60, 0.78)"
                    />
                    <Path
                        d="M124 154 C132 166 135 176 131 184 C127 190 121 190 117 184 C113 176 116 166 124 154 Z"
                        fill="rgba(254, 240, 138, 0.88)"
                    />
                </Svg>
            </View>
        );
    }

    if (kind === "serenity_garden") {
        return (
            <View style={styles.plateImage}>
                <LinearGradient
                    colors={["#0D2626", "#134E4A", "#1E5649", "#0F2F28"]}
                    style={StyleSheet.absoluteFill}
                />
                <Svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 360 280"
                    preserveAspectRatio="none"
                    style={StyleSheet.absoluteFill}
                >
                    <Circle cx={92} cy={70} r={44} fill="rgba(167, 243, 208, 0.16)" />
                    <Path
                        d="M0 176 Q100 132 210 166 T360 150 L360 280 L0 280 Z"
                        fill="rgba(6, 78, 59, 0.76)"
                    />
                    <Path
                        d="M42 230 Q74 166 122 146 Q92 186 78 230 Z"
                        fill="rgba(52, 211, 153, 0.42)"
                    />
                    <Path
                        d="M95 236 Q128 178 178 168 Q144 202 128 236 Z"
                        fill="rgba(16, 185, 129, 0.36)"
                    />
                </Svg>
            </View>
        );
    }

    // resting_room: dim, ultra-low-stimulation moonlit nook
    return (
        <View style={styles.plateImage}>
            <LinearGradient
                colors={["#0B1026", "#161B38", "#1E1B3A", "#0C1022"]}
                style={StyleSheet.absoluteFill}
            />
            <Svg
                width="100%"
                height="100%"
                viewBox="0 0 360 280"
                preserveAspectRatio="none"
                style={StyleSheet.absoluteFill}
            >
                <Path
                    d="M66 172 L66 86 Q66 44 106 44 Q146 44 146 86 L146 172 Z"
                    fill="rgba(129, 140, 248, 0.16)"
                    stroke="rgba(196, 181, 253, 0.32)"
                    strokeWidth={2}
                />
                <Circle cx={114} cy={88} r={14} fill="rgba(224, 231, 255, 0.65)" />
                <Rect x={0} y={182} width={360} height={98} fill="rgba(15, 23, 42, 0.72)" />
            </Svg>
        </View>
    );
}

function CompanionMotifIcon({ preset }: { preset: AppearancePreset }) {
    const stroke = preset.glowColor;
    const fill = preset.accentColor;
    if (preset.motif === "hearth") {
        return (
            <Svg width={28} height={28} viewBox="0 0 28 28">
                <Path
                    d="M14 4C14 4 20 9.5 20 15.2C20 18.8 17.3 22 14 22C10.7 22 8 18.8 8 15.2C8 12.6 9.5 10.3 11 8.8C11 10.8 12.2 12 13.5 12C12.5 9.5 14 4 14 4Z"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.4}
                />
            </Svg>
        );
    }
    if (preset.motif === "meadow") {
        return (
            <Svg width={28} height={28} viewBox="0 0 28 28">
                <Path
                    d="M7 20C7 12.5 13 7 21 7C21 15 16 21 8.5 21C7.9 21 7.4 20.6 7 20Z"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.4}
                />
                <Path d="M8 20L16 12" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
            </Svg>
        );
    }
    if (preset.motif === "starlight") {
        return (
            <Svg width={28} height={28} viewBox="0 0 28 28">
                <Path
                    d="M17.5 6.5C13.5 7 10.5 10.5 11 14.8C11.4 18.5 14.5 21.3 18.3 21.3C19.3 21.3 20.2 21.1 21 20.7C17.8 20.5 15.3 17.9 15.3 14.6C15.3 11.4 17.3 8.4 20.2 7.2C19.3 6.7 18.4 6.4 17.5 6.5Z"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.3}
                />
                <Circle cx={9} cy={9.5} r={1.6} fill={stroke} />
            </Svg>
        );
    }
    return (
        <Svg width={28} height={28} viewBox="0 0 28 28">
            <Circle cx={14} cy={12} r={4.5} fill={fill} stroke={stroke} strokeWidth={1.3} />
            <Path
                d="M5 19.5C7.2 18 9.4 18 11.5 19.5C13.6 21 15.8 21 18 19.5C19.7 18.4 21.3 18.2 23 19.2"
                stroke={stroke}
                strokeWidth={1.6}
                strokeLinecap="round"
                fill="none"
            />
        </Svg>
    );
}

export function LivingSanctuaryCanvas({
    companionName,
    appearancePresetId,
    personaPreset,
    manifest = COMPANION_CABIN_MANIFEST,
    equippedItemIds = [],
    forceReducedMotion = false,
    lowPowerMode = false,
    externalStateCue = null,
}: Props) {
    const preset = useMemo(() => getAppearancePreset(appearancePresetId), [appearancePresetId]);
    const ambientAudio = useAmbientSanctuaryAudio(manifest.ambientAudioStemId);
    const [systemReducedMotion, setSystemReducedMotion] = useState(false);
    const [lightingOverride, setLightingOverride] = useState<TimeOfDayLighting | null>(null);
    const [visualState, setVisualState] = useState<CompanionVisualState>("idle");
    const [quietTogether, setQuietTogether] = useState(false);
    const [cueNotice, setCueNotice] = useState("");
    const [webglContextLost, setWebglContextLost] = useState(false);
    const [renderErrorOccurred, setRenderErrorOccurred] = useState(false);
    const [userForced2D, setUserForced2D] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const reducedMotion = forceReducedMotion || lowPowerMode || systemReducedMotion;
    const webglSupported = useMemo(() => detectWebGLSupport(Platform.OS), []);
    const deviceMemoryGb = useMemo(() => detectDeviceMemoryGb(), []);

    const resolution = useMemo(
        () =>
            resolveSanctuaryRenderer({
                manifestRendererType: manifest.rendererType,
                reducedMotion,
                lowPowerMode,
                quietTogether,
                webglSupported,
                webglContextLost,
                renderErrorOccurred,
                deviceMemoryGb,
                userForced2D,
            }),
        [
            manifest.rendererType,
            reducedMotion,
            lowPowerMode,
            quietTogether,
            webglSupported,
            webglContextLost,
            renderErrorOccurred,
            deviceMemoryGb,
            userForced2D,
        ]
    );
    const is3DActive = resolution.activeRenderer === "spatial-3d";
    const canToggle3D =
        manifest.rendererType === "spatial-3d" &&
        !reducedMotion &&
        !lowPowerMode &&
        webglSupported &&
        !webglContextLost &&
        !renderErrorOccurred;
    const activeLighting: TimeOfDayLighting =
        lightingOverride ?? resolveTimeOfDay(new Date().getHours());
    const palette = manifest.lighting[activeLighting];

    const hearthAnim = useRef(new Animated.Value(0)).current;
    const breathAnim = useRef(new Animated.Value(0)).current;
    const waveAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        let mounted = true;
        AccessibilityInfo.isReduceMotionEnabled()
            .then((enabled) => {
                if (mounted) setSystemReducedMotion(Boolean(enabled));
            })
            .catch(() => undefined);
        const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
            setSystemReducedMotion(Boolean(enabled));
        });
        return () => {
            mounted = false;
            sub.remove();
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    useEffect(() => {
        if (reducedMotion) {
            hearthAnim.stopAnimation();
            breathAnim.stopAnimation();
            hearthAnim.setValue(0.35);
            breathAnim.setValue(0);
            return;
        }

        const hearthLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(hearthAnim, {
                    toValue: 1,
                    duration: 1900,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                Animated.timing(hearthAnim, {
                    toValue: 0.2,
                    duration: 2100,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        );
        const breathLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(breathAnim, {
                    toValue: 1,
                    duration: 2800,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
                Animated.timing(breathAnim, {
                    toValue: 0,
                    duration: 2800,
                    easing: Easing.inOut(Easing.sin),
                    useNativeDriver: true,
                }),
            ])
        );

        hearthLoop.start();
        breathLoop.start();
        return () => {
            hearthLoop.stop();
            breathLoop.stop();
        };
    }, [reducedMotion, hearthAnim, breathAnim]);

    function triggerState(nextState: CompanionVisualState, copy: string) {
        if (!isAllowedSceneState(manifest, nextState)) return;
        if (timerRef.current) clearTimeout(timerRef.current);
        setVisualState(nextState);
        setCueNotice(copy);

        if (!reducedMotion && nextState === "greet") {
            Animated.sequence([
                Animated.timing(waveAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
                Animated.timing(waveAnim, { toValue: -1, duration: 220, useNativeDriver: true }),
                Animated.timing(waveAnim, { toValue: 0.6, duration: 200, useNativeDriver: true }),
                Animated.timing(waveAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
            ]).start();
        }

        timerRef.current = setTimeout(() => {
            setVisualState(quietTogether ? "rest" : "idle");
        }, 2600);
    }

    useEffect(() => {
        if (!externalStateCue) return;
        triggerState(externalStateCue.state, externalStateCue.copy);
    }, [externalStateCue?.seq]);

    function toggleQuietTogether() {
        const next = !quietTogether;
        setQuietTogether(next);
        if (next) {
            setVisualState("rest");
            setCueNotice(`Quiet together in ${manifest.title} — no need to type.`);
        } else {
            setVisualState("idle");
            setCueNotice("");
        }
    }

    function cycleLighting() {
        const idx = LIGHTING_ORDER.indexOf(activeLighting);
        const next = LIGHTING_ORDER[(idx + 1) % LIGHTING_ORDER.length];
        setLightingOverride(next);
    }

    const hearthOpacity = hearthAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.16, 0.44],
    });
    const companionTranslateY = breathAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -4],
    });
    const waveRotate = waveAnim.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: ["-7deg", "0deg", "7deg"],
    });

    const stateLabel =
        visualState === "greet"
            ? "Waving hello"
            : visualState === "toss_pebble"
                ? "Watching the ripples"
                : visualState === "release_worry"
                    ? "Releasing to warm embers"
                    : visualState === "listen"
                        ? "Tending the garden"
                        : visualState === "rest"
                            ? lowPowerMode
                                ? "Quiet company · Low power"
                                : "Quiet company"
                            : personaPreset
                                ? `AI companion · ${personaPreset}`
                                : "Your AI companion";

    const primaryHotspot = manifest.hotspots[0];

    const handle3DHotspotTap = useCallback(
        (hotspotId: string) => {
            const spot = manifest.hotspots.find((h) => h.id === hotspotId);
            if (!spot) return;
            const copy =
                spot.id === "companion_wave"
                    ? `${companionName} ${spot.feedbackCopy}`
                    : spot.feedbackCopy;
            triggerState(spot.triggersState, copy);
        },
        [manifest, companionName, quietTogether, reducedMotion]
    );

    const handleContextLost = useCallback(() => {
        setWebglContextLost(true);
        setCueNotice("Switched to calm 2D view to keep things smooth.");
    }, []);

    const handleRenderError = useCallback(() => {
        setRenderErrorOccurred(true);
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.stage}>
                {/* Mandatory static 2D fallback poster (always ready underneath & instant on fallback) */}
                <SanctuaryBackdropPlate kind={manifest.fallbackPoster ?? manifest.backdropKind ?? "cabin_plate"} />

                {/* Real-time Stylized 3D Sanctuary (spatial-3d) with error boundary & context-loss recovery */}
                {is3DActive && (
                    <LivingSanctuary3DCanvas
                        manifest={manifest}
                        lighting={activeLighting}
                        visualState={visualState}
                        preset={preset}
                        equippedItemIds={equippedItemIds}
                        targetFps={resolution.targetFps === 30 ? 30 : 60}
                        particleScale={resolution.particleScale}
                        onHotspotTap={handle3DHotspotTap}
                        onContextLost={handleContextLost}
                        onRenderError={handleRenderError}
                    />
                )}

                {/* Atmospheric time-of-day lighting tint (2D fallback mode) */}
                {!is3DActive && (
                    <LinearGradient
                        pointerEvents="none"
                        colors={[palette.topTint, palette.bottomTint]}
                        style={StyleSheet.absoluteFill}
                    />
                )}

                {/* Soft animated sanctuary glow (2D fallback mode) */}
                {!is3DActive && manifest.anchors.hearthGlow && (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.hearthGlow,
                            {
                                backgroundColor: manifest.glowColor ?? "#F59E0B",
                                left: `${Math.round(manifest.anchors.hearthGlow.x * 100 - 15)}%`,
                                top: `${Math.round(manifest.anchors.hearthGlow.y * 100 - 18)}%`,
                                opacity: reducedMotion ? 0.22 : hearthOpacity,
                            },
                        ]}
                    />
                )}

                {/* Top sanctuary controls: Lighting, Audio Stem, Quiet Together & optional 3D/2D switch */}
                <View style={styles.topHud}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Sanctuary lighting: ${palette.label}. Tap to preview another time of day`}
                        onPress={cycleLighting}
                        style={styles.hudChip}
                    >
                        <Text style={styles.hudChipText}>
                            {manifest.title} · {palette.label}
                        </Text>
                    </Pressable>
                    <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                        {ambientAudio.available && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityState={{ selected: ambientAudio.enabled }}
                                accessibilityLabel={
                                    ambientAudio.enabled
                                        ? `Mute ${ambientAudio.stemLabel} ambient sound`
                                        : `Play ${ambientAudio.stemLabel} ambient sound`
                                }
                                onPress={ambientAudio.toggle}
                                style={[styles.hudChip, ambientAudio.enabled && styles.hudChipActive]}
                            >
                                <Text style={styles.hudChipText}>
                                    {ambientAudio.enabled ? `${ambientAudio.stemLabel} ♪` : "Sound"}
                                </Text>
                            </Pressable>
                        )}
                        {canToggle3D && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                    is3DActive ? "Switch sanctuary to static 2D view" : "Switch sanctuary to live 3D view"
                                }
                                onPress={() => setUserForced2D((prev) => !prev)}
                                style={styles.hudChip}
                            >
                                <Text style={styles.hudChipText}>{is3DActive ? "3D" : "2D"}</Text>
                            </Pressable>
                        )}
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: quietTogether }}
                            accessibilityLabel={quietTogether ? "Leave Quiet Together mode" : "Start Quiet Together mode"}
                            onPress={toggleQuietTogether}
                            style={[styles.hudChip, quietTogether && styles.hudChipActive]}
                        >
                            <Text style={styles.hudChipText}>
                                {quietTogether ? "Quiet Together ✓" : "Quiet Together"}
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* Accessible interactive hotspot (works for TalkBack & tap in both 3D and 2D modes) */}
                {primaryHotspot && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${primaryHotspot.label}. ${primaryHotspot.accessibilityHint}`}
                        onPress={() =>
                            triggerState(primaryHotspot.triggersState, primaryHotspot.feedbackCopy)
                        }
                        style={[styles.hotspot, styles.hearthHotspot]}
                    />
                )}

                {/* Companion badge (always reachable in 2D fallback; accessible wave tap in 3D too) */}
                {!is3DActive && (
                    <Animated.View
                        style={[
                            styles.companionAnchor,
                            {
                                transform: [
                                    { translateY: reducedMotion ? 0 : companionTranslateY },
                                    { rotate: reducedMotion ? "0deg" : waveRotate },
                                ],
                            },
                        ]}
                    >
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Wave hello to ${companionName}`}
                            onPress={() =>
                                triggerState("greet", `${companionName} waves warmly from the armchair.`)
                            }
                            style={[
                                styles.companionBadge,
                                {
                                    backgroundColor: preset.badgeBg,
                                    borderColor: preset.accentColor,
                                },
                            ]}
                        >
                            <CompanionMotifIcon preset={preset} />
                            <Text style={[styles.badgeLabel, { color: preset.glowColor }]} numberOfLines={1}>
                                {preset.label}
                            </Text>
                        </Pressable>
                    </Animated.View>
                )}

                {/* Bottom readable identity & cue bar */}
                <View style={styles.footerOverlay}>
                    <View style={styles.footerRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.companionTitle}>{companionName} is here</Text>
                            <Text style={styles.companionSub}>{stateLabel}</Text>
                        </View>
                        {is3DActive ? (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Wave hello to ${companionName}`}
                                onPress={() =>
                                    triggerState("greet", `${companionName} waves warmly from the armchair.`)
                                }
                                style={styles.staticPill}
                            >
                                <Text style={styles.staticPillText}>
                                    {resolution.targetFps <= 30 ? "3D · 30 FPS" : "Wave · 3D"}
                                </Text>
                            </Pressable>
                        ) : (
                            <View style={styles.staticPill}>
                                <Text style={styles.staticPillText}>
                                    {describeFallbackReason(resolution.fallbackReason)}
                                </Text>
                            </View>
                        )}
                    </View>
                    {!!cueNotice && (
                        <Text accessibilityLiveRegion="polite" style={styles.cueText}>
                            {cueNotice}
                        </Text>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 16,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "rgba(148, 163, 184, 0.24)",
        backgroundColor: "#0D132B",
    },
    stage: {
        minHeight: 276,
        position: "relative",
        justifyContent: "space-between",
    },
    plateImage: {
        ...StyleSheet.absoluteFillObject,
        width: "100%",
        height: "100%",
    },
    hearthGlow: {
        position: "absolute",
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: "#F59E0B",
    },
    topHud: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 8,
        padding: 12,
        flexWrap: "wrap",
    },
    hudChip: {
        backgroundColor: "rgba(13, 19, 43, 0.78)",
        borderWidth: 1,
        borderColor: "rgba(226, 232, 240, 0.28)",
        borderRadius: 999,
        paddingHorizontal: 11,
        paddingVertical: 6,
        minHeight: 34,
        justifyContent: "center",
    },
    hudChipActive: {
        backgroundColor: "rgba(15, 102, 106, 0.92)",
        borderColor: "#2DD4BF",
    },
    hudChipText: {
        color: "#F8FAFC",
        fontSize: 12,
        fontWeight: "700",
    },
    hotspot: {
        position: "absolute",
        minWidth: 52,
        minHeight: 52,
    },
    hearthHotspot: {
        left: "14%",
        top: "44%",
        width: 72,
        height: 76,
    },
    companionAnchor: {
        position: "absolute",
        right: 16,
        top: "38%",
    },
    companionBadge: {
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 1.5,
        minWidth: 88,
        minHeight: 74,
        gap: 4,
    },
    badgeLabel: {
        fontSize: 11,
        fontWeight: "700",
    },
    footerOverlay: {
        padding: 15,
        backgroundColor: "rgba(16, 23, 42, 0.88)",
        gap: 4,
    },
    footerRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    companionTitle: {
        color: "#FFFFFF",
        fontSize: 20,
        fontWeight: "700",
    },
    companionSub: {
        color: "#E2E8F0",
        fontSize: 13,
        marginTop: 2,
    },
    staticPill: {
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 999,
        paddingHorizontal: 9,
        paddingVertical: 4,
    },
    staticPillText: {
        color: "#CBD5E1",
        fontSize: 11,
        fontWeight: "600",
    },
    cueText: {
        color: "#99F6E4",
        fontSize: 13,
        marginTop: 4,
    },
});
