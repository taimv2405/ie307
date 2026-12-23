const fs = require("node:fs");
const path = require("node:path");

const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
const globalCssPath = fs.realpathSync.native(
  path.resolve(__dirname, "./src/global.css"),
);

module.exports = withNativeWind(config, {
  input: globalCssPath,
  inlineRem: 16,
  forceWriteFileSystem: true,
});
