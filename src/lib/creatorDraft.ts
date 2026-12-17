import AsyncStorage from "@react-native-async-storage/async-storage";

export type LocalCreatorDraft = {
    step: number;
    appearancePresetId: string;
    voiceProfileId: string;
    personaPreset: string;
    name: string;
    userName: string;
    memoryConsent: boolean | null;
};

const KEY_PREFIX = "soulkindred:creator_draft:v1:";

function draftKey(userId: string): string {
    return `${KEY_PREFIX}${userId}`;
}

export async function loadLocalCreatorDraft(userId: string): Promise<LocalCreatorDraft | null> {
    try {
        const raw = await AsyncStorage.getItem(draftKey(userId));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;
        if (typeof parsed.step !== "number" || parsed.step < 1 || parsed.step > 4) return null;
        return {
            step: parsed.step,
            appearancePresetId: String(parsed.appearancePresetId ?? ""),
            voiceProfileId: String(parsed.voiceProfileId ?? ""),
            personaPreset: String(parsed.personaPreset ?? ""),
            name: String(parsed.name ?? ""),
            userName: String(parsed.userName ?? ""),
            memoryConsent: typeof parsed.memoryConsent === "boolean" ? parsed.memoryConsent : null,
        };
    } catch {
        return null;
    }
}

export async function saveLocalCreatorDraft(
    userId: string,
    draft: LocalCreatorDraft
): Promise<void> {
    try {
        await AsyncStorage.setItem(draftKey(userId), JSON.stringify(draft));
    } catch {
        // Never block Creator navigation on storage errors.
    }
}

export async function clearLocalCreatorDraft(userId: string): Promise<void> {
    try {
        await AsyncStorage.removeItem(draftKey(userId));
    } catch {
        // Ignore storage cleanup errors.
    }
}
