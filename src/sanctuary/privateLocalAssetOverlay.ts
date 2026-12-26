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

export type PrivateLocalAssetProbe = {
    assetId: "gizmo";
    available: boolean;
    reason: "available" | "missing";
    localFileName: typeof PRIVATE_LOCAL_GIZMO_FILE;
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

export function privateLocalGizmoAbsolutePath(rootDir: string): string {
    return joinPath(rootDir, PRIVATE_LOCAL_ASSET_DIR, PRIVATE_LOCAL_GIZMO_FILE);
}

export function probePrivateLocalAsset(options: {
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalAssetProbe {
    const fileExists = options.fileExists ?? defaultFileExists;
    const relativePath = `${PRIVATE_LOCAL_ASSET_DIR}/${PRIVATE_LOCAL_GIZMO_FILE}`;
    let available = false;
    try {
        available = Boolean(fileExists(privateLocalGizmoAbsolutePath(options.rootDir)));
    } catch {
        available = false;
    }
    return {
        assetId: "gizmo",
        available,
        reason: available ? "available" : "missing",
        localFileName: PRIVATE_LOCAL_GIZMO_FILE,
        relativePath,
    };
}

export function resolvePrivateLocalMetroRequest(options: {
    moduleName: string;
    rootDir: string;
    fileExists?: FileExists;
}): PrivateLocalMetroResolution {
    if (options.moduleName !== PRIVATE_LOCAL_GIZMO_REQUEST) {
        return { handled: false };
    }

    const probe = probePrivateLocalAsset({
        rootDir: options.rootDir,
        fileExists: options.fileExists,
    });
    if (!probe.available) {
        return {
            handled: true,
            available: false,
            type: "sourceFile",
            filePath: joinPath(options.rootDir, PRIVATE_LOCAL_GIZMO_STUB),
        };
    }

    return {
        handled: true,
        available: true,
        type: "asset",
        filePath: privateLocalGizmoAbsolutePath(options.rootDir),
    };
}
