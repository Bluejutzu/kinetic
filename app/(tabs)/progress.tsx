import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { signalLabels, signalTones } from "../../components/signal-card";
import { Button, Card, Empty, Icon, Loading, Screen, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Scores } from "../../convex/lib/insights";
import { trendRules } from "../../convex/lib/insights";
import { regionName } from "../../lib/format";
import { numerals, space, useColors } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

const order = { worsening: 0, improving: 1, steady: 2, "not-enough-data": 3 } as const;

function Change({ label, from, to, better }: { label: string; from: number; to: number; better: "down" | "up" }) {
    const delta = to - from;
    const flat = Math.abs(delta) < 0.5;
    const good = better === "down" ? delta < 0 : delta > 0;
    return (
        <T size="caption" tone={flat ? "ink3" : good ? "good" : "warn"} weight="600">
            {label} {flat ? "–" : delta < 0 ? "↓" : "↑"}
            {flat ? "" : Math.abs(delta).toFixed(1)}
        </T>
    );
}

function Changes({ recent, baseline }: { recent: Scores | null; baseline: Scores | null }) {
    if (!recent || !baseline) return null;
    return (
        <View style={[styles.row, { gap: space.md }]}>
            <Change label="Pain" from={baseline.pain} to={recent.pain} better="down" />
            <Change label="Tension" from={baseline.tension} to={recent.tension} better="down" />
            <Change label="Strength" from={baseline.strength} to={recent.strength} better="up" />
        </View>
    );
}

export default function Progress() {
    const router = useRouter();
    const colors = useColors();
    const now = useHour();
    const regions = useQuery(api.insights.overview, { now });

    if (!regions) return <Loading />;

    const ready = regions
        .filter((r) => r.signal !== "not-enough-data")
        .sort((a, b) => order[a.signal] - order[b.signal]);
    const waiting = regions
        .filter((r) => r.signal === "not-enough-data" && (r.logs > 0 || r.load7 > 0 || r.perWeek > 0))
        .sort((a, b) => b.logs - a.logs);
    const logging = waiting.filter((r) => r.logs > 0);
    const unlogged = waiting.filter((r) => r.logs === 0);
    const count = (signal: keyof typeof order) => ready.filter((r) => r.signal === signal).length;

    return (
        <Screen>
            <Title note="Last 5 weeks">Progress</Title>

            {ready.length === 0 && waiting.length === 0 ? (
                <>
                    <Empty
                        title="Nothing to compare yet"
                        note={`Log how a region feels a few times a week. Once a region has ${trendRules.minLogs} logs this week and ${trendRules.minLogs} in the 4 weeks before, it shows up here.`}
                    />
                    <Button label="Log how something feels" icon="plus" onPress={() => router.push("/feel")} />
                </>
            ) : null}

            {ready.length ? (
                <Card style={local.summary}>
                    {(
                        [
                            ["improving", "good"],
                            ["steady", "ink2"],
                            ["worsening", "warn"],
                        ] as const
                    ).map(([signal, tone]) => (
                        <View key={signal} style={local.stat}>
                            <T style={[numerals, local.number, { color: colors[tone] }]}>{count(signal)}</T>
                            <T size="caption" tone="ink2">
                                {signalLabels[signal]}
                            </T>
                        </View>
                    ))}
                </Card>
            ) : null}

            {ready.length ? (
                <Card style={local.list}>
                    {ready.map((region, index) => (
                        <Pressable
                            key={region.slug}
                            accessibilityRole="button"
                            accessibilityLabel={`${regionName(region.slug)}, ${signalLabels[region.signal]}`}
                            onPress={() => router.push(`/region/${region.slug}`)}
                            style={({ pressed }) => [
                                local.item,
                                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
                                pressed && { opacity: 0.6 },
                            ]}
                        >
                            <View style={[styles.grow, { gap: 2 }]}>
                                <View style={styles.row}>
                                    <T size="headline" style={styles.grow}>
                                        {regionName(region.slug)}
                                    </T>
                                    <T size="subhead" weight="600" tone={signalTones[region.signal]}>
                                        {signalLabels[region.signal]}
                                    </T>
                                </View>
                                <Changes recent={region.recent} baseline={region.baseline} />
                                {region.care ? (
                                    <T size="caption" tone="danger">
                                        Latest log suggests seeing a physio or doctor
                                    </T>
                                ) : null}
                            </View>
                            <Icon name="chevron.right" size={13} color={colors.ink3} />
                        </Pressable>
                    ))}
                </Card>
            ) : null}

            {waiting.length ? (
                <View style={{ gap: space.sm }}>
                    <View style={{ gap: 2, paddingHorizontal: space.xs }}>
                        <T size="headline">Still collecting</T>
                        <T size="caption" tone="ink3">
                            A trend needs {trendRules.minLogs} logs this week and {trendRules.minLogs} in the 4 weeks
                            before.
                        </T>
                    </View>
                    {logging.length ? (
                        <Card style={local.list}>
                            {logging.map((region, index) => (
                                <Pressable
                                    key={region.slug}
                                    accessibilityRole="button"
                                    onPress={() => router.push(`/region/${region.slug}`)}
                                    style={({ pressed }) => [
                                        local.item,
                                        local.small,
                                        index > 0 && {
                                            borderTopWidth: StyleSheet.hairlineWidth,
                                            borderTopColor: colors.line,
                                        },
                                        pressed && { opacity: 0.6 },
                                    ]}
                                >
                                    <T style={styles.grow}>{regionName(region.slug)}</T>
                                    <T size="caption" tone={region.care ? "danger" : "ink3"}>
                                        {region.logs} {region.logs === 1 ? "log" : "logs"}
                                    </T>
                                    <Icon name="chevron.right" size={13} color={colors.ink3} />
                                </Pressable>
                            ))}
                        </Card>
                    ) : null}
                    {unlogged.length ? (
                        <Card>
                            <T size="subhead" tone="ink2">
                                Trained but not logged yet
                            </T>
                            <View style={styles.wrap}>
                                {unlogged.map((region) => (
                                    <Pressable
                                        key={region.slug}
                                        accessibilityRole="button"
                                        onPress={() => router.push(`/region/${region.slug}`)}
                                        style={({ pressed }) => [
                                            local.pill,
                                            { backgroundColor: colors.raised, opacity: pressed ? 0.6 : 1 },
                                        ]}
                                    >
                                        <T size="subhead">{regionName(region.slug)}</T>
                                    </Pressable>
                                ))}
                            </View>
                        </Card>
                    ) : null}
                </View>
            ) : null}

            <T size="caption" tone="ink3" style={{ paddingHorizontal: space.xs }}>
                Compares your last 7 days with the 4 weeks before. It lines up what you trained with what you logged,
                but can't show that one caused the other, and it isn't medical advice.
            </T>
        </Screen>
    );
}

const local = StyleSheet.create({
    summary: { flexDirection: "row", paddingVertical: space.md },
    stat: { flex: 1, alignItems: "center", gap: 2 },
    number: { fontSize: 34, lineHeight: 40 },
    list: { gap: 0, paddingVertical: space.xs },
    item: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
    small: { minHeight: 48, paddingVertical: space.sm },
    pill: { borderRadius: 999, paddingHorizontal: space.md, paddingVertical: 6 },
});
