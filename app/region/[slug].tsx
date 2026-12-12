import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { FeelingChart } from "../../components/feeling-chart";
import { SignalCard } from "../../components/signal-card";
import { Bar, Button, Card, Empty, Icon, Loading, Notice, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import type { Scores } from "../../convex/lib/insights";
import { regionSlugs, type RegionSlug } from "../../convex/lib/model";
import { careNote, day, disclaimer, regionName, report, tagLabels, when } from "../../lib/format";
import { numerals, radius, space, useColors } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

function isRegion(value: string | undefined): value is RegionSlug {
    return regionSlugs.some((slug) => slug === value);
}

const scoreKeys = [
    ["pain", "Pain", "down"],
    ["tension", "Tension", "down"],
    ["strength", "Strength", "up"],
] as const;

function scoreTone(key: keyof Scores, value: number) {
    if (key === "strength") return "ink";
    return value >= 7 ? "danger" : value >= 4 ? "warn" : "ink";
}

function Latest({
    log,
    recent,
    baseline,
    onLongPress,
}: {
    log: Doc<"feelingLogs">;
    recent: Scores | null;
    baseline: Scores | null;
    onLongPress: () => void;
}) {
    const colors = useColors();
    return (
        <Pressable onLongPress={onLongPress} accessibilityHint="Long-press to delete">
            <Card>
                <View style={styles.row}>
                    <T size="headline" style={styles.grow}>
                        How it felt last
                    </T>
                    <T size="caption" tone="ink3">
                        {when(log.loggedAt)}
                    </T>
                </View>
                <View style={styles.row}>
                    {scoreKeys.map(([key, label, better]) => {
                        const delta = recent && baseline ? recent[key] - baseline[key] : null;
                        const flat = delta === null || Math.abs(delta) < 0.5;
                        const good = delta !== null && (better === "down" ? delta < 0 : delta > 0);
                        return (
                            <View key={key} style={local.score}>
                                <T style={[numerals, local.big, { color: colors[scoreTone(key, log[key])] }]}>
                                    {log[key]}
                                </T>
                                <T size="subhead" tone="ink2">
                                    {label}
                                </T>
                                {delta !== null ? (
                                    <T size="caption" weight="600" tone={flat ? "ink3" : good ? "good" : "warn"}>
                                        {flat
                                            ? "About the same"
                                            : `${delta < 0 ? "↓" : "↑"}${Math.abs(delta).toFixed(1)} on average`}
                                    </T>
                                ) : null}
                            </View>
                        );
                    })}
                </View>
                {log.tags.length ? (
                    <T size="caption" tone="ink2">
                        {log.tags.map((tag) => tagLabels[tag]).join(" · ")}
                    </T>
                ) : null}
                {log.note ? <T tone="ink2">{log.note}</T> : null}
            </Card>
        </Pressable>
    );
}

function Weeks({ weeks }: { weeks: number[] }) {
    const colors = useColors();
    const ordered = [...weeks].reverse();
    const top = Math.max(2, ...ordered);
    const labels = ["3 wk ago", "2 wk ago", "Last wk", "This wk"];
    return (
        <View style={local.weeks} accessibilityLabel={`Sessions each week: ${ordered.join(", ")}, this week last`}>
            {ordered.map((count, index) => (
                <View key={labels[index] ?? index} style={local.week}>
                    <T size="caption" weight="600">
                        {count}
                    </T>
                    <View style={[local.track, { backgroundColor: colors.raised }]}>
                        <View
                            style={{
                                height: `${Math.max(count ? 8 : 0, (count / top) * 100)}%`,
                                backgroundColor: index === ordered.length - 1 ? colors.accent : colors.ink3,
                                borderRadius: radius.sm / 2,
                            }}
                        />
                    </View>
                    <T size="caption" tone="ink3">
                        {labels[index]}
                    </T>
                </View>
            ))}
        </View>
    );
}

export default function Region() {
    const { slug } = useLocalSearchParams<{ slug: string }>();
    if (!isRegion(slug)) {
        return (
            <Screen header>
                <Empty title="Region not found" note="Pick one from the Body tab." />
            </Screen>
        );
    }
    return <Detail region={slug} />;
}

function Detail({ region }: { region: RegionSlug }) {
    const router = useRouter();
    const colors = useColors();
    const now = useHour();
    const data = useQuery(api.body.region, { region, now });
    const remove = useMutation(api.feelings.remove);

    if (!data) return <Loading />;
    const [latest, ...older] = data.logs;
    const { trend } = data.insight;
    const trained = data.insight.weekly.weeks.some((count) => count > 0);

    function confirmDelete(log: Doc<"feelingLogs">) {
        Alert.alert("Delete this log?", when(log.loggedAt), [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: () => void remove({ logId: log._id }).catch(report),
            },
        ]);
    }

    const row = (index: number) =>
        index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line } : null;

    return (
        <>
            <Stack.Screen options={{ title: regionName(region) }} />
            <Screen header>
                {data.care ? (
                    <Notice title="Consider seeing a physio or doctor" tone="danger">
                        {careNote}
                    </Notice>
                ) : null}

                {latest ? (
                    <Latest
                        log={latest}
                        recent={trend.recent}
                        baseline={trend.baseline}
                        onLongPress={() => confirmDelete(latest)}
                    />
                ) : (
                    <Empty
                        title="No logs yet"
                        note="Log how it feels now and again over the next days to see a trend."
                    />
                )}

                <Button label="Log how it feels" icon="plus" onPress={() => router.push(`/feel?region=${region}`)} />

                {data.chart.points.length ? (
                    <Card>
                        <T size="headline">Last 60 days</T>
                        <FeelingChart
                            from={data.chart.from}
                            to={now}
                            points={data.chart.points}
                            sessions={data.chart.sessions}
                        />
                    </Card>
                ) : null}

                {latest ? <SignalCard insight={data.insight} /> : null}

                <Card>
                    <T size="headline">Training</T>
                    {trained ? (
                        <>
                            <Weeks weeks={data.insight.weekly.weeks} />
                            <View style={[styles.row, { marginTop: space.xs }]}>
                                <View style={styles.grow}>
                                    <T style={[numerals, local.mid]}>{Math.round(data.insight.load7)}</T>
                                    <T size="caption" tone="ink3">
                                        Load this week
                                    </T>
                                </View>
                                <View style={styles.grow}>
                                    <T style={[numerals, local.mid]}>{Math.round(data.insight.load28 / 4)}</T>
                                    <T size="caption" tone="ink3">
                                        Weekly average, 4 weeks
                                    </T>
                                </View>
                            </View>
                            <T size="caption" tone="ink3">
                                Load is reps or seconds × how much the exercise works this region × effort.
                            </T>
                        </>
                    ) : (
                        <T tone="ink2">Not trained in the last 4 weeks. Pick an exercise below to start.</T>
                    )}
                </Card>

                {data.usedExercises.length ? (
                    <Card style={local.list}>
                        <T size="headline" style={local.heading}>
                            What you've done for it
                        </T>
                        {data.usedExercises.map((exercise, index) => (
                            <Pressable
                                key={exercise.slug}
                                accessibilityRole="button"
                                onPress={() => router.push(`/exercise/${exercise.slug}`)}
                                style={({ pressed }) => [local.item, row(index), pressed && { opacity: 0.6 }]}
                            >
                                <T style={styles.grow}>{exercise.name}</T>
                                <T size="caption" tone="ink3">
                                    {exercise.sets} {exercise.sets === 1 ? "set" : "sets"}
                                </T>
                                <Icon name="chevron.right" size={13} color={colors.ink3} />
                            </Pressable>
                        ))}
                    </Card>
                ) : null}

                {!data.care ? (
                    <Card style={local.list}>
                        <View style={local.heading}>
                            <T size="headline">Exercises for it</T>
                            <T size="caption" tone="ink3">
                                Ranked by how much each works this region, for your equipment and difficulty.
                            </T>
                        </View>
                        {data.suggestions.length ? (
                            data.suggestions.map((exercise, index) => (
                                <Pressable
                                    key={exercise.slug}
                                    accessibilityRole="button"
                                    onPress={() => router.push(`/exercise/${exercise.slug}`)}
                                    style={({ pressed }) => [local.item, row(index), pressed && { opacity: 0.6 }]}
                                >
                                    <T style={styles.grow}>{exercise.name}</T>
                                    <View style={{ width: 64 }}>
                                        <Bar value={exercise.loading} />
                                    </View>
                                    <Icon name="chevron.right" size={13} color={colors.ink3} />
                                </Pressable>
                            ))
                        ) : (
                            <T tone="ink2" style={{ paddingBottom: space.md }}>
                                Nothing in the library fits your equipment and difficulty for this region.
                            </T>
                        )}
                    </Card>
                ) : null}

                {older.length ? (
                    <Card style={local.list}>
                        <View style={[local.item, local.heading]}>
                            <T size="headline" style={styles.grow}>
                                Earlier logs
                            </T>
                            {scoreKeys.map(([key, label]) => (
                                <T key={key} size="caption" tone="ink3" style={local.cell}>
                                    {label}
                                </T>
                            ))}
                        </View>
                        {older.map((log, index) => (
                            <Pressable
                                key={log._id}
                                accessibilityRole="button"
                                accessibilityLabel={`${when(log.loggedAt)}: pain ${log.pain}, tension ${log.tension}, strength ${log.strength}`}
                                accessibilityHint="Long-press to delete"
                                onLongPress={() => confirmDelete(log)}
                                style={({ pressed }) => [local.item, row(index), pressed && { opacity: 0.6 }]}
                            >
                                <View style={styles.grow}>
                                    <T size="subhead">{day(log.loggedAt)}</T>
                                    {log.kind !== "manual" || log.tags.length ? (
                                        <T size="caption" tone="ink3">
                                            {[
                                                log.kind === "post-session"
                                                    ? "After a session"
                                                    : log.kind === "follow-up"
                                                      ? "Check-in"
                                                      : null,
                                                ...log.tags.map((tag) => tagLabels[tag]),
                                            ]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </T>
                                    ) : null}
                                </View>
                                {scoreKeys.map(([key]) => (
                                    <T
                                        key={key}
                                        style={[numerals, local.cell, { color: colors[scoreTone(key, log[key])] }]}
                                    >
                                        {log[key]}
                                    </T>
                                ))}
                            </Pressable>
                        ))}
                    </Card>
                ) : null}

                <T size="caption" tone="ink3" style={{ paddingHorizontal: space.xs }}>
                    {latest ? "Long-press a log to delete it. " : ""}
                    {disclaimer}
                </T>
            </Screen>
        </>
    );
}

const local = StyleSheet.create({
    score: { flex: 1, gap: 2 },
    big: { fontSize: 40, lineHeight: 46 },
    mid: { fontSize: 24, lineHeight: 30 },
    weeks: { flexDirection: "row", gap: space.md, height: 120, marginTop: space.xs },
    week: { flex: 1, alignItems: "center", gap: space.xs },
    track: { flex: 1, width: "100%", borderRadius: radius.sm / 2, justifyContent: "flex-end", overflow: "hidden" },
    list: { gap: 0, paddingVertical: space.xs },
    heading: { paddingTop: space.sm, paddingBottom: space.xs, gap: 2 },
    item: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 48, paddingVertical: space.sm },
    cell: { width: 56, textAlign: "center" },
});
