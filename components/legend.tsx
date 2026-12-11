import { StyleSheet, View } from "react-native";

import { radius, space, useColors } from "../lib/theme";
import { T } from "./ui";

export function Legend({
    stops,
    low,
    high,
    note,
}: {
    stops: readonly string[];
    low: string;
    high: string;
    note: string;
}) {
    const colors = useColors();
    return (
        <View style={{ gap: space.xs }}>
            <View style={local.row}>
                <View style={[local.swatch, { backgroundColor: colors.raised }]} />
                <T size="caption" tone="ink3">
                    None
                </T>
                <View style={local.gap} />
                <T size="caption" tone="ink3">
                    {low}
                </T>
                {stops.map((stop) => (
                    <View key={stop} style={[local.swatch, { backgroundColor: stop }]} />
                ))}
                <T size="caption" tone="ink3">
                    {high}
                </T>
            </View>
            <T size="caption" tone="ink3">
                {note}
            </T>
        </View>
    );
}

const local = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: space.xs },
    swatch: { width: 14, height: 14, borderRadius: radius.pill },
    gap: { width: space.md },
});
