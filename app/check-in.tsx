import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { Button, Card, Empty, Loading, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import { checkInLabels, comingUp, dueNow } from "../convex/lib/followups";
import { day, disclaimer, regionName, report } from "../lib/format";
import { askForReminders, reminderState, syncReminders, type ReminderState } from "../lib/reminders";
import { useNow } from "../lib/use-now";
import { space } from "../lib/theme";

type Scores = { pain: number; tension: number; strength: number };

function scoreLine(scores: Scores) {
    return `Pain ${scores.pain} · Tension ${scores.tension} · Strength ${scores.strength}`;
}

function change(label: string, from: number, to: number) {
    return from === to ? `${label} ${to}` : `${label} ${from} → ${to}`;
}

function inTime(ms: number) {
    const hours = Math.round(ms / 3_600_000);
    if (hours < 1) return "within the hour";
    if (hours < 24) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
    const days = Math.round(hours / 24);
    return `in ${days} ${days === 1 ? "day" : "days"}`;
}

export default function CheckIn() {
    const router = useRouter();
    const list = useQuery(api.checkIns.list);
    const skip = useMutation(api.checkIns.skip);
    const now = useNow(60_000);
    const [reminders, setReminders] = useState<ReminderState | null>(null);

    useEffect(() => {
        void reminderState().then(setReminders);
    }, []);

    if (list === undefined) return <Loading />;
    const due = dueNow(list.pending, now);
    const next = comingUp(list.pending, now);

    async function turnOn() {
        const state = await askForReminders();
        setReminders(state);
        if (state === "on" && list) await syncReminders(list.pending);
    }

    return (
        <Screen header>
            <T size="caption" tone="ink3">
                {disclaimer}
            </T>

            {due.length === 0 && next.length === 0 && list.done.length === 0 ? (
                <Empty
                    title="Nothing to check yet"
                    note="After you train, Kinetic asks how each region feels a day, 3 days and a week later."
                />
            ) : null}

            {due.map((item) => (
                <Card key={item._id} style={{ gap: space.md }}>
                    <View style={{ gap: 2 }}>
                        <T size="headline">{regionName(item.region)}</T>
                        <T size="subhead" tone="ink2">
                            {checkInLabels[item.offset]} after{" "}
                            {item.trainedAt ? `your session on ${day(item.trainedAt)}` : "your session"}
                        </T>
                    </View>
                    <T size="subhead" tone="ink3">
                        {item.baseline
                            ? `Right after: ${scoreLine(item.baseline)}`
                            : "You didn't log this region right after the session."}
                    </T>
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
            ))}

            {next.length ? (
                <Card>
                    <T size="headline">Coming up</T>
                    {next.map((item) => (
                        <View key={item._id} style={[styles.row, { minHeight: 32 }]}>
                            <T style={styles.grow}>{regionName(item.region)}</T>
                            <T tone="ink2">{inTime(item.dueAt - now)}</T>
                        </View>
                    ))}
                </Card>
            ) : null}

            {list.done.length ? (
                <Card>
                    <T size="headline">Recent check-ins</T>
                    <T size="caption" tone="ink3">
                        Compared with right after the session. This shows what you logged, not proof of cause.
                    </T>
                    {list.done.map((item) => (
                        <View key={item._id} style={{ gap: 2, paddingVertical: space.xs }}>
                            <T weight="600">
                                {regionName(item.region)} · {checkInLabels[item.offset]} after
                            </T>
                            <T size="subhead" tone="ink2">
                                {item.result && item.baseline
                                    ? [
                                          change("Pain", item.baseline.pain, item.result.pain),
                                          change("Tension", item.baseline.tension, item.result.tension),
                                          change("Strength", item.baseline.strength, item.result.strength),
                                      ].join(" · ")
                                    : item.result
                                      ? scoreLine(item.result)
                                      : "Logged"}
                            </T>
                        </View>
                    ))}
                </Card>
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
                        Check-ins still show up here and on Today. You can allow notifications in Settings.
                    </T>
                    <Button
                        label="Open Settings"
                        kind="secondary"
                        onPress={() => void Linking.openSettings().catch(() => undefined)}
                    />
                </Card>
            ) : null}
        </Screen>
    );
}
