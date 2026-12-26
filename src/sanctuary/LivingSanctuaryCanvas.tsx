import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Image as ExpoImage } from "expo-image";
import { SANCTUARY_ARTWORK } from "@/sanctuary/sanctuaryArtwork";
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
import { getAppearancePreset, type AppearancePreset } from "../../convex/lib/companionCatalog";
import { resolveWorryFireStillModule } from "./worryFireStillModules";

const CABIN_PLATE = require("../../assets/images/cabin_final.png");

export type LivingSanctuaryCanvasProps = {
    companionName: string;
    appearancePresetId?: string;
    personaPreset?: string;
    manifest?: SceneManifest;
    forceReducedMotion?: boolean;
    lowPowerMode?: boolean;
    hideBackdrop?: boolean;
    fillParent?: boolean;
    gizmoPreviewAvailable?: boolean;
    gizmoVisible?: boolean;
    onToggleGizmo?: () => void;
    ariaPreviewAvailable?: boolean;
    ariaVisible?: boolean;
    onToggleAria?: () => void;
    externalStateCue?: {
        state: CompanionVisualState;
        copy: string;
        seq: number;
    } | null;
};

type Props = LivingSanctuaryCanvasProps;

const LIGHTING_ORDER: readonly TimeOfDayLighting[] = ["dawn", "day", "dusk", "night"];

function SanctuaryBackdropPlate({
    kind,
    timeOfDay,
}: {
    kind: SceneBackdropKind;
    timeOfDay: TimeOfDayLighting;
}) {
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
            <Image
                source={resolveWorryFireStillModule(timeOfDay)}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
                accessibilityLabel={`Worry Fire ${timeOfDay} campfire`}
                style={styles.plateImage}
            />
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
    forceReducedMotion = false,
    lowPowerMode = false,
    hideBackdrop = false,
    fillParent = false,
    gizmoPreviewAvailable = false,
    gizmoVisible = false,
    onToggleGizmo,
    ariaPreviewAvailable = false,
    ariaVisible = false,
    onToggleAria,
    externalStateCue = null,
}: Props) {
    const preset = useMemo(() => getAppearancePreset(appearancePresetId), [appearancePresetId]);
    const [systemReducedMotion, setSystemReducedMotion] = useState(false);
    const [clockHour, setClockHour] = useState(() => new Date().getHours());
    const [lightingOverride, setLightingOverride] = useState<TimeOfDayLighting | null>(null);
    const [visualState, setVisualState] = useState<CompanionVisualState>("idle");
    const [quietTogether, setQuietTogether] = useState(false);
    const [cueNotice, setCueNotice] = useState("");
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const artwork = manifest.previewArtworkId ? SANCTUARY_ARTWORK[manifest.previewArtworkId] : null;
    const reducedMotion = forceReducedMotion || lowPowerMode || systemReducedMotion || Boolean(artwork);
    const activeLighting: TimeOfDayLighting =
        lightingOverride ?? resolveTimeOfDay(clockHour);
    const palette = manifest.lighting[activeLighting];
    const showingWorryFireStill =
        !hideBackdrop && manifest.backdropKind === "worry_fire";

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
        let timeout: ReturnType<typeof setTimeout> | null = null;
        const scheduleNextHour = () => {
            const now = new Date();
            const msUntilNextHour =
                (60 - now.getMinutes()) * 60_000 -
                now.getSeconds() * 1000 -
                now.getMilliseconds() +
                50;
            timeout = setTimeout(() => {
                setClockHour(new Date().getHours());
                scheduleNextHour();
            }, Math.max(msUntilNextHour, 250));
        };
        setClockHour(new Date().getHours());
        scheduleNextHour();
        return () => {
            if (timeout) clearTimeout(timeout);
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

    return (
        <View style={[styles.container, fillParent && styles.containerFill, hideBackdrop && styles.containerOverlay]}>
            <View style={[
                styles.stage,
                artwork && styles.artworkStage,
                showingWorryFireStill && styles.stagePortrait,
                fillParent && styles.stageFill,
            ]}>
                {!hideBackdrop && (artwork ? (
                    <ExpoImage source={artwork.mobile} contentFit="cover" style={styles.plateImage}
                        accessible accessibilityRole="image" accessibilityLabel={artwork.description} />
                ) : <SanctuaryBackdropPlate kind={manifest.backdropKind ?? "cabin_plate"} timeOfDay={activeLighting} />)}

                {/* Skip tint on approved artwork and Worry Fire stills; preserve the live 3D overlay. */}
                {!artwork && !showingWorryFireStill && (
                    <LinearGradient pointerEvents="none" colors={[palette.topTint, palette.bottomTint]} style={StyleSheet.absoluteFill} />
                )}

                {/* Soft 2D sanctuary glow. Live 3D uses a localized hearth light instead of this overlay. */}
                {!hideBackdrop && !artwork && manifest.anchors.hearthGlow && !showingWorryFireStill && (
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

                {/* Top sanctuary controls: Lighting & Quiet Together */}
                <View style={styles.topHud}>
                    {artwork ? (
                        <View style={styles.hudChip}><Text style={styles.hudChipText}>
                            {manifest.title} · Artwork preview
                        </Text></View>
                    ) : <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Sanctuary lighting: ${palette.label}. Tap to preview another time of day`}
                        onPress={cycleLighting}
                        style={styles.hudChip}
                    >
                        <Text style={styles.hudChipText}>
                            {manifest.title} · {palette.label}
                        </Text>
                    </Pressable>}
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
                    {gizmoPreviewAvailable && onToggleGizmo ? (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: gizmoVisible }}
                            accessibilityLabel={gizmoVisible ? "Hide Gizmo" : "Show Gizmo"}
                            onPress={onToggleGizmo}
                            style={[styles.hudChip, gizmoVisible && styles.hudChipActive]}
                        >
                            <Text style={styles.hudChipText}>
                                {gizmoVisible ? "Hide Gizmo" : "Show Gizmo"}
                            </Text>
                        </Pressable>
                    ) : null}
                    {ariaPreviewAvailable && onToggleAria ? (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: ariaVisible }}
                            accessibilityLabel={ariaVisible ? "Hide Aria" : "Show Aria"}
                            onPress={onToggleAria}
                            style={[styles.hudChip, ariaVisible && styles.hudChipActive]}
                        >
                            <Text style={styles.hudChipText}>
                                {ariaVisible ? "Hide Aria" : "Show Aria"}
                            </Text>
                        </Pressable>
                    ) : null}
                </View>

                {/* Interactive manifest hotspot */}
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

                {/* Stylized 2.5D Companion presence anchored by the armchair */}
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
                            triggerState("greet", artwork ? `${companionName} is here with you.` : `${companionName} waves warmly from the armchair.`)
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

                {/* Bottom readable identity & cue bar */}
                <View style={styles.footerOverlay}>
                    <View style={styles.footerRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.companionTitle}>{companionName} is here</Text>
                            <Text style={styles.companionSub}>{stateLabel}</Text>
                        </View>
                        {reducedMotion && (
                            <View style={styles.staticPill}>
                                <Text style={styles.staticPillText}>{artwork ? "Illustrated scene" : "Calm static"}</Text>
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
    containerFill: {
        flex: 1,
        height: "100%",
    },
    containerOverlay: {
        backgroundColor: "transparent",
        borderWidth: 0,
    },
    stage: {
        minHeight: 276,
        position: "relative",
        justifyContent: "space-between",
    },
    artworkStage: {
        width: "100%",
        aspectRatio: 9 / 16,
        minHeight: 420,
    },
    stagePortrait: {
        width: "100%",
        aspectRatio: 9 / 16,
        minHeight: 420,
        backgroundColor: "#0D132B",
    },
    stageFill: {
        flex: 1,
        minHeight: 276,
        height: "100%",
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
