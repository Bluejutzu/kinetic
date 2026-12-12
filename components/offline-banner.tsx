import { useConvexConnectionState } from "convex/react";
import * as Updates from "expo-updates";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, space, useColors } from "../lib/theme";
import { Glass, Icon, T } from "./ui";

export function OfflineBanner() {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const { isWebSocketConnected, hasEverConnected, inflightMutations } = useConvexConnectionState();
    const { isDownloading, isUpdatePending, isRestarting } = Updates.useUpdates();
    const [show, setShow] = useState(false);

    useEffect(() => {
        const wait = isWebSocketConnected ? 0 : hasEverConnected ? 2500 : 6000;
        const id = setTimeout(() => setShow(!isWebSocketConnected), wait);
        return () => clearTimeout(id);
    }, [isWebSocketConnected, hasEverConnected]);

    if (!show || isWebSocketConnected || isDownloading || isUpdatePending || isRestarting) return null;
    const label = !hasEverConnected
        ? "Can't reach Kinetic's server"
        : inflightMutations > 0
          ? "Offline · Keep Kinetic open and changes will save"
          : "Offline · Showing what was last loaded";

    return (
        <View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[local.wrap, { top: insets.top + space.xs }]}
        >
            <Animated.View entering={FadeInUp} exiting={FadeOutUp}>
                <Glass fallback={colors.raised} style={local.pill}>
                    <Icon name="wifi.slash" size={15} color={colors.warn} />
                    <T size="subhead" weight="600">
                        {label}
                    </T>
                </Glass>
            </Animated.View>
        </View>
    );
}

const local = StyleSheet.create({
    wrap: { position: "absolute", left: space.lg, right: space.lg, alignItems: "center" },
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
