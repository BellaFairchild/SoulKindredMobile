const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

// Start from Expo's default Metro configuration and extend asset/source extensions.
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('glb', 'gltf', 'png', 'jpg');
config.resolver.sourceExts.push('jsx', 'js', 'ts', 'tsx', 'cjs', 'mjs');

const PRIVATE_GIZMO_REQUEST = 'soulkindred-private-gizmo';
const PRIVATE_GIZMO_FILE = path.resolve(__dirname, 'assets/private-local/gizmo.glb');
const PRIVATE_GIZMO_STUB = path.resolve(__dirname, 'src/sanctuary/privateGizmoUnavailable.js');

const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName === PRIVATE_GIZMO_REQUEST) {
        if (fs.existsSync(PRIVATE_GIZMO_FILE)) {
            return { type: 'sourceFile', filePath: PRIVATE_GIZMO_FILE };
        }
        return { type: 'sourceFile', filePath: PRIVATE_GIZMO_STUB };
    }
    if (typeof upstreamResolveRequest === 'function') {
        return upstreamResolveRequest(context, moduleName, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
