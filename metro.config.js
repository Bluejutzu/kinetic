const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// the web build is only a design preview, so it runs on saved data instead of Convex and Clerk
const previewStubs = {
    "convex/react": "preview/convex-react.ts",
    "convex/react-clerk": "preview/clerk.tsx",
    "@clerk/expo": "preview/clerk.tsx",
    "@clerk/expo/token-cache": "preview/clerk.tsx",
    "expo-symbols": "preview/symbols.tsx",
};

const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
    const stub = platform === "web" && previewStubs[moduleName];
    if (stub) return { type: "sourceFile", filePath: path.join(__dirname, stub) };
    return (resolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
