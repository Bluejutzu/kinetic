import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, View } from "react-native";

import { Bar, Button, Card, Loading, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { day, minutes, regionName, report } from "../../lib/format";
import { leave } from "../../lib/nav";
import { Gone } from "../../components/route-error";

export default function Summary() {
    const { id } = useLocalSearchParams<{ id: Id<"sessions"> }>();
    const router = useRouter();
    const data = useQuery(api.sessions.get, { sessionId: id });
    const remove = useMutation(api.sessions.remove);

    if (data === undefined) return <Loading />;
    if (data === null) return <Gone />;
    const { session, sets, exercises, loads } = data;
    const top = loads[0]?.load ?? 1;
    const lastActivity = session.endedAt ?? Math.max(session.startedAt, ...sets.map((s) => s.completedAt));
    const names = new Map(exercises.map((e) => [e.slug, e.name]));
    const perExercise = [...new Set(sets.map((s) => s.exerciseSlug))].map((slug) => ({
        slug,
        sets: sets.filter((s) => s.exerciseSlug === slug),
    }));

    function confirmDelete() {
        Alert.alert("Delete this session?", "Its sets are deleted too. This can't be undone.", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: () =>
                    void remove({ sessionId: id })
                        .then(() => leave())
                        .catch(report),
            },
        ]);
    }

    return (
        <>
            <Stack.Screen options={{ title: day(session.startedAt) }} />
            <Screen header>
                <View style={styles.row}>
                    <Card style={styles.grow}>
                        <T size="caption" tone="ink3">
                            Time
                        </T>
                        <T size="title">{minutes(lastActivity - session.startedAt)}</T>
                    </Card>
                    <Card style={styles.grow}>
                        <T size="caption" tone="ink3">
                            Sets
                        </T>
                        <T size="title">{sets.length}</T>
                    </Card>
                    <Card style={styles.grow}>
                        <T size="caption" tone="ink3">
                            Exercises
                        </T>
                        <T size="title">{perExercise.length}</T>
                    </Card>
                </View>

                <Card>
                    <T size="title">Regions trained</T>
                    {loads.length === 0 ? (
                        <T tone="ink2">No sets logged.</T>
                    ) : (
                        loads.map(({ region, load }) => (
                            <View key={region} style={styles.row}>
                                <T style={{ width: 110 }}>{regionName(region)}</T>
                                <Bar value={load / top} />
                            </View>
                        ))
                    )}
                </Card>

                <Card>
                    <T size="title">What you did</T>
                    {perExercise.map(({ slug, sets: done }) => (
                        <View key={slug}>
                            <T weight="600">{names.get(slug) ?? slug}</T>
                            <T size="caption" tone="ink2">
                                {done
                                    .map(
                                        (s) =>
                                            `${s.reps ?? `${s.seconds}s`}${s.weightKg !== undefined ? ` @ ${s.weightKg} kg` : ""}`,
                                    )
                                    .join(" · ")}{" "}
                                · effort {Math.round((done.reduce((sum, s) => sum + s.rpe, 0) / done.length) * 10) / 10}
                            </T>
                        </View>
                    ))}
                </Card>

                {session.endedAt === undefined ? (
                    <Button label="Back to session" onPress={() => router.replace(`/session/${id}`)} />
                ) : (
                    <Button label="Done" onPress={() => router.dismissTo("/")} />
                )}
                <Button label="Delete session" kind="danger" onPress={confirmDelete} />
            </Screen>
        </>
    );
}
