import { devError } from '../../src/lib/log';
import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/useAuth';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { HOME_IMAGES, HOME_SVG_ICONS } from '@/components/home/SanctuaryAssets';
import {
    LuminousGlass,
    SanctuaryAuroraBackdrop,
    SANCTUARY_FONTS,
    SANCTUARY_TOKENS,
} from '@/components/home/LuminousSurface';

function googleCancelledCode(): string | number | undefined {
    if (Platform.OS === 'web') return undefined;
    const { statusCodes } = require('@react-native-google-signin/google-signin') as {
        statusCodes: { SIGN_IN_CANCELLED: string | number };
    };
    return statusCodes.SIGN_IN_CANCELLED;
}

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login, signInWithGoogle } = useAuth();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const handleLogin = async () => {
        try {
            setError('');
            await login(email.trim(), password);
            router.replace('/(drawer)/(tabs)');
        } catch (e: any) {
            devError('Login failed');
            if (e.code === 'auth/invalid-credential' || e.message?.includes('invalid-credential')) {
                setError('Incorrect email or password. Please try again or Sign Up.');
            } else if (e.code === 'auth/user-not-found') {
                setError('No account found with this email. Please Sign Up.');
            } else if (e.code === 'auth/wrong-password') {
                setError('Incorrect password.');
            } else if (e.code === 'auth/too-many-requests') {
                setError('Too many failed attempts. Please try again later.');
            } else {
                setError((e.message || 'Sign in failed').replace('Firebase: Error (', '').replace(').', ''));
            }
        }
    };

    const handleGoogleSignIn = async () => {
        try {
            setError('');
            await signInWithGoogle();
            router.replace('/');
        } catch (e: any) {
            devError('Google sign-in failed');
            if (Platform.OS !== 'web' && e.code === googleCancelledCode()) {
                // Ignore cancellation
            } else if (e.code === 'auth/invalid-credential' || e.message?.includes('invalid-credential')) {
                setError('Configuration Error: Add SHA-1 fingerprint to Console.');
            } else {
                setError((e.message || 'Google sign-in is not available yet.').replace('Firebase: Error (', '').replace(').', ''));
            }
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar style="light" />
            <SanctuaryAuroraBackdrop />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.flex}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: Math.max(insets.bottom, 24) + 24 },
                    ]}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.centerColumn}>
                        {/* Brand Header */}
                        <View style={styles.brandRow}>
                            <View style={styles.brandBadge}>
                                <LinearGradient
                                    colors={['#1B3E78', '#142D5B', '#0D1B3D']}
                                    start={{ x: 0.2, y: 0.1 }}
                                    end={{ x: 0.8, y: 0.9 }}
                                    style={StyleSheet.absoluteFill}
                                />
                                <ExpoImage
                                    source={HOME_IMAGES.brandMark}
                                    style={styles.brandArt}
                                    contentFit="cover"
                                />
                            </View>
                            <Text style={styles.brandWordmark}>
                                SoulKindred<Text style={styles.cyanAccent}>.</Text>
                            </Text>
                        </View>

                        <View style={styles.eyebrowRow}>
                            <ExpoImage
                                source={HOME_SVG_ICONS.moon.source}
                                style={{ width: 18, height: 18 }}
                                contentFit="contain"
                            />
                            <Text style={styles.eyebrowText}>YOUR LITTLE CORNER OF THE UNIVERSE</Text>
                        </View>

                        <Text style={styles.heroHeading}>
                            Welcome back<Text style={styles.cyanAccent}>.</Text>
                        </Text>
                        <Text style={styles.heroSubtitle}>
                            Make yourself at home. Sign in to step into your sanctuary.
                        </Text>

                        {/* Luminous Glass Auth Card */}
                        <LuminousGlass
                            radius={24}
                            showTopLightPass
                            style={styles.card}
                            contentStyle={styles.cardContent}
                        >
                            {/* Email Input */}
                            <View style={styles.inputContainer}>
                                <Text style={styles.inputLabel}>Email</Text>
                                <View style={styles.inputField}>
                                    <Ionicons name="mail-outline" size={20} color={SANCTUARY_TOKENS.cyanSoft} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="hello@soulkindred.com"
                                        placeholderTextColor="rgba(166, 202, 226, 0.55)"
                                        value={email}
                                        onChangeText={setEmail}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                    />
                                </View>
                            </View>

                            {/* Password Input */}
                            <View style={styles.inputContainer}>
                                <Text style={styles.inputLabel}>Password</Text>
                                <View style={styles.inputField}>
                                    <Ionicons name="lock-closed-outline" size={20} color={SANCTUARY_TOKENS.cyanSoft} style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Enter your password"
                                        placeholderTextColor="rgba(166, 202, 226, 0.55)"
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry
                                    />
                                </View>
                            </View>

                            {/* Error Message */}
                            {error ? (
                                <View style={styles.errorContainer}>
                                    <Ionicons name="alert-circle" size={20} color="#FDA4AF" />
                                    <Text style={styles.errorText}>{error}</Text>
                                </View>
                            ) : null}

                            {/* Primary Gradient CTA */}
                            <Pressable
                                style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}
                                onPress={handleLogin}
                                accessibilityRole="button"
                                accessibilityLabel="Sign In"
                            >
                                <LinearGradient
                                    colors={SANCTUARY_TOKENS.ctaGradient}
                                    locations={[0.06, 0.48, 0.94]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={styles.gradientButton}
                                >
                                    <Text style={styles.loginButtonText}>Sign In</Text>
                                    <ExpoImage
                                        source={HOME_SVG_ICONS.arrowWhite.source}
                                        style={{ width: 20, height: 20 }}
                                        contentFit="contain"
                                    />
                                </LinearGradient>
                            </Pressable>

                            {/* Divider */}
                            <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>or</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            {/* Google Sign In */}
                            <Pressable
                                style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]}
                                onPress={handleGoogleSignIn}
                                accessibilityRole="button"
                                accessibilityLabel="Continue with Google"
                            >
                                <Ionicons name="logo-google" size={19} color={SANCTUARY_TOKENS.cyanSoft} />
                                <Text style={styles.googleButtonText}>Continue with Google</Text>
                            </Pressable>

                            {/* Sign Up Link */}
                            <View style={styles.signupContainer}>
                                <Text style={styles.signupText}>New to SoulKindred? </Text>
                                <Pressable
                                    onPress={() => router.push('/(auth)/signup')}
                                    hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                                >
                                    <Text style={styles.signupLink}>Create an account</Text>
                                </Pressable>
                            </View>
                        </LuminousGlass>

                        <Text style={styles.footerTagline}>Calm. Caring. Connections.</Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    container: {
        flex: 1,
        backgroundColor: SANCTUARY_TOKENS.bgBase,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: 24,
    },
    centerColumn: {
        width: '100%',
        maxWidth: 440,
        alignSelf: 'center',
        alignItems: 'center',
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 20,
    },
    brandBadge: {
        width: 46,
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(103, 243, 255, 0.53)',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    brandArt: {
        width: 38,
        height: 38,
    },
    brandWordmark: {
        fontFamily: SANCTUARY_FONTS.serif,
        fontSize: 30,
        letterSpacing: -0.7,
        color: SANCTUARY_TOKENS.textPrimary,
    },
    cyanAccent: {
        color: SANCTUARY_TOKENS.cyan,
    },
    eyebrowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    eyebrowText: {
        fontFamily: SANCTUARY_FONTS.sans,
        fontWeight: '800',
        fontSize: 12,
        letterSpacing: 1.8,
        color: SANCTUARY_TOKENS.cyan,
    },
    heroHeading: {
        fontFamily: SANCTUARY_FONTS.serif,
        fontSize: 40,
        lineHeight: 46,
        letterSpacing: -1.1,
        color: SANCTUARY_TOKENS.textPrimary,
        textAlign: 'center',
    },
    heroSubtitle: {
        fontFamily: SANCTUARY_FONTS.sans,
        fontSize: 15,
        lineHeight: 22,
        color: SANCTUARY_TOKENS.textMuted,
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 24,
    },
    card: {
        width: '100%',
    },
    cardContent: {
        padding: 24,
    },
    inputContainer: {
        marginBottom: 16,
    },
    inputLabel: {
        fontFamily: SANCTUARY_FONTS.sans,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.4,
        color: SANCTUARY_TOKENS.cyanSoft,
        marginBottom: 8,
    },
    inputField: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(6, 14, 32, 0.72)',
        borderRadius: 12,
        paddingHorizontal: 14,
        minHeight: 48,
        borderWidth: 1,
        borderColor: 'rgba(92, 235, 255, 0.28)',
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        fontFamily: SANCTUARY_FONTS.sans,
        fontSize: 15,
        color: SANCTUARY_TOKENS.textPrimary,
        paddingVertical: 12,
    },
    errorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(244, 63, 94, 0.16)',
        borderWidth: 1,
        borderColor: 'rgba(253, 164, 175, 0.35)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 16,
        gap: 8,
    },
    errorText: {
        fontFamily: SANCTUARY_FONTS.sans,
        color: '#FECDD3',
        fontSize: 13,
        flex: 1,
    },
    loginButton: {
        marginTop: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: SANCTUARY_TOKENS.ctaBorder,
        overflow: 'hidden',
        ...Platform.select({
            web: {
                boxShadow: '0px 0px 20px 0px rgba(82, 235, 255, 0.45), 0px 6px 20px 0px rgba(168, 85, 247, 0.55)',
            } as any,
        }),
    },
    gradientButton: {
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    loginButtonText: {
        fontFamily: SANCTUARY_FONTS.sans,
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(92, 235, 255, 0.2)',
    },
    dividerText: {
        marginHorizontal: 14,
        fontFamily: SANCTUARY_FONTS.sans,
        color: SANCTUARY_TOKENS.textMuted,
        fontSize: 13,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: 'rgba(21, 43, 84, 0.65)',
        minHeight: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(92, 235, 255, 0.32)',
    },
    googleButtonText: {
        fontFamily: SANCTUARY_FONTS.sans,
        fontSize: 15,
        fontWeight: '700',
        color: SANCTUARY_TOKENS.textPrimary,
    },
    signupContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 20,
    },
    signupText: {
        fontFamily: SANCTUARY_FONTS.sans,
        color: SANCTUARY_TOKENS.textMuted,
        fontSize: 14,
    },
    signupLink: {
        fontFamily: SANCTUARY_FONTS.sans,
        color: SANCTUARY_TOKENS.cyan,
        fontSize: 14,
        fontWeight: '700',
    },
    footerTagline: {
        fontFamily: SANCTUARY_FONTS.serif,
        fontSize: 16,
        color: SANCTUARY_TOKENS.textMuted,
        marginTop: 24,
    },
    pressed: {
        opacity: 0.85,
        transform: [{ scale: 0.985 }],
    },
});
