const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

// Start from Expo's default Metro configuration and extend asset/source extensions.
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('glb', 'gltf', 'png', 'jpg');
config.resolver.sourceExts.push('jsx', 'js', 'ts', 'tsx', 'cjs', 'mjs');

const PRIVATE_LOCAL_ASSETS = {
    'soulkindred-private-gizmo': {
        file: path.resolve(__dirname, 'assets/private-local/gizmo.glb'),
        stub: path.resolve(__dirname, 'src/sanctuary/privateGizmoUnavailable.js'),
    },
    'soulkindred-private-warm-hearth-ember': {
        file: path.resolve(__dirname, 'assets/private-local/warm_hearth_ember.glb'),
        stub: path.resolve(__dirname, 'src/sanctuary/privateWarmHearthEmberUnavailable.js'),
    },
    'soulkindred-private-aria-cabin': {
        file: path.resolve(__dirname, 'assets/private-local/aria_cabin.glb'),
        stub: path.resolve(__dirname, 'src/sanctuary/privateAriaCabinUnavailable.js'),
    },
};

const upstreamResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
    const privateAsset = PRIVATE_LOCAL_ASSETS[moduleName];
    if (privateAsset) {
        if (fs.existsSync(privateAsset.file)) {
            return { type: 'sourceFile', filePath: privateAsset.file };
        }
        return { type: 'sourceFile', filePath: privateAsset.stub };
    }
    if (typeof upstreamResolveRequest === 'function') {
        return upstreamResolveRequest(context, moduleName, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
