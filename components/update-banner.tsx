import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect } from "react";
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fetchUpdate, restartApp, updatesEnabled } from "../lib/updates";
import { radius, space, useColors } from "../lib/theme";
import { Glass, Icon, T } from "./ui";

export function UpdateBanner() {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const path = usePathname();
    const { isDownloading, isUpdatePending, isRestarting } = Updates.useUpdates();

    useEffect(() => {
        if (!updatesEnabled()) return;
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") void fetchUpdate();
        });
        return () => subscription.remove();
    }, []);

    if (path.startsWith("/session")) return null;
    const state = isRestarting ? "restarting" : isUpdatePending ? "ready" : isDownloading ? "downloading" : null;
    if (!state) return null;

    const label = {
        downloading: "Downloading an update",
        ready: "Update ready · Tap to restart",
        restarting: "Restarting",
    }[state];

    return (
        <View pointerEvents="box-none" style={[local.wrap, { top: insets.top + space.xs }]}>
            <Animated.View key={state} entering={FadeInUp} exiting={FadeOutUp}>
                <Pressable
                    accessibilityRole={state === "ready" ? "button" : "text"}
                    accessibilityLabel={label}
                    accessibilityLiveRegion="polite"
                    disabled={state !== "ready"}
                    onPress={restartApp}
                >
                    <Glass interactive={state === "ready"} fallback={colors.raised} style={local.pill}>
                        {state === "ready" ? (
                            <Icon name="arrow.clockwise" size={15} color={colors.accent} />
                        ) : (
                            <ActivityIndicator size="small" color={colors.ink2} />
                        )}
                        <T size="subhead" weight="600">
                            {label}
                        </T>
                    </Glass>
                </Pressable>
            </Animated.View>
        </View>
    );
}

const local = StyleSheet.create({
    wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        borderRadius: radius.pill,
        paddingHorizontal: space.lg,
        minHeight: 40,
        overflow: "hidden",
    },
});
