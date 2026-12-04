import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ADULTS_ONLY_MESSAGE, ADULTS_ONLY_TITLE, isUnder18AgeRange } from '@/constants/age';

const AGE_RANGES = [
    { id: '18-30', label: '18 - 30' },
    { id: '30-40', label: '30 - 40' },
    { id: '50-60', label: '50 - 60' },
    { id: 'older', label: 'Older' },
];

interface Props {
    selected: string;
    onSelect: (range: string) => void;
}

export default function StepAge({ selected, onSelect }: Props) {
    const blocked = isUnder18AgeRange(selected);

    return (
        <View style={styles.container}>
            <Text style={styles.title} accessibilityRole="header">How old are you?</Text>
            <View style={styles.notice} accessibilityRole="text">
                <Text style={styles.noticeTitle}>{ADULTS_ONLY_TITLE}</Text>
                <Text style={styles.noticeBody}>{ADULTS_ONLY_MESSAGE}</Text>
            </View>

            {blocked ? (
                <Text style={styles.blocked}>
                    Under 18 isn't available in this beta, so this step can't continue.
                </Text>
            ) : null}

            <View style={styles.list}>
                {AGE_RANGES.map((range) => {
                    const isActive = selected === range.id;
                    return (
                        <Pressable
                            key={range.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isActive }}
                            accessibilityLabel={range.label}
                            style={[styles.card, isActive && styles.activeCard]}
                            onPress={() => onSelect(range.id)}
                        >
                            <Text style={[styles.label, isActive && styles.activeLabel]}>
                                {range.label}
                            </Text>

                            {isActive && (
                                <Ionicons name="checkmark-circle" size={24} color="#5ED5FF" />
                            )}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    title: { fontSize: 28, lineHeight: 34, fontWeight: '900', color: '#fff', marginBottom: 12 },
    notice: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.28)',
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 16,
        marginBottom: 16,
    },
    noticeTitle: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: '#FFFFFF', marginBottom: 6 },
    noticeBody: { fontSize: 15, lineHeight: 22, color: '#F8FAFC' },
    blocked: { fontSize: 15, lineHeight: 22, color: '#FDE68A', marginBottom: 12 },
    list: { gap: 12 },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        minHeight: 64,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    activeCard: {
        backgroundColor: 'rgba(94, 213, 255, 0.1)',
        borderColor: '#5ED5FF',
    },
    label: { fontSize: 18, fontWeight: '600', color: '#E2E8F0' },
    activeLabel: { color: '#fff', fontWeight: '700' },
});
