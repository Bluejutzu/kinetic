import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Pressable, View } from "react-native";

import { FeelingChart } from "../../components/feeling-chart";
import { SignalCard } from "../../components/signal-card";
import { Bar, Button, Card, Empty, Loading, Notice, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { regionSlugs, type RegionSlug } from "../../convex/lib/model";
import { careNote, disclaimer, regionName, report, tagLabels, when } from "../../lib/format";
import { space } from "../../lib/theme";
import { useHour } from "../../lib/use-now";

function isRegion(value: string | undefined): value is RegionSlug {
    return regionSlugs.some((slug) => slug === value);
}

function Scores({ log }: { log: Doc<"feelingLogs"> }) {
    return (
        <View style={{ gap: space.xs }}>
            {(
                [
                    ["Pain", log.pain, log.pain >= 7 ? "danger" : log.pain >= 4 ? "warn" : "accent"],
                    ["Tension", log.tension, log.tension >= 7 ? "danger" : log.tension >= 4 ? "warn" : "accent"],
                    ["Strength", log.strength, "accent"],
                ] as const
            ).map(([label, value, tone]) => (
                <View key={label} style={styles.row}>
                    <T style={{ width: 80 }}>{label}</T>
                    <Bar value={value / 10} tone={tone} />
                    <T weight="600" style={{ width: 24, textAlign: "right" }}>
                        {value}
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
    const now = useHour();
    const data = useQuery(api.body.region, { region, now });
    const remove = useMutation(api.feelings.remove);

    if (!data) return <Loading />;
    const [latest, ...older] = data.logs;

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

    return (
        <>
            <Stack.Screen options={{ title: regionName(region) }} />
            <Screen header>
                <T size="caption" tone="ink3">
                    {disclaimer}
                </T>

                {data.care ? (
                    <Notice title="Consider seeing a physio or doctor" tone="danger">
                        {careNote}
                    </Notice>
                ) : null}

                {latest ? (
                    <Card>
                        <View style={styles.row}>
                            <T size="title" style={styles.grow}>
                                Latest
                            </T>
                            <T size="caption" tone="ink3">
                                {when(latest.loggedAt)}
                            </T>
                        </View>
                        <Scores log={latest} />
                        {latest.tags.length ? (
                            <T size="caption" tone="ink2">
                                {latest.tags.map((tag) => tagLabels[tag]).join(" · ")}
                            </T>
                        ) : null}
                        {latest.note ? <T tone="ink2">{latest.note}</T> : null}
                    </Card>
                ) : (
                    <Empty
                        title="No logs yet"
                        note="Log how it feels now and again over the next days to see a trend."
                    />
                )}

                <Button label="Log how it feels" onPress={() => router.push(`/feel?region=${region}`)} />

                <SignalCard insight={data.insight} />

                <Card>
                    <T size="title">Over the last 60 days</T>
                    <FeelingChart
                        from={data.chart.from}
                        to={now}
                        points={data.chart.points}
                        sessions={data.chart.sessions}
                    />
                </Card>

                <Card>
                    <T size="title">Training</T>
                    <View style={styles.row}>
                        <View style={styles.grow}>
                            <T size="caption" tone="ink3">
                                Load, 7 days
                            </T>
                            <T size="title">{Math.round(data.insight.load7)}</T>
                        </View>
                        <View style={styles.grow}>
                            <T size="caption" tone="ink3">
                                Load, 28 days
                            </T>
                            <T size="title">{Math.round(data.insight.load28)}</T>
                        </View>
                        <View style={styles.grow}>
                            <T size="caption" tone="ink3">
                                Per week
                            </T>
                            <T size="title">{data.insight.weekly.perWeek.toFixed(1)}</T>
                        </View>
                    </View>
                    <T size="caption" tone="ink3">
                        Sessions each week, newest first: {data.insight.weekly.weeks.join(" · ")}. Load adds up reps or
                        seconds × how much each exercise works this region × effort.
                    </T>
                </Card>

                {data.usedExercises.length ? (
                    <Card>
                        <T size="title">What you've done for it</T>
                        {data.usedExercises.map((exercise) => (
                            <Pressable
                                key={exercise.slug}
                                accessibilityRole="button"
                                onPress={() => router.push(`/exercise/${exercise.slug}`)}
                                style={styles.row}
                            >
                                <T style={styles.grow}>{exercise.name}</T>
                                <T size="caption" tone="ink3">
                                    {exercise.sets} {exercise.sets === 1 ? "set" : "sets"}
                                </T>
                            </Pressable>
                        ))}
                    </Card>
                ) : null}

                {!data.care ? (
                    <Card>
                        <T size="title">Exercises for it</T>
                        {data.suggestions.length ? (
                            data.suggestions.map((exercise) => (
                                <Pressable
                                    key={exercise.slug}
                                    accessibilityRole="button"
                                    onPress={() => router.push(`/exercise/${exercise.slug}`)}
                                    style={styles.row}
                                >
                                    <T style={styles.grow}>{exercise.name}</T>
                                    <View style={{ width: 80 }}>
                                        <Bar value={exercise.loading} />
                                    </View>
                                </Pressable>
                            ))
                        ) : (
                            <T tone="ink2">
                                Nothing in the library fits your equipment and difficulty for this region.
                            </T>
                        )}
                        <T size="caption" tone="ink3">
                            Ranked by how much each works this region, using your equipment and difficulty settings.
                        </T>
                    </Card>
                ) : null}

                {older.length ? (
                    <Card>
                        <T size="title">Earlier logs</T>
                        {older.map((log) => (
                            <Pressable
                                key={log._id}
                                accessibilityRole="button"
                                accessibilityHint="Long-press to delete"
                                onLongPress={() => confirmDelete(log)}
                            >
                                <T size="caption" tone="ink3">
                                    {when(log.loggedAt)}
                                    {log.kind === "post-session" ? " · after a session" : ""}
                                </T>
                                <T>
                                    Pain {log.pain} · Tension {log.tension} · Strength {log.strength}
                                    {log.tags.length ? ` · ${log.tags.map((tag) => tagLabels[tag]).join(", ")}` : ""}
                                </T>
                            </Pressable>
                        ))}
                        <T size="caption" tone="ink3">
                            Long-press a log to delete it.
                        </T>
                    </Card>
                ) : null}

                {latest ? (
                    <Button label="Delete latest log" kind="danger" onPress={() => confirmDelete(latest)} />
                ) : null}
            </Screen>
        </>
    );
}
