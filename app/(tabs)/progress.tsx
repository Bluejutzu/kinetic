import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { signalLabels, signalTones } from "../../components/signal-card";
import { Card, Empty, Loading, Screen, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { regionName } from "../../lib/format";
import { space, useColors } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

const order = { worsening: 0, improving: 1, steady: 2, "not-enough-data": 3 } as const;

export default function Progress() {
    const router = useRouter();
    const colors = useColors();
    const now = useHour();
    const regions = useQuery(api.insights.overview, { now });

    if (!regions) return <Loading />;

    const ready = regions
        .filter((r) => r.signal !== "not-enough-data")
        .sort((a, b) => order[a.signal] - order[b.signal]);
    const waiting = regions.filter(
        (r) => r.signal === "not-enough-data" && (r.logs > 0 || r.load7 > 0 || r.perWeek > 0),
    );

    return (
        <Screen>
            <Title>Progress</Title>
            <T size="caption" tone="ink3">
                Signals line up what you trained with what you logged over the last 5 weeks. They can't show that the
                training caused the change, and they aren't medical advice.
            </T>

            {ready.length === 0 && waiting.length === 0 ? (
                <Empty
                    title="Not enough data yet"
                    note="Train a few times and log how regions feel. A signal needs 3 logs in the last week and 3 in the 4 weeks before."
                />
            ) : null}

            {ready.map((region) => (
                <Pressable
                    key={region.slug}
                    accessibilityRole="button"
                    onPress={() => router.push(`/region/${region.slug}`)}
                >
                    <Card>
                        <View style={styles.row}>
                            <T size="title" style={styles.grow}>
                                {regionName(region.slug)}
                            </T>
                            <T weight="600" tone={signalTones[region.signal]}>
                                {signalLabels[region.signal]}
                            </T>
                        </View>
                        <T tone="ink2">{region.because}</T>
                        <T size="caption" tone="ink3">
                            {region.perWeek.toFixed(1)} sessions a week
                            {region.care ? " · latest log suggests seeing a physio or doctor" : ""}
                        </T>
                    </Card>
                </Pressable>
            ))}

            {waiting.length ? (
                <Card style={{ gap: 0, paddingVertical: space.xs }}>
                    <T size="caption" tone="ink3" style={{ paddingVertical: space.sm }}>
                        Still collecting
                    </T>
                    {waiting.map((region) => (
                        <Pressable
                            key={region.slug}
                            accessibilityRole="button"
                            onPress={() => router.push(`/region/${region.slug}`)}
                            style={[local.item, { borderTopColor: colors.line }]}
                        >
                            <T style={styles.grow}>{regionName(region.slug)}</T>
                            <T size="caption" tone={region.care ? "danger" : "ink3"}>
                                {region.logs} {region.logs === 1 ? "log" : "logs"} in 5 weeks
                            </T>
                        </Pressable>
                    ))}
                </Card>
            ) : null}
        </Screen>
    );
}

const local = StyleSheet.create({
    item: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 48,
        gap: space.md,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
});
