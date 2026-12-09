const { getDefaultConfig } = require('expo/metro-config');

// Start from Expo's default Metro configuration and extend asset/source extensions.
const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('glb', 'gltf', 'png', 'jpg');
config.resolver.sourceExts.push('jsx', 'js', 'ts', 'tsx', 'cjs', 'mjs');

// Avatar source sits next to the app and is never imported. Keep it out of
// Metro's file map so draft .glb files there are not bundled.
const artSourceBlock = /[/\\]art-source[/\\]/;
const blockList = config.resolver.blockList;
config.resolver.blockList = Array.isArray(blockList)
  ? blockList.concat(artSourceBlock)
  : blockList
    ? [blockList, artSourceBlock]
    : artSourceBlock;

module.exports = config;
