/**
 * Private local 3D asset overlay.
 *
 * Optional owner models live in a gitignored folder and never ship in public
 * GitHub or CI. Missing files resolve to a safe unavailable state.
 */

export const PRIVATE_LOCAL_ASSET_DIR = "assets/private-local";
export const PRIVATE_LOCAL_GIZMO_FILE = "gizmo.glb";
export const PRIVATE_LOCAL_GIZMO_REQUEST = "soulkindred-private-gizmo";
export const PRIVATE_LOCAL_GIZMO_STUB = "src/sanctuary/privateGizmoUnavailable.js";
export const PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE = "warm_hearth_ember.glb";
export const PRIVATE_LOCAL_WARM_HEARTH_EMBER_REQUEST = "soulkindred-private-warm-hearth-ember";
export const PRIVATE_LOCAL_WARM_HEARTH_EMBER_STUB =
    "src/sanctuary/privateWarmHearthEmberUnavailable.js";
export const PRIVATE_LOCAL_ARIA_CABIN_FILE = "aria_cabin.glb";
export const PRIVATE_LOCAL_ARIA_CABIN_REQUEST = "soulkindred-private-aria-cabin";
export const PRIVATE_LOCAL_ARIA_CABIN_STUB = "src/sanctuary/privateAriaCabinUnavailable.js";

export type PrivateLocalAssetId = "gizmo" | "warm_hearth_ember" | "aria_cabin";

export type PrivateLocalAssetProbe = {
    assetId: PrivateLocalAssetId;
    available: boolean;
    reason: "available" | "missing";
    localFileName: string;
    relativePath: string;
};

export type PrivateLocalMetroResolution =
    | { handled: false }
    | {
          handled: true;
          available: boolean;
          type: "sourceFile" | "asset";
          filePath: string;
      };

type FileExists = (absolutePath: string) => boolean;

type PrivateLocalAssetSpec = {
    assetId: PrivateLocalAssetId;
    localFileName: string;
    request: string;
    stub: string;
};

const PRIVATE_LOCAL_ASSETS: readonly PrivateLocalAssetSpec[] = [
    {
        assetId: "gizmo",
        localFileName: PRIVATE_LOCAL_GIZMO_FILE,
        request: PRIVATE_LOCAL_GIZMO_REQUEST,
        stub: PRIVATE_LOCAL_GIZMO_STUB,
    },
    {
        assetId: "warm_hearth_ember",
        localFileName: PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE,
        request: PRIVATE_LOCAL_WARM_HEARTH_EMBER_REQUEST,
        stub: PRIVATE_LOCAL_WARM_HEARTH_EMBER_STUB,
    },
    {
        assetId: "aria_cabin",
        localFileName: PRIVATE_LOCAL_ARIA_CABIN_FILE,
        request: PRIVATE_LOCAL_ARIA_CABIN_REQUEST,
        stub: PRIVATE_LOCAL_ARIA_CABIN_STUB,
    },
];

function joinPath(rootDir: string, ...parts: string[]): string {
    const trimmedRoot = rootDir.replace(/[\\/]+$/, "");
    return [trimmedRoot, ...parts].join("/").replace(/\\/g, "/");
}

function defaultFileExists(absolutePath: string): boolean {
    try {
        // Node and Metro can see the local disk. The phone runtime uses the
        // Metro stub or bundled asset instead of this probe.
        const fs = require("node:fs") as { existsSync: (path: string) => boolean };
        return fs.existsSync(absolutePath);
    } catch {
        return false;
    }
}

function specForAsset(assetId: PrivateLocalAssetId): PrivateLocalAssetSpec {
    const spec = PRIVATE_LOCAL_ASSETS.find((entry) => entry.assetId === assetId);
    if (!spec) {
        throw new Error(`Unknown private local asset: ${assetId}`);
    }
    return spec;
}

function specForRequest(moduleName: string): PrivateLocalAssetSpec | null {
    return PRIVATE_LOCAL_ASSETS.find((entry) => entry.request === moduleName) ?? null;
}

export function privateLocalAssetAbsolutePath(
    rootDir: string,
    localFileName: string
): string {
    return joinPath(rootDir, PRIVATE_LOCAL_ASSET_DIR, localFileName);
}

export function privateLocalGizmoAbsolutePath(rootDir: string): string {
    return privateLocalAssetAbsolutePath(rootDir, PRIVATE_LOCAL_GIZMO_FILE);
}

export function privateLocalWarmHearthEmberAbsolutePath(rootDir: string): string {
    return privateLocalAssetAbsolutePath(rootDir, PRIVATE_LOCAL_WARM_HEARTH_EMBER_FILE);
}

export function privateLocalAriaCabinAbsolutePath(rootDir: string): string {
    return privateLocalAssetAbsolutePath(rootDir, PRIVATE_LOCAL_ARIA_CABIN_FILE);
}

function probeSpec(options: {
    spec: PrivateLocalAssetSpec;
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalAssetProbe {
    const fileExists = options.fileExists ?? defaultFileExists;
    const relativePath = `${PRIVATE_LOCAL_ASSET_DIR}/${options.spec.localFileName}`;
    let available = false;
    try {
        available = Boolean(
            fileExists(privateLocalAssetAbsolutePath(options.rootDir, options.spec.localFileName))
        );
    } catch {
        available = false;
    }
    return {
        assetId: options.spec.assetId,
        available,
        reason: available ? "available" : "missing",
        localFileName: options.spec.localFileName,
        relativePath,
    };
}

export function probePrivateLocalAsset(options: {
    rootDir: string;
    fileExists?: FileExists;
    assetId?: PrivateLocalAssetId;
}): PrivateLocalAssetProbe {
    return probeSpec({
        spec: specForAsset(options.assetId ?? "gizmo"),
        rootDir: options.rootDir,
        fileExists: options.fileExists,
    });
}

export function probePrivateLocalWarmHearthEmber(options: {
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalAssetProbe {
    return probePrivateLocalAsset({
        ...options,
        assetId: "warm_hearth_ember",
    });
}

export function probePrivateLocalAriaCabin(options: {
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalAssetProbe {
    return probePrivateLocalAsset({
        ...options,
        assetId: "aria_cabin",
    });
}

export function resolvePrivateLocalMetroRequest(options: {
    moduleName: string;
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalMetroResolution {
    const spec = specForRequest(options.moduleName);
    if (!spec) {
        return { handled: false };
    }

    const probe = probeSpec({
        spec,
        rootDir: options.rootDir,
        fileExists: options.fileExists,
    });
    if (!probe.available) {
        return {
            handled: true,
            available: false,
            type: "sourceFile",
            filePath: joinPath(options.rootDir, spec.stub),
        };
    }

    return {
        handled: true,
        available: true,
        type: "asset",
        filePath: privateLocalAssetAbsolutePath(options.rootDir, spec.localFileName),
    };
}
