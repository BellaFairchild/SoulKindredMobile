/**
 * Pure Web Crypto HMAC-SHA256 LiveKit Access Token minter and verifier.
 *
 * Security rules:
 * - Runs strictly server-side (Convex action) using LIVEKIT_API_KEY and LIVEKIT_API_SECRET.
 * - Tokens are always short-lived (max 15 minutes) and scoped to one explicit room.
 * - Never embeds secrets, raw user memories, or private journal content in token metadata.
 */

export const MAX_LIVEKIT_TOKEN_TTL_SECONDS = 900; // 15 minutes
export const DEFAULT_LIVEKIT_TOKEN_TTL_SECONDS = 600; // 10 minutes

export type LiveKitVideoGrant = {
    roomJoin: true;
    room: string;
    canPublish: boolean;
    canSubscribe: boolean;
    canPublishData: boolean;
};

export type LiveKitTokenPayload = {
    iss: string;
    sub: string;
    nbf: number;
    exp: number;
    jti: string;
    name?: string;
    metadata?: string;
    video: LiveKitVideoGrant;
};

function encodeBase64Url(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(encoded: string): Uint8Array {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function utf8Bytes(text: string): Uint8Array<ArrayBuffer> {
    const encoded = new TextEncoder().encode(text);
    const out = new Uint8Array(new ArrayBuffer(encoded.byteLength));
    out.set(encoded);
    return out;
}

async function signHs256(signingInput: string, secret: string): Promise<string> {
    const key = await crypto.subtle.importKey(
        "raw",
        utf8Bytes(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", key, utf8Bytes(signingInput));
    return encodeBase64Url(new Uint8Array(sig));
}

function timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

export async function mintLiveKitAccessToken(params: {
    apiKey: string;
    apiSecret: string;
    identity: string;
    roomName: string;
    jti: string;
    nowSec?: number;
    ttlSeconds?: number;
    displayName?: string;
    metadata?: Record<string, string | number | boolean>;
}): Promise<{ token: string; expiresAt: number; payload: LiveKitTokenPayload }> {
    if (!params.apiKey.trim() || !params.apiSecret.trim()) {
        throw new Error("LiveKit server credentials are not configured.");
    }
    if (!params.identity.trim() || !params.roomName.trim()) {
        throw new Error("LiveKit token requires identity and roomName.");
    }

    const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
    const boundedTtl = Math.min(
        MAX_LIVEKIT_TOKEN_TTL_SECONDS,
        Math.max(60, Math.round(params.ttlSeconds ?? DEFAULT_LIVEKIT_TOKEN_TTL_SECONDS))
    );
    const exp = nowSec + boundedTtl;

    const payload: LiveKitTokenPayload = {
        iss: params.apiKey,
        sub: params.identity,
        nbf: nowSec - 5,
        exp,
        jti: params.jti,
        ...(params.displayName ? { name: params.displayName.slice(0, 40) } : {}),
        ...(params.metadata ? { metadata: JSON.stringify(params.metadata) } : {}),
        video: {
            roomJoin: true,
            room: params.roomName,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true,
        },
    };

    const headerPart = encodeBase64Url(utf8Bytes(JSON.stringify({ alg: "HS256", typ: "JWT" })));
    const payloadPart = encodeBase64Url(utf8Bytes(JSON.stringify(payload)));
    const signingInput = `${headerPart}.${payloadPart}`;
    const signaturePart = await signHs256(signingInput, params.apiSecret);

    return {
        token: `${signingInput}.${signaturePart}`,
        expiresAt: exp * 1000,
        payload,
    };
}

export async function verifyLiveKitAccessToken(params: {
    token: string;
    apiSecret: string;
    nowSec?: number;
}): Promise<{ ok: true; payload: LiveKitTokenPayload } | { ok: false; reason: string }> {
    const parts = params.token.split(".");
    if (parts.length !== 3) return { ok: false, reason: "malformed" };
    const [headerPart, payloadPart, sigPart] = parts;
    const expectedSig = await signHs256(`${headerPart}.${payloadPart}`, params.apiSecret);
    if (!timingSafeEqual(sigPart, expectedSig)) {
        return { ok: false, reason: "invalid_signature" };
    }

    try {
        const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(payloadPart))) as LiveKitTokenPayload;
        const nowSec = params.nowSec ?? Math.floor(Date.now() / 1000);
        if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
            return { ok: false, reason: "expired" };
        }
        if (typeof payload.nbf === "number" && payload.nbf > nowSec + 5) {
            return { ok: false, reason: "not_yet_valid" };
        }
        return { ok: true, payload };
    } catch {
        return { ok: false, reason: "invalid_payload" };
    }
}
