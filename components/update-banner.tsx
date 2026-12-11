import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect } from "react";
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { safely } from "../lib/safely";
import { fetchUpdate, restartApp, updatesEnabled } from "../lib/updates";
import { radius, space, useColors } from "../lib/theme";
import { Icon, T } from "./ui";

const glass = safely(isLiquidGlassAvailable) ?? false;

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
                    <GlassView
                        isInteractive={state === "ready"}
                        style={[local.pill, glass ? null : { backgroundColor: colors.raised }]}
                    >
                        {state === "ready" ? (
                            <Icon name="arrow.clockwise" size={15} color={colors.accent} />
                        ) : (
                            <ActivityIndicator size="small" color={colors.ink2} />
                        )}
                        <T size="subhead" weight="600">
                            {label}
                        </T>
                    </GlassView>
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
