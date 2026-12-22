import React, { useState } from "react";
import { ActivityIndicator, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import * as Clipboard from "expo-clipboard";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { useTheme } from "@/context/AppTheme";
import { Action, Copy, Screen } from "@/components/beta/Parts";
import {
    MAX_MEMORY_CONTENT_CHARS,
    MEMORY_CATEGORIES,
    MEMORY_CATEGORY_LABELS,
    type MemoryCategory,
} from "../../convex/lib/memoryEngine";

export default function MemoryJournal() {
    const router = useRouter();
    const { theme } = useTheme();
    const isLight = theme.mode === "light";

    const data = useQuery(api.memories.list);
    const exportPayload = useQuery(api.memories.getExport);
    const addManual = useMutation(api.memories.addManual);
    const editMemory = useMutation(api.memories.edit);
    const togglePin = useMutation(api.memories.togglePin);
    const forgetMemory = useMutation(api.memories.forget);
    const setControls = useMutation(api.memories.setMemoryControls);
    const eraseAll = useMutation(api.memories.eraseAll);

    const [newText, setNewText] = useState("");
    const [newCategory, setNewCategory] = useState<MemoryCategory>("identity_preferences");
    const [newFollowUp, setNewFollowUp] = useState("");
    const [editingId, setEditingId] = useState<Id<"memories"> | null>(null);
    const [editText, setEditText] = useState("");
    const [confirmErase, setConfirmErase] = useState(false);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const cardBg = "rgba(13, 24, 52, 0.84)";
    const cardBorder = "rgba(92, 235, 255, 0.3)";
    const inputStyle = {
        color: "#F2FAFF",
        fontSize: 15,
        borderWidth: 1,
        borderColor: "rgba(92, 235, 255, 0.28)",
        backgroundColor: "rgba(4, 10, 26, 0.72)",
        borderRadius: 12,
        padding: 12,
    };

    async function run(action: () => Promise<void>, okMessage: string) {
        if (busy) return;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await action();
            setNotice(okMessage);
        } catch (e) {
            setError(
                e instanceof ConvexError && typeof e.data === "string"
                    ? e.data
                    : "Couldn’t complete that memory update. Please try again."
            );
        } finally {
            setBusy(false);
        }
    }

    async function handleExport() {
        if (!exportPayload || busy) return;
        try {
            await Clipboard.setStringAsync(JSON.stringify(exportPayload, null, 2));
            setError("");
            setNotice("Copied your portable Memory Journal JSON export to the clipboard.");
        } catch {
            setError("Couldn’t copy the export right now.");
        }
    }

    if (data === undefined) {
        return (
            <Screen title="Memory Journal">
                <ActivityIndicator accessibilityLabel="Loading memories" />
            </Screen>
        );
    }

    return (
        <Screen title="Memory Journal">
            <Copy>
                Everything {data.companionName} remembers is transparent and under your control. Private journals and mood logs are excluded by default.
            </Copy>

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Memory controls
                </Text>
                <Action
                    subtle={!data.memoryConsent}
                    selected={data.memoryConsent}
                    disabled={busy}
                    label={data.memoryConsent ? "Memory: Opted in" : "Memory: Off"}
                    onPress={() =>
                        void run(
                            async () => {
                                await setControls({ memoryConsent: !data.memoryConsent });
                            },
                            data.memoryConsent
                                ? "Memory turned off. Existing notes won’t be used in chat."
                                : "Memory enabled for your Kindred."
                        )
                    }
                />
                <Action
                    subtle
                    disabled={busy || !data.memoryConsent}
                    label={data.memoryPaused ? "Collection: Paused (tap to resume)" : "Collection: Active (tap to pause)"}
                    onPress={() =>
                        void run(
                            async () => {
                                await setControls({ memoryPaused: !data.memoryPaused });
                            },
                            data.memoryPaused
                                ? "Memory collection resumed."
                                : "Memory collection paused. Saved items stay intact."
                        )
                    }
                />
                <Action
                    subtle
                    disabled={busy || !exportPayload}
                    label="Copy portable JSON export"
                    onPress={() => void handleExport()}
                />
            </View>

            <View
                style={{
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 14,
                    gap: 10,
                }}
            >
                <Text style={{ color: theme.primaryText, fontSize: 16, fontWeight: "700" }}>
                    Add something to remember
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {MEMORY_CATEGORIES.map((cat) => (
                        <Action
                            key={cat}
                            label={MEMORY_CATEGORY_LABELS[cat]}
                            selected={newCategory === cat}
                            subtle={newCategory !== cat}
                            disabled={busy}
                            onPress={() => setNewCategory(cat)}
                        />
                    ))}
                </View>
                <TextInput
                    accessibilityLabel="Fact to remember"
                    placeholder="e.g., I love oolong tea, or I have a presentation Friday"
                    placeholderTextColor={theme.secondaryText}
                    value={newText}
                    onChangeText={setNewText}
                    maxLength={MAX_MEMORY_CONTENT_CHARS}
                    editable={!busy}
                    multiline
                    style={inputStyle}
                />
                <TextInput
                    accessibilityLabel="Optional follow-up date, YYYY-MM-DD"
                    placeholder="Optional follow-up date (YYYY-MM-DD)"
                    placeholderTextColor={theme.secondaryText}
                    value={newFollowUp}
                    onChangeText={setNewFollowUp}
                    maxLength={10}
                    editable={!busy}
                    style={inputStyle}
                />
                <Action
                    label={busy ? "Saving…" : "Save memory"}
                    disabled={busy || !newText.trim()}
                    onPress={() =>
                        void run(
                            async () => {
                                await addManual({
                                    category: newCategory,
                                    content: newText,
                                    ...(newFollowUp.trim() ? { followUpDate: newFollowUp.trim() } : {}),
                                });
                                setNewText("");
                                setNewFollowUp("");
                            },
                            "Saved to your Memory Journal."
                        )
                    }
                />
            </View>

            {!!notice && <Copy>{notice}</Copy>}
            {!!error && <Copy alert>{error}</Copy>}

            <Text style={{ color: theme.primaryText, fontSize: 18, fontWeight: "700", marginTop: 4 }}>
                Saved memories ({data.items.length})
            </Text>

            {data.items.length === 0 ? (
                <Copy>
                    Nothing saved yet. Add a note above or opt in to memory so {data.companionName} can remember helpful details over time.
                </Copy>
            ) : (
                data.items.map((item) => {
                    const isEditing = editingId === item._id;
                    return (
                        <View
                            key={item._id}
                            style={{
                                backgroundColor: cardBg,
                                borderColor: item.pinned ? "#7C6AE6" : cardBorder,
                                borderWidth: 1,
                                borderRadius: 12,
                                padding: 14,
                                gap: 8,
                            }}
                        >
                            <Text style={{ color: theme.secondaryText, fontSize: 12, fontWeight: "700" }}>
                                {MEMORY_CATEGORY_LABELS[item.category]}
                                {item.pinned ? " · Pinned" : ""}
                                {item.followUpDate ? ` · Follow-up ${item.followUpDate}` : ""}
                            </Text>
                            {isEditing ? (
                                <>
                                    <TextInput
                                        accessibilityLabel="Edit memory"
                                        value={editText}
                                        onChangeText={setEditText}
                                        maxLength={MAX_MEMORY_CONTENT_CHARS}
                                        editable={!busy}
                                        multiline
                                        style={inputStyle}
                                    />
                                    <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                                        <Action
                                            label="Save edit"
                                            disabled={busy || !editText.trim()}
                                            onPress={() =>
                                                void run(
                                                    async () => {
                                                        await editMemory({ id: item._id, content: editText });
                                                        setEditingId(null);
                                                        setEditText("");
                                                    },
                                                    "Updated memory."
                                                )
                                            }
                                        />
                                        <Action
                                            subtle
                                            label="Cancel"
                                            disabled={busy}
                                            onPress={() => {
                                                setEditingId(null);
                                                setEditText("");
                                            }}
                                        />
                                    </View>
                                </>
                            ) : (
                                <>
                                    <Copy>{item.content}</Copy>
                                    <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                                        <Action
                                            subtle
                                            disabled={busy}
                                            label={item.pinned ? "Unpin" : "Pin"}
                                            onPress={() =>
                                                void run(
                                                    async () => {
                                                        await togglePin({ id: item._id });
                                                    },
                                                    item.pinned ? "Unpinned memory." : "Pinned memory."
                                                )
                                            }
                                        />
                                        <Action
                                            subtle
                                            disabled={busy}
                                            label="Edit"
                                            onPress={() => {
                                                setEditingId(item._id);
                                                setEditText(item.content);
                                            }}
                                        />
                                        <Action
                                            subtle
                                            disabled={busy}
                                            label="Forget"
                                            onPress={() =>
                                                void run(
                                                    async () => {
                                                        await forgetMemory({ id: item._id });
                                                    },
                                                    "Forgotten immediately and blocked from re-extraction."
                                                )
                                            }
                                        />
                                    </View>
                                </>
                            )}
                        </View>
                    );
                })
            )}

            {!confirmErase ? (
                <Action
                    subtle
                    disabled={busy || data.items.length === 0}
                    label="Erase all memories"
                    onPress={() => setConfirmErase(true)}
                />
            ) : (
                <View style={{ gap: 8 }}>
                    <Copy>
                        Erase all saved memories, embeddings, and derived summaries? Your chat history and private journal will stay untouched.
                    </Copy>
                    <Action
                        label={busy ? "Erasing…" : "Confirm erase all"}
                        disabled={busy}
                        onPress={() =>
                            void run(
                                async () => {
                                    await eraseAll();
                                    setConfirmErase(false);
                                },
                                "All saved memories and summaries have been erased."
                            )
                        }
                    />
                    <Action
                        subtle
                        label="Cancel"
                        disabled={busy}
                        onPress={() => setConfirmErase(false)}
                    />
                </View>
            )}

            <Action
                subtle
                label="Back"
                onPress={() => (router.canGoBack() ? router.back() : router.replace("/(drawer)/settings"))}
            />
        </Screen>
    );
}
