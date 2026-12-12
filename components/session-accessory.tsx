import { useRouter } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { Pressable, StyleSheet, View } from "react-native";

import { clock } from "../lib/format";
import { numerals, space, useColors } from "../lib/theme";
import { useNow } from "../lib/use-now";
import { Icon, T } from "./ui";

export function SessionAccessory({ id, startedAt, sets }: { id: string; startedAt: number; sets: number }) {
    const router = useRouter();
    const colors = useColors();
    const placement = NativeTabs.BottomAccessory.usePlacement();
    const now = useNow(1000);
    const elapsed = clock(now - startedAt);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Session in progress, ${elapsed}. Resume`}
            onPress={() => router.push(`/session/${id}`)}
            style={local.wrap}
        >
            <Icon name="figure.run" size={18} color={colors.accent} />
            {placement === "inline" ? (
                <T size="subhead" weight="600" style={numerals}>
                    {elapsed}
                </T>
            ) : (
                <View style={local.text}>
                    <T size="subhead" weight="600">
                        Session in progress
                    </T>
                    <T size="caption" tone="ink2" style={numerals}>
                        {elapsed} · {sets} {sets === 1 ? "set" : "sets"}
                    </T>
                </View>
            )}
            {placement === "inline" ? null : <Icon name="play.fill" size={18} color={colors.ink} />}
        </Pressable>
    );
}

const local = StyleSheet.create({
    wrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg },
    text: { flex: 1 },
});
