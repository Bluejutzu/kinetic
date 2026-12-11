import { Pressable, StyleSheet, View } from "react-native";

import { radius, space, useColors } from "../lib/theme";
import { T } from "./ui";

const values = Array.from({ length: 11 }, (_, i) => i);

export function ScoreRow({
    label,
    low,
    high,
    value,
    onChange,
}: {
    label: string;
    low: string;
    high: string;
    value: number;
    onChange: (value: number) => void;
}) {
    const colors = useColors();
    return (
        <View style={{ gap: space.xs }}>
            <View style={local.head}>
                <T weight="600">{label}</T>
                <T size="title">{value}</T>
            </View>
            <View style={local.row}>
                {values.map((n) => {
                    const on = n === value;
                    return (
                        <Pressable
                            key={n}
                            accessibilityRole="button"
                            accessibilityLabel={`${label} ${n}`}
                            accessibilityState={{ selected: on }}
                            onPress={() => onChange(n)}
                            style={[local.item, { backgroundColor: on ? colors.accent : colors.raised }]}
                        >
                            <T size="caption" tone={on ? "onAccent" : "ink2"} weight="600">
                                {n}
                            </T>
                        </Pressable>
                    );
                })}
            </View>
            <View style={local.head}>
                <T size="caption" tone="ink3">
                    {low}
                </T>
                <T size="caption" tone="ink3">
                    {high}
                </T>
            </View>
        </View>
    );
}

const local = StyleSheet.create({
    head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
    row: { flexDirection: "row", gap: 3 },
    item: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
});
