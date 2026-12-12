import type { ExpoConfig } from "expo/config";
import { withEntitlementsPlist, type ConfigPlugin } from "expo/config-plugins";

const freeAccountUnsupported = ["com.apple.developer.applesignin", "aps-environment"];

const withoutPaidEntitlements: ConfigPlugin = (config) =>
    withEntitlementsPlist(config, (mod) => {
        for (const key of freeAccountUnsupported) delete mod.modResults[key];
        return mod;
    });

const projectId = "87297cb5-5cac-45d1-b13c-a05090caeecc";

const config: ExpoConfig = {
    name: "Kinetic",
    slug: "kinetic",
    owner: "bluejutzu2",
    scheme: "kinetic",
    version: "0.3.0",
    runtimeVersion: { policy: "appVersion" },
    updates: {
        url: `https://u.expo.dev/${projectId}`,
        requestHeaders: { "expo-channel-name": "production" },
        checkAutomatically: "ON_LOAD",
        fallbackToCacheTimeout: 0,
    },
    extra: { eas: { projectId } },
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    backgroundColor: "#0b0b0c",
    ios: {
        bundleIdentifier: "com.bluejutzu.kinetic",
        supportsTablet: false,
    },
    plugins: [
        "@clerk/expo",
        "expo-secure-store",
        "expo-web-browser",
        "expo-router",
        "expo-updates",
        "expo-notifications",
        "expo-widgets",
        ["expo-splash-screen", { backgroundColor: "#f3f2ee", dark: { backgroundColor: "#0b0b0c" } }],
        [
            "@kingstinct/react-native-healthkit",
            {
                NSHealthShareUsageDescription:
                    "Kinetic reads heart rate, active energy, body mass and sleep to add context to your progress.",
                NSHealthUpdateUsageDescription: "Kinetic saves your finished sessions to Apple Health as workouts.",
                background: false,
            },
        ],
        ["expo-build-properties", { ios: { ccacheEnabled: true } }],
    ],
};

export default withoutPaidEntitlements(config);
