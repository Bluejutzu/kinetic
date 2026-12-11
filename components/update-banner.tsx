import * as Updates from "expo-updates";
import { useEffect } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fetchUpdate, restartApp, updatesEnabled } from "../lib/updates";
import { radius, space, useColors } from "../lib/theme";
import { T } from "./ui";

export function UpdateBanner() {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const { isUpdatePending } = Updates.useUpdates();

    useEffect(() => {
        if (!updatesEnabled()) return;
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") void fetchUpdate();
        });
        return () => subscription.remove();
    }, []);

    if (!isUpdatePending) return null;

    return (
        <View pointerEvents="box-none" style={[local.wrap, { top: insets.top + space.sm }]}>
            <Pressable
                accessibilityRole="button"
                onPress={restartApp}
                style={[local.banner, { backgroundColor: colors.accent }]}
            >
                <T tone="onAccent" weight="600">
                    Update ready · tap to restart
                </T>
            </Pressable>
        </View>
    );
}

const local = StyleSheet.create({
    wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
    banner: { borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: space.sm },
});
