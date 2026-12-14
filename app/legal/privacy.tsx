import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/context/AppTheme';
import { Stack } from 'expo-router';

export default function PrivacyPolicyScreen() {
    const { theme } = useTheme() as any;

    return (
        <View style={[styles.container, { backgroundColor: theme.appBackground }]}>
            <Stack.Screen options={{ title: "Privacy Policy", headerBackTitle: "Back" }} />
            {/* Gradient removed to fix visibility in light mode */}

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Privacy Policy</Text>
                <Text style={[styles.date, { color: theme.secondaryText }]}>Last Updated: December 13, 2026</Text>

                <Text style={[styles.p, { color: theme.text }]}>
                    At <Text style={styles.bold}>Soul Kindred</Text>, we believe your journey with your AI companion is sacred. We are committed to protecting your privacy and ensuring you understand exactly how your data is used.
                </Text>

                <Text style={[styles.h2, { color: theme.primaryText }]}>1. What We Collect (and Why)</Text>
                <Text style={[styles.p, { color: theme.text }]}>We only collect what is necessary to bring your companion to life:</Text>

                <View style={styles.bullet}>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Account Info:</Text> Name, email, and sign-in details (via Clerk).</Text>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Chats and reflections:</Text> Chat text, journal entries and mood check-ins are stored with your account. Voice is off in the beta.</Text>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Days Together:</Text> If you choose Say Hello, we save the check-in time, time zone, local date and lifetime total with your account. This progress stays separate from chats and reflections and is not sent to AI providers.</Text>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Companion Settings:</Text> Your companion name and personality. We keep an eligibility confirmation, not your birth date.</Text>
                </View>

                <Text style={[styles.h2, { color: theme.primaryText }]}>2. How We Use AI</Text>
                <Text style={[styles.p, { color: theme.text }]}>
                    • <Text style={styles.bold}>Processing:</Text> Chat text is sent to Anthropic to generate replies and may be sent to OpenAI for matching relevant memories. Journal entries and mood check-ins are not sent by those features.{"\n"}

                </Text>

                <Text style={[styles.h2, { color: theme.primaryText }]}>3. Who Sees Your Data?</Text>
                <Text style={[styles.p, { color: theme.text }]}>We do not sell your data. We share only with essential partners:</Text>
                <View style={styles.bullet}>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Anthropic and OpenAI:</Text> For the text chat functions described above.</Text>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Convex:</Text> The app's backend, for secure storage.</Text>
                    <Text style={[styles.bulletPoint, { color: theme.text }]}>• <Text style={styles.bold}>Clerk:</Text> For sign-in and account management.</Text>
                </View>

                <Text style={[styles.h2, { color: theme.primaryText }]}>4. Your Rights</Text>
                <Text style={[styles.p, { color: theme.text }]}>
                    • <Text style={styles.bold}>Delete:</Text> In Settings, you can request deletion of your account and its app data. Access is blocked while deletion is processed.{"\n"}
                    • <Text style={styles.bold}>Erase memories:</Text> Settings can clear saved companion memories without deleting your journal or chat history.{"\n"}
                    • <Text style={styles.bold}>Export:</Text> Contact support for a copy of your data.
                </Text>

                <Text style={[styles.h2, { color: theme.primaryText }]}>5. Safety & Limitations</Text>
                <Text style={[styles.p, { color: theme.text }]}>
                    The AI may make mistakes ("hallucinations"). Soul Kindred is for companionship, not professional medical or mental health advice.
                </Text>

                <Text style={[styles.h2, { color: theme.primaryText }]}>6. Contact Us</Text>
                <Text style={[styles.p, { color: theme.text }]}>
                    Questions? Email us at:{"\n"}
                    <Text style={[styles.bold, { color: theme.accentText }]}>support@soulkindred.com</Text>
                </Text>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: { padding: 24, paddingBottom: 60 },
    title: { fontSize: 32, fontWeight: '800', marginBottom: 8 },
    date: { fontSize: 14, marginBottom: 24 },
    h2: { fontSize: 20, fontWeight: '700', marginTop: 24, marginBottom: 12 },
    p: { fontSize: 16, lineHeight: 24, marginBottom: 12, opacity: 0.9 },
    bullet: { marginLeft: 8, marginBottom: 12 },
    bulletPoint: { fontSize: 16, lineHeight: 24, marginBottom: 6, opacity: 0.9 },
    bold: { fontWeight: '700' },
});
