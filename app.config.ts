import type { ExpoConfig } from "expo/config";
import { withEntitlementsPlist, type ConfigPlugin } from "expo/config-plugins";

const freeAccountUnsupported = ["com.apple.developer.applesignin", "aps-environment"];

const withoutPaidEntitlements: ConfigPlugin = (config) =>
    withEntitlementsPlist(config, (mod) => {
        for (const key of freeAccountUnsupported) delete mod.modResults[key];
        return mod;
    });

const config: ExpoConfig = {
    name: "Kinetic",
    slug: "kinetic",
    scheme: "kinetic",
    version: "0.1.0",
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
