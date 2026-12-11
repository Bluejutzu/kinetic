import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ExercisePicker } from "../../components/exercise-picker";
import { RestTimer } from "../../components/rest-timer";
import { Button, Card, Chip, Loading, Stepper, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { clock, report, target } from "../../lib/format";
import { leave } from "../../lib/nav";
import { Gone } from "../../components/route-error";
import { radius, space, useColors } from "../../lib/theme";
import { useNow } from "../../lib/use-now";

type Draft = { value: number; rpe: number; weight: string; band: string | null };

const bands = ["light", "medium", "heavy"];

export default function SessionScreen() {
    const { id } = useLocalSearchParams<{ id: Id<"sessions"> }>();
    const router = useRouter();
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const data = useQuery(api.sessions.get, { sessionId: id });
    const logSet = useMutation(api.sessions.logSet);
    const deleteSet = useMutation(api.sessions.deleteSet);
    const addExercise = useMutation(api.sessions.addExercise);
    const removeExercise = useMutation(api.sessions.removeExercise);
    const finish = useMutation(api.sessions.finish);
    const remove = useMutation(api.sessions.remove);
    const now = useNow(1000);

    const [picked, setPicked] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, Draft>>({});
    const [rest, setRest] = useState<{ seconds: number; key: number } | null>(null);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);

    const exercises = useMemo(
        () => new Map((data?.exercises ?? []).map((e) => [e.slug, e] as const)),
        [data?.exercises],
    );

    const setsBySlug = useMemo(() => {
        const map = new Map<string, Doc<"sets">[]>();
        for (const set of data?.sets ?? []) map.set(set.exerciseSlug, [...(map.get(set.exerciseSlug) ?? []), set]);
        return map;
    }, [data?.sets]);

    const endRest = useCallback(() => setRest(null), []);

    if (data === undefined) return <Loading />;
    if (data === null) return <Gone />;
    const { session } = data;
    if (session.endedAt !== undefined) return <Redirect href={`/summary/${id}`} />;

    const plan = session.plan;
    const firstOpen = plan.find((item) => (setsBySlug.get(item.exerciseSlug)?.length ?? 0) < item.sets);
    const currentSlug =
        picked && plan.some((item) => item.exerciseSlug === picked) ? picked : (firstOpen ?? plan.at(-1))?.exerciseSlug;
    const current = currentSlug ? exercises.get(currentSlug) : undefined;
    const currentItem = plan.find((item) => item.exerciseSlug === currentSlug);

    function draftFor(exercise: Doc<"exercises">): Draft {
        const stored = drafts[exercise.slug];
        if (stored) return stored;
        const last = setsBySlug.get(exercise.slug)?.at(-1);
        const item = plan.find((i) => i.exerciseSlug === exercise.slug);
        const value =
            last?.reps ??
            last?.seconds ??
            item?.reps ??
            item?.seconds ??
            exercise.dose.reps ??
            exercise.dose.seconds ??
            10;
        return {
            value,
            rpe: last?.rpe ?? 6,
            weight: last?.weightKg !== undefined ? String(last.weightKg) : "",
            band: last?.band ?? null,
        };
    }

    function update(exercise: Doc<"exercises">, change: Partial<Draft>) {
        setDrafts((all) => ({ ...all, [exercise.slug]: { ...draftFor(exercise), ...change } }));
    }

    async function log() {
        if (!current || !currentItem) return;
        const draft = draftFor(current);
        const weight = draft.weight.trim() ? Number(draft.weight.replace(",", ".")) : undefined;
        if (weight !== undefined && Number.isNaN(weight)) {
            Alert.alert("Weight", "Enter the weight as a number, like 7.5.");
            return;
        }
        setBusy(true);
        try {
            await logSet({
                sessionId: id,
                exerciseSlug: current.slug,
                ...(current.mode === "reps" ? { reps: draft.value } : { seconds: draft.value }),
                weightKg: weight,
                band: draft.band ?? undefined,
                rpe: draft.rpe,
            });
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            const done = (setsBySlug.get(current.slug)?.length ?? 0) + 1;
            if (done >= currentItem.sets) {
                const next = plan.find(
                    (item) =>
                        item.exerciseSlug !== current.slug &&
                        (setsBySlug.get(item.exerciseSlug)?.length ?? 0) < item.sets,
                );
                if (next) setPicked(next.exerciseSlug);
            }
            if (currentItem.restSeconds > 0) {
                setRest((previous) => ({ seconds: currentItem.restSeconds, key: (previous?.key ?? 0) + 1 }));
            }
        } catch (error) {
            report(error);
        } finally {
            setBusy(false);
        }
    }

    function confirmDeleteSet(set: Doc<"sets">) {
        Alert.alert("Delete this set?", undefined, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => void deleteSet({ setId: set._id }).catch(report) },
        ]);
    }

    function confirmRemoveExercise(slug: string) {
        Alert.alert("Remove from this session?", undefined, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Remove",
                style: "destructive",
                onPress: () => void removeExercise({ sessionId: id, exerciseSlug: slug }).catch(report),
            },
        ]);
    }

    function confirmFinish() {
        Alert.alert(
            data?.sets.length ? "Finish session?" : "Nothing logged yet",
            data?.sets.length ? undefined : "Finishing now discards this session.",
            [
                { text: "Keep going", style: "cancel" },
                {
                    text: "Finish",
                    onPress: () =>
                        void finish({ sessionId: id })
                            .then(({ kept }) => (kept ? router.replace(`/summary/${id}`) : leave()))
                            .catch(report),
                },
            ],
        );
    }

    function confirmDiscard() {
        Alert.alert("Discard session?", "Every set in it is deleted.", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Discard",
                style: "destructive",
                onPress: () =>
                    void remove({ sessionId: id })
                        .then(() => leave())
                        .catch(report),
            },
        ]);
    }

    const draft = current ? draftFor(current) : null;
    const usesWeight = current?.equipment.some((item) => item === "dumbbell" || item === "kettlebell");
    const usesBand = current?.equipment.includes("band");

    return (
        <>
            <Stack.Screen
                options={{
                    title: clock(now - session.startedAt),
                    headerRight: () => (
                        <Pressable onPress={confirmFinish} hitSlop={12} accessibilityRole="button">
                            <T tone="accent" weight="700">
                                Finish
                            </T>
                        </Pressable>
                    ),
                }}
            />
            <KeyboardAvoidingView
                style={[styles.grow, { backgroundColor: colors.bg }]}
                behavior="padding"
                keyboardVerticalOffset={100}
            >
                <ScrollView contentContainerStyle={[styles.stack, { padding: space.lg }]}>
                    {plan.length === 0 ? (
                        <T tone="ink2">Add an exercise to get going.</T>
                    ) : (
                        plan.map((item) => {
                            const exercise = exercises.get(item.exerciseSlug);
                            const logged = setsBySlug.get(item.exerciseSlug) ?? [];
                            const selected = item.exerciseSlug === currentSlug;
                            return (
                                <Pressable
                                    key={item.exerciseSlug}
                                    onPress={() => setPicked(item.exerciseSlug)}
                                    onLongPress={() =>
                                        logged.length ? undefined : confirmRemoveExercise(item.exerciseSlug)
                                    }
                                    accessibilityRole="button"
                                >
                                    <Card style={selected ? { borderColor: colors.accent, borderWidth: 1.5 } : null}>
                                        <View style={styles.row}>
                                            <T weight="600" style={styles.grow}>
                                                {exercise?.name ?? item.exerciseSlug}
                                            </T>
                                            <T size="caption" tone={logged.length >= item.sets ? "accent" : "ink3"}>
                                                {logged.length}/{item.sets} · {target(item, exercise?.dose.perSide)}
                                            </T>
                                        </View>
                                        {logged.map((set, i) => (
                                            <Pressable
                                                key={set._id}
                                                onLongPress={() => confirmDeleteSet(set)}
                                                accessibilityRole="button"
                                            >
                                                <T size="caption" tone="ink2">
                                                    Set {i + 1}:{" "}
                                                    {set.reps !== undefined ? `${set.reps} reps` : `${set.seconds}s`}
                                                    {set.weightKg !== undefined ? ` · ${set.weightKg} kg` : ""}
                                                    {set.band ? ` · ${set.band} band` : ""} · effort {set.rpe}
                                                </T>
                                            </Pressable>
                                        ))}
                                    </Card>
                                </Pressable>
                            );
                        })
                    )}
                    <Button label="Add exercise" kind="secondary" onPress={() => setPicking(true)} />
                    <Button label="Discard session" kind="danger" onPress={confirmDiscard} />
                    <T size="caption" tone="ink3">
                        Long-press a set to delete it, or an empty exercise to remove it.
                    </T>
                </ScrollView>

                {current && draft ? (
                    <View
                        style={[
                            local.panel,
                            {
                                backgroundColor: colors.panel,
                                borderColor: colors.line,
                                paddingBottom: insets.bottom + space.md,
                            },
                        ]}
                    >
                        {rest ? <RestTimer key={rest.key} seconds={rest.seconds} onDone={endRest} /> : null}
                        <T weight="600">{current.name}</T>
                        <Stepper
                            value={draft.value}
                            onChange={(value) => update(current, { value })}
                            step={current.mode === "reps" ? 1 : 5}
                            max={current.mode === "reps" ? 500 : 3600}
                            unit={current.mode === "reps" ? "reps" : "seconds"}
                        />
                        <View>
                            <T size="caption" tone="ink3">
                                Effort (1 easy, 10 nothing left)
                            </T>
                            <View style={local.rpe}>
                                {Array.from({ length: 10 }, (_, i) => i + 1).map((rpe) => (
                                    <Pressable
                                        key={rpe}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected: draft.rpe === rpe }}
                                        onPress={() => update(current, { rpe })}
                                        style={[
                                            local.rpeItem,
                                            { backgroundColor: draft.rpe === rpe ? colors.accent : colors.raised },
                                        ]}
                                    >
                                        <T weight="600" tone={draft.rpe === rpe ? "onAccent" : "ink2"}>
                                            {rpe}
                                        </T>
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                        {usesWeight ? (
                            <View style={styles.row}>
                                <T tone="ink2">Weight</T>
                                <TextInput
                                    value={draft.weight}
                                    onChangeText={(weight) => update(current, { weight })}
                                    keyboardType="decimal-pad"
                                    placeholder="kg"
                                    placeholderTextColor={colors.ink3}
                                    style={[local.weight, { color: colors.ink, backgroundColor: colors.raised }]}
                                />
                            </View>
                        ) : null}
                        {usesBand ? (
                            <View style={styles.wrap}>
                                {bands.map((band) => (
                                    <Chip
                                        key={band}
                                        label={band}
                                        on={draft.band === band}
                                        onPress={() => update(current, { band: draft.band === band ? null : band })}
                                    />
                                ))}
                            </View>
                        ) : null}
                        <Button label="Log set" onPress={() => void log()} busy={busy} />
                    </View>
                ) : null}
            </KeyboardAvoidingView>

            <ExercisePicker
                open={picking}
                onClose={() => setPicking(false)}
                hide={plan.map((item) => item.exerciseSlug)}
                onPick={(exercise) => {
                    setPicking(false);
                    setPicked(exercise.slug);
                    void addExercise({ sessionId: id, exerciseSlug: exercise.slug }).catch(report);
                }}
            />
        </>
    );
}

const local = StyleSheet.create({
    panel: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
        padding: space.lg,
        gap: space.md,
    },
    rpe: { flexDirection: "row", gap: 4, marginTop: space.xs },
    rpeItem: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
    weight: { flex: 1, height: 44, borderRadius: radius.sm, paddingHorizontal: space.md, fontSize: 16 },
});
