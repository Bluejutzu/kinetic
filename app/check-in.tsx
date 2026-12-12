import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

import { Button, Card, Empty, Icon, Loading, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import { checkInLabels, comingUp, dueNow } from "../convex/lib/followups";
import { day, disclaimer, regionName, report } from "../lib/format";
import { askForReminders, reminderState, syncReminders, type ReminderState } from "../lib/reminders";
import { numerals, radius, space, useColors } from "../lib/theme";
import { useNow } from "../lib/use-now";

type Scores = { pain: number; tension: number; strength: number };

const scoreKeys = [
    ["pain", "Pain", "down"],
    ["tension", "Tension", "down"],
    ["strength", "Strength", "up"],
] as const;

function inTime(ms: number) {
    const hours = Math.round(ms / 3_600_000);
    if (hours < 1) return "within the hour";
    if (hours < 24) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
    const days = Math.round(hours / 24);
    return `in ${days} ${days === 1 ? "day" : "days"}`;
}

function Baseline({ scores }: { scores: Scores }) {
    const colors = useColors();
    return (
        <View style={[styles.row, { gap: space.sm }]}>
            {scoreKeys.map(([key, label]) => (
                <View key={key} style={[local.score, { backgroundColor: colors.raised }]}>
                    <T style={[numerals, local.value, { color: colors.ink }]}>{scores[key]}</T>
                    <T size="caption" tone="ink3">
                        {label}
                    </T>
                </View>
            ))}
        </View>
    );
}

function Changes({ from, to }: { from: Scores | null; to: Scores | null }) {
    if (!to)
        return (
            <T size="caption" tone="ink3">
                Logged
            </T>
        );
    return (
        <View style={[styles.row, { gap: space.md }]}>
            {scoreKeys.map(([key, label, better]) => {
                const delta = from ? to[key] - from[key] : 0;
                const good = better === "down" ? delta < 0 : delta > 0;
                return (
                    <T
                        key={key}
                        size="caption"
                        weight="600"
                        tone={!from || delta === 0 ? "ink3" : good ? "good" : "warn"}
                    >
                        {label} {from && delta !== 0 ? `${from[key]}→${to[key]}` : to[key]}
                    </T>
                );
            })}
        </View>
    );
}

export default function CheckIn() {
    const router = useRouter();
    const colors = useColors();
    const list = useQuery(api.checkIns.list);
    const skip = useMutation(api.checkIns.skip).withOptimisticUpdate((store, { checkInId }) => {
        const current = store.getQuery(api.checkIns.list, {});
        if (current) {
            store.setQuery(
                api.checkIns.list,
                {},
                { ...current, pending: current.pending.filter((c) => c._id !== checkInId) },
            );
        }
    });
    const now = useNow(60_000);
    const [reminders, setReminders] = useState<ReminderState | null>(null);

    useEffect(() => {
        void reminderState()
            .then(setReminders)
            .catch(() => setReminders(null));
    }, []);

    if (list === undefined) return <Loading />;
    const due = dueNow(list.pending, now);
    const next = comingUp(list.pending, now);
    const soonest = next[0];

    async function turnOn() {
        try {
            const state = await askForReminders();
            setReminders(state);
            if (state === "on" && list) await syncReminders(list.pending);
        } catch (error) {
            report(error);
        }
    }

    return (
        <Screen header>
            {due.length === 0 && next.length === 0 && list.done.length === 0 ? (
                <Empty
                    title="Nothing to check yet"
                    note="After you train, Kinetic asks how each region feels a day, 3 days and a week later."
                />
            ) : null}

            {due.length ? (
                <View style={{ gap: 2, paddingHorizontal: space.xs }}>
                    <T size="title">{due.length} to check</T>
                    <T size="subhead" tone="ink2">
                        How does each one feel now? It takes a few seconds.
                    </T>
                </View>
            ) : next.length || list.done.length ? (
                <Animated.View entering={FadeIn.duration(300)}>
                    <Card style={local.caught}>
                        <View style={[local.tick, { backgroundColor: colors.good }]}>
                            <Icon name="checkmark" size={26} color={colors.onAccent} />
                        </View>
                        <T size="title">All caught up</T>
                        <T size="subhead" tone="ink2" style={{ textAlign: "center" }}>
                            {soonest
                                ? `Next up: ${regionName(soonest.region).toLowerCase()} ${inTime(soonest.dueAt - now)}.`
                                : "Nothing else is coming up."}
                        </T>
                    </Card>
                </Animated.View>
            ) : null}

            {due.map((item) => (
                <Animated.View key={item._id} exiting={FadeOut.duration(200)} layout={LinearTransition.duration(250)}>
                    <Card style={{ gap: space.md }}>
                        <View style={{ gap: 2 }}>
                            <T size="headline">{regionName(item.region)}</T>
                            <T size="subhead" tone="ink2">
                                {checkInLabels[item.offset]} after{" "}
                                {item.trainedAt ? `your session on ${day(item.trainedAt)}` : "your session"}
                            </T>
                        </View>
                        {item.baseline ? (
                            <View style={{ gap: space.xs }}>
                                <T size="caption" tone="ink3">
                                    Right after the session
                                </T>
                                <Baseline scores={item.baseline} />
                            </View>
                        ) : (
                            <T size="subhead" tone="ink3">
                                You didn't log this region right after the session.
                            </T>
                        )}
                        <View style={styles.row}>
                            <View style={styles.grow}>
                                <Button
                                    label="Log now"
                                    onPress={() => router.push(`/feel?region=${item.region}&checkInId=${item._id}`)}
                                />
                            </View>
                            <Button
                                label="Skip"
                                kind="secondary"
                                onPress={() => void skip({ checkInId: item._id }).catch(report)}
                            />
                        </View>
                    </Card>
                </Animated.View>
            ))}

            {next.length ? (
                <Animated.View layout={LinearTransition.duration(250)}>
                    <Card style={local.list}>
                        <T size="headline" style={local.heading}>
                            Coming up
                        </T>
                        {next.map((item, index) => (
                            <View
                                key={item._id}
                                style={[
                                    local.row,
                                    index > 0 && {
                                        borderTopColor: colors.line,
                                        borderTopWidth: StyleSheet.hairlineWidth,
                                    },
                                ]}
                            >
                                <Icon name="clock" size={16} color={colors.ink3} />
                                <T style={styles.grow}>{regionName(item.region)}</T>
                                <T size="subhead" tone="ink2">
                                    {inTime(item.dueAt - now)}
                                </T>
                            </View>
                        ))}
                    </Card>
                </Animated.View>
            ) : null}

            {list.done.length ? (
                <Animated.View layout={LinearTransition.duration(250)}>
                    <Card style={local.list}>
                        <View style={local.heading}>
                            <T size="headline">Recent check-ins</T>
                            <T size="caption" tone="ink3">
                                Compared with right after the session. Green got better, yellow got worse.
                            </T>
                        </View>
                        {list.done.map((item, index) => (
                            <View
                                key={item._id}
                                style={[
                                    local.done,
                                    index > 0 && {
                                        borderTopColor: colors.line,
                                        borderTopWidth: StyleSheet.hairlineWidth,
                                    },
                                ]}
                            >
                                <View style={styles.row}>
                                    <T weight="600" style={styles.grow}>
                                        {regionName(item.region)}
                                    </T>
                                    <T size="caption" tone="ink3">
                                        {checkInLabels[item.offset]} after
                                    </T>
                                </View>
                                <Changes from={item.baseline} to={item.result} />
                            </View>
                        ))}
                    </Card>
                </Animated.View>
            ) : null}

            {reminders === "ask" ? (
                <Card>
                    <T size="headline">Get a nudge when one is due</T>
                    <T size="subhead" tone="ink2">
                        Kinetic only sends check-in reminders, nothing else.
                    </T>
                    <Button label="Turn on reminders" icon="bell" kind="secondary" onPress={() => void turnOn()} />
                </Card>
            ) : reminders === "off" ? (
                <Card>
                    <T size="headline">Reminders are off</T>
                    <T size="subhead" tone="ink2">
                        Check-ins still show up here and on Today. You can allow notifications in iOS Settings.
                    </T>
                    <Button
                        label="Open iOS Settings"
                        kind="secondary"
                        onPress={() => void Linking.openSettings().catch(() => undefined)}
                    />
                </Card>
            ) : null}

            <T size="caption" tone="ink3" style={{ paddingHorizontal: space.xs }}>
                {disclaimer}
            </T>
        </Screen>
    );
}

const local = StyleSheet.create({
    score: { flex: 1, alignItems: "center", paddingVertical: space.sm, borderRadius: radius.sm },
    value: { fontSize: 22, lineHeight: 26 },
    caught: { alignItems: "center", paddingVertical: space.xl },
    tick: { width: 52, height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    list: { gap: 0, paddingVertical: space.xs },
    heading: { paddingTop: space.sm, paddingBottom: space.xs, gap: 2 },
    row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 44 },
    done: { gap: 4, paddingVertical: space.sm },
});
