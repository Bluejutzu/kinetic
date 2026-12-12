import { usePaginatedQuery } from "convex/react";
import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Button, Card, Empty, Icon, Loading, Press, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import { minutes } from "../lib/format";
import { numerals, radius, space, useColors } from "../lib/theme";

const dayMs = 24 * 60 * 60 * 1000;

function weekStart(time: number) {
    const date = new Date(time);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return date.getTime();
}

function weekLabel(start: number) {
    const now = weekStart(Date.now());
    if (start === now) return "This week";
    if (start === now - 7 * dayMs) return "Last week";
    const end = new Date(start + 6 * dayMs);
    const from = new Date(start).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const to = end.toLocaleDateString(
        undefined,
        end.getMonth() === new Date(start).getMonth() ? { day: "numeric" } : { month: "short", day: "numeric" },
    );
    return `${from} – ${to}`;
}

export default function History() {
    const router = useRouter();
    const colors = useColors();
    const { results, status, loadMore } = usePaginatedQuery(api.sessions.history, {}, { initialNumItems: 20 });

    if (status === "LoadingFirstPage") return <Loading />;

    const weeks: { start: number; rows: typeof results }[] = [];
    for (const row of results) {
        const start = weekStart(row.startedAt);
        const last = weeks.at(-1);
        if (last?.start === start) last.rows.push(row);
        else weeks.push({ start, rows: [row] });
    }

    return (
        <>
            <Stack.Screen options={{ title: "History" }} />
            <Screen header>
                {results.length === 0 ? (
                    <>
                        <Empty
                            title="No sessions yet"
                            note="Every session you finish shows up here, grouped by week."
                        />
                        <Button label="Start one from Today" icon="play.fill" onPress={() => router.navigate("/")} />
                    </>
                ) : null}

                {weeks.map((week) => {
                    const total = week.rows.reduce(
                        (sum, row) => sum + (row.endedAt ? row.endedAt - row.startedAt : 0),
                        0,
                    );
                    return (
                        <View key={week.start} style={{ gap: space.sm }}>
                            <View style={[styles.row, local.heading]}>
                                <T size="headline" style={styles.grow}>
                                    {weekLabel(week.start)}
                                </T>
                                <T size="caption" tone="ink3">
                                    {week.rows.length} {week.rows.length === 1 ? "session" : "sessions"}
                                    {total ? ` · ${minutes(total)}` : ""}
                                </T>
                            </View>
                            <Card style={local.list}>
                                {week.rows.map((row, index) => {
                                    const date = new Date(row.startedAt);
                                    return (
                                        <Press
                                            key={row._id}
                                            accessibilityRole="button"
                                            onPress={() =>
                                                router.push(row.endedAt ? `/summary/${row._id}` : `/session/${row._id}`)
                                            }
                                            style={[
                                                local.row,
                                                index > 0 && {
                                                    borderTopColor: colors.line,
                                                    borderTopWidth: StyleSheet.hairlineWidth,
                                                },
                                            ]}
                                        >
                                            <View style={[local.date, { backgroundColor: colors.raised }]}>
                                                <T size="caption" tone="ink3" weight="600">
                                                    {date
                                                        .toLocaleDateString(undefined, { weekday: "short" })
                                                        .toUpperCase()}
                                                </T>
                                                <T style={[numerals, local.number, { color: colors.ink }]}>
                                                    {date.getDate()}
                                                </T>
                                            </View>
                                            <View style={[styles.grow, { gap: 2 }]}>
                                                <T size="headline">{row.name}</T>
                                                <T size="caption" tone="ink2">
                                                    {row.exerciseCount}{" "}
                                                    {row.exerciseCount === 1 ? "exercise" : "exercises"} ·{" "}
                                                    {row.setCount} {row.setCount === 1 ? "set" : "sets"}
                                                </T>
                                            </View>
                                            <T size="subhead" tone={row.endedAt ? "ink2" : "accent"} weight="600">
                                                {row.endedAt ? minutes(row.endedAt - row.startedAt) : "In progress"}
                                            </T>
                                            <Icon name="chevron.right" size={13} color={colors.ink3} />
                                        </Press>
                                    );
                                })}
                            </Card>
                        </View>
                    );
                })}

                {status === "CanLoadMore" ? (
                    <Button label="Show older sessions" kind="secondary" onPress={() => loadMore(20)} />
                ) : null}
            </Screen>
        </>
    );
}

const local = StyleSheet.create({
    heading: { paddingHorizontal: space.xs, marginTop: space.sm },
    list: { gap: 0, paddingVertical: space.xs },
    row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 64, paddingVertical: space.sm },
    date: { width: 48, height: 52, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
    number: { fontSize: 20, lineHeight: 24 },
});
