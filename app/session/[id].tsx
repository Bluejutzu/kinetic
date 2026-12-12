import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ActionSheetIOS,
    Alert,
    KeyboardAvoidingView,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
    useWindowDimensions,
    type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ExercisePicker } from "../../components/exercise-picker";
import { HowToSheet } from "../../components/how-to-sheet";
import { Gone } from "../../components/route-error";
import { Glass, Loading } from "../../components/ui";
import { Countdown } from "../../components/workout/countdown";
import { Ring } from "../../components/workout/ring";
import { api } from "../../convex/_generated/api";
import type { Doc, Id } from "../../convex/_generated/dataModel";
import { categoryLabels, clock, report, target } from "../../lib/format";
import { leave } from "../../lib/nav";
import { categorySymbols, numerals, radius, space, workoutColors as c } from "../../lib/theme";
import { stamp, useNow } from "../../lib/use-now";
import { endWorkout, showWorkout } from "../../lib/workout-activity";

type Data = NonNullable<FunctionReturnType<typeof api.sessions.get>>;
type Draft = { value: number; rpe: number; weight: string; band: string | null };
type Page = "focus" | "metrics" | "plan";
type Hold = { slug: string; startedAt: number; endsAt: number };

const pages: { key: Page; label: string }[] = [
    { key: "focus", label: "Focus" },
    { key: "metrics", label: "Metrics" },
    { key: "plan", label: "Plan" },
];

const bands = ["light", "medium", "heavy"];
const restColor = c.warn;

export default function SessionScreen() {
    const { id, fresh } = useLocalSearchParams<{ id: Id<"sessions">; fresh?: string }>();
    const data = useQuery(api.sessions.get, { sessionId: id });

    if (data === undefined) return <Loading />;
    if (data === null) return <Gone />;
    if (data.session.endedAt !== undefined) return <Redirect href={`/summary/${id}`} />;
    return <Workout id={id} data={data} fresh={fresh === "1" && data.sets.length === 0} />;
}

function Workout({ id, data, fresh }: { id: Id<"sessions">; data: Data; fresh: boolean }) {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const logSet = useMutation(api.sessions.logSet);
    const deleteSet = useMutation(api.sessions.deleteSet);
    const addExercise = useMutation(api.sessions.addExercise);
    const removeExercise = useMutation(api.sessions.removeExercise);
    const finish = useMutation(api.sessions.finish);
    const remove = useMutation(api.sessions.remove);

    const [counting, setCounting] = useState(fresh);
    const [page, setPage] = useState<Page>("focus");
    const [picked, setPicked] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, Draft>>({});
    const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
    const [hold, setHold] = useState<Hold | null>(null);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [dock, setDock] = useState(140);
    const [howTo, setHowTo] = useState<Doc<"exercises"> | null>(null);
    const pager = useRef<ScrollViewInstance>(null);
    const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const now = useNow(rest || hold ? 200 : 1000);

    const { session, sets } = data;
    const plan = session.plan;
    const exercises = useMemo(() => new Map(data.exercises.map((e) => [e.slug, e] as const)), [data.exercises]);
    const setsBySlug = useMemo(() => {
        const map = new Map<string, Doc<"sets">[]>();
        for (const set of sets) map.set(set.exerciseSlug, [...(map.get(set.exerciseSlug) ?? []), set]);
        return map;
    }, [sets]);

    const firstOpen = plan.find((item) => (setsBySlug.get(item.exerciseSlug)?.length ?? 0) < item.sets);
    const currentSlug =
        picked && plan.some((item) => item.exerciseSlug === picked) ? picked : (firstOpen ?? plan.at(-1))?.exerciseSlug;
    const current = currentSlug ? exercises.get(currentSlug) : undefined;
    const currentItem = plan.find((item) => item.exerciseSlug === currentSlug);
    const currentDone = currentSlug ? (setsBySlug.get(currentSlug)?.length ?? 0) : 0;
    const color = current ? c.category[current.category] : c.accent;
    const setLabel = currentItem ? `Set ${Math.min(currentDone + 1, currentItem.sets)} of ${currentItem.sets}` : "";
    const resting = rest !== null && now < rest.endsAt;
    const restOver = rest !== null && now >= rest.endsAt;

    useEffect(() => {
        void activateKeepAwakeAsync("workout").catch(() => undefined);
        return () => {
            void deactivateKeepAwake("workout").catch(() => undefined);
            if (holdTimer.current) clearTimeout(holdTimer.current);
        };
    }, []);

    const exerciseName = current?.name;
    const exerciseCategory = current?.category;
    useEffect(() => {
        if (!exerciseName || !exerciseCategory) return;
        showWorkout({
            sessionId: id,
            exercise: exerciseName,
            detail: setLabel,
            color,
            symbol: categorySymbols[exerciseCategory],
            startedAt: session.startedAt,
            restEndsAt: restOver ? 0 : (rest?.endsAt ?? 0),
        });
    }, [id, exerciseName, exerciseCategory, setLabel, color, session.startedAt, rest?.endsAt, restOver]);

    const restBuzzed = useRef(0);
    useEffect(() => {
        if (!rest || !restOver || restBuzzed.current === rest.endsAt) return;
        restBuzzed.current = rest.endsAt;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }, [rest, restOver]);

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

    async function commit(slug: string, value?: number) {
        const exercise = exercises.get(slug);
        const item = plan.find((i) => i.exerciseSlug === slug);
        if (!exercise || !item) return;
        const draft = draftFor(exercise);
        const weight = draft.weight.trim() ? Number(draft.weight.replace(",", ".")) : undefined;
        if (weight !== undefined && Number.isNaN(weight)) {
            Alert.alert("Check the weight", "Enter it as a number, like 7.5.");
            return;
        }
        setBusy(true);
        try {
            const amount = value ?? draft.value;
            await logSet({
                sessionId: id,
                exerciseSlug: slug,
                ...(exercise.mode === "reps" ? { reps: amount } : { seconds: amount }),
                weightKg: weight,
                band: draft.band ?? undefined,
                rpe: draft.rpe,
            });
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
            if ((setsBySlug.get(slug)?.length ?? 0) + 1 >= item.sets) {
                const next = plan.find(
                    (i) => i.exerciseSlug !== slug && (setsBySlug.get(i.exerciseSlug)?.length ?? 0) < i.sets,
                );
                if (next) setPicked(next.exerciseSlug);
            }
            const restSeconds = item.restSeconds;
            setRest(restSeconds > 0 ? { endsAt: stamp() + restSeconds * 1000, total: restSeconds } : null);
        } catch (error) {
            report(error);
        } finally {
            setBusy(false);
        }
    }

    function finishHold(done: Hold, endedAt: number) {
        if (holdTimer.current) clearTimeout(holdTimer.current);
        holdTimer.current = null;
        setHold(null);
        void commit(done.slug, Math.max(1, Math.round((endedAt - done.startedAt) / 1000)));
    }

    function goTo(next: Page) {
        setPage(next);
        pager.current?.scrollTo({ x: pages.findIndex((p) => p.key === next) * width, animated: true });
    }

    function primary() {
        if (!current) {
            setPicking(true);
            return;
        }
        if (current.mode === "reps") {
            void commit(current.slug);
            return;
        }
        if (hold) {
            finishHold(hold, Math.min(stamp(), hold.endsAt));
            return;
        }
        const startedAt = stamp();
        const next = { slug: current.slug, startedAt, endsAt: startedAt + draftFor(current).value * 1000 };
        setRest(null);
        setHold(next);
        holdTimer.current = setTimeout(() => finishHold(next, next.endsAt), next.endsAt - startedAt);
        goTo("focus");
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
    }

    function end() {
        const options = sets.length
            ? ["Finish and save", "Discard session", "Keep going"]
            : ["Discard session", "Keep going"];
        ActionSheetIOS.showActionSheetWithOptions(
            {
                title: sets.length ? "End this session?" : "Nothing logged yet",
                message: sets.length ? undefined : "Ending now throws this session away.",
                options,
                destructiveButtonIndex: sets.length ? 1 : 0,
                cancelButtonIndex: options.length - 1,
                userInterfaceStyle: "dark",
            },
            (index) => {
                const choice = options[index];
                if (choice === "Finish and save") {
                    void finish({ sessionId: id })
                        .then(({ kept }) => {
                            endWorkout();
                            if (kept) router.replace(`/summary/${id}`);
                            else leave();
                        })
                        .catch(report);
                }
                if (choice === "Discard session") {
                    void remove({ sessionId: id })
                        .then(() => {
                            endWorkout();
                            leave();
                        })
                        .catch(report);
                }
            },
        );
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

    const draft = current ? draftFor(current) : null;
    const elapsed = clock(now - session.startedAt);
    const totalReps = sets.reduce((sum, set) => sum + (set.reps ?? 0), 0);
    const totalHold = sets.reduce((sum, set) => sum + (set.seconds ?? 0), 0);
    const finished = plan.filter((item) => (setsBySlug.get(item.exerciseSlug)?.length ?? 0) >= item.sets).length;
    const upNext = plan.find(
        (i) => i.exerciseSlug !== currentSlug && (setsBySlug.get(i.exerciseSlug)?.length ?? 0) < i.sets,
    );
    const action = !current
        ? "Add an exercise"
        : current.mode === "reps"
          ? "Log set"
          : hold
            ? "Done"
            : `Start ${draft?.value ?? 0}s hold`;
    const step = current?.mode === "reps" ? 1 : 5;

    return (
        <View style={local.screen}>
            <StatusBar barStyle="light-content" />
            <KeyboardAvoidingView style={local.grow} behavior="padding">
                <View style={[local.top, { paddingTop: insets.top + space.xs }]}>
                    <Pressable onPress={end} accessibilityRole="button" accessibilityLabel="End session" hitSlop={6}>
                        <Glass interactive dark fallback={c.raised} style={local.capsule}>
                            <Text style={local.smallText}>End</Text>
                        </Glass>
                    </Pressable>
                    <Text style={[numerals, local.topClock]} accessibilityLabel={`Elapsed ${elapsed}`}>
                        {elapsed}
                    </Text>
                    <Pressable
                        onPress={() => setPicking(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Add exercise"
                        hitSlop={6}
                    >
                        <Glass interactive dark fallback={c.raised} style={local.round}>
                            <SymbolView name="plus" size={20} tintColor={c.ink} weight="semibold" />
                        </Glass>
                    </Pressable>
                </View>
                <Glass dark fallback={c.panel} style={local.tabs}>
                    {pages.map((p) => (
                        <Pressable
                            key={p.key}
                            onPress={() => goTo(p.key)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: page === p.key }}
                            style={[local.tab, page === p.key ? local.tabOn : null]}
                        >
                            <Text style={[local.tabText, { color: page === p.key ? c.ink : c.ink2 }]}>{p.label}</Text>
                        </Pressable>
                    ))}
                </Glass>

                <ScrollView
                    ref={pager}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onMomentumScrollEnd={(event) =>
                        setPage(pages[Math.round(event.nativeEvent.contentOffset.x / width)]?.key ?? "focus")
                    }
                    style={local.grow}
                >
                    <ScrollView
                        style={{ width }}
                        contentContainerStyle={[local.focus, { paddingBottom: dock + space.lg }]}
                        keyboardShouldPersistTaps="handled"
                    >
                        {current && draft && currentItem ? (
                            <>
                                <View style={local.row}>
                                    <SymbolView name={categorySymbols[current.category]} size={18} tintColor={color} />
                                    <Text style={[local.kicker, { color }]}>
                                        {categoryLabels[current.category].toUpperCase()} · {setLabel.toUpperCase()}
                                    </Text>
                                </View>
                                <Text style={local.name} numberOfLines={2} adjustsFontSizeToFit>
                                    {current.name}
                                </Text>
                                <View style={local.row}>
                                    <Text style={local.sub}>{target(currentItem, current.dose.perSide)}</Text>
                                    <Pressable
                                        onPress={() => setHowTo(current)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`How to do ${current.name}`}
                                        hitSlop={8}
                                        style={({ pressed }) => [local.howTo, { opacity: pressed ? 0.6 : 1 }]}
                                    >
                                        <SymbolView name="play.circle.fill" size={18} tintColor={color} />
                                        <Text style={[local.smallText, { color }]}>How to</Text>
                                    </Pressable>
                                </View>

                                {hold ? (
                                    <Ring
                                        progress={(hold.endsAt - now) / (hold.endsAt - hold.startedAt)}
                                        color={color}
                                        track={c.raised}
                                    >
                                        <Text style={[numerals, local.ringValue, { color }]}>
                                            {clock(hold.endsAt - now + 999)}
                                        </Text>
                                        <Text style={local.ringLabel}>Hold</Text>
                                    </Ring>
                                ) : resting && rest ? (
                                    <View style={local.center}>
                                        <Ring
                                            progress={(rest.endsAt - now) / (rest.total * 1000)}
                                            color={restColor}
                                            track={c.raised}
                                        >
                                            <Text style={[numerals, local.ringValue, { color: restColor }]}>
                                                {clock(rest.endsAt - now + 999)}
                                            </Text>
                                            <Text style={local.ringLabel}>Rest</Text>
                                        </Ring>
                                        <View style={local.row}>
                                            <Small
                                                label="+15s"
                                                onPress={() =>
                                                    setRest({ endsAt: rest.endsAt + 15000, total: rest.total + 15 })
                                                }
                                            />
                                            <Small label="Skip rest" onPress={() => setRest(null)} />
                                        </View>
                                        {upNext && currentDone >= currentItem.sets ? (
                                            <Text style={local.sub}>
                                                Up next: {exercises.get(upNext.exerciseSlug)?.name}
                                            </Text>
                                        ) : null}
                                    </View>
                                ) : (
                                    <View style={local.dial}>
                                        <Round
                                            symbol="minus"
                                            label="Less"
                                            onPress={() => update(current, { value: Math.max(1, draft.value - step) })}
                                        />
                                        <View style={local.center}>
                                            <Text
                                                style={[numerals, local.big, { color }]}
                                                accessibilityLabel={`${draft.value} ${current.mode}`}
                                            >
                                                {draft.value}
                                            </Text>
                                            <Text style={local.unit}>
                                                {current.mode === "reps" ? "REPS" : "SECONDS"}
                                            </Text>
                                        </View>
                                        <Round
                                            symbol="plus"
                                            label="More"
                                            onPress={() =>
                                                update(current, {
                                                    value: Math.min(
                                                        current.mode === "reps" ? 500 : 3600,
                                                        draft.value + step,
                                                    ),
                                                })
                                            }
                                        />
                                    </View>
                                )}

                                {!hold ? (
                                    <View style={local.extras}>
                                        <Text style={local.label}>Effort · 1 easy, 10 nothing left</Text>
                                        <View style={local.rpe}>
                                            {Array.from({ length: 10 }, (_, i) => i + 1).map((rpe) => (
                                                <Pressable
                                                    key={rpe}
                                                    accessibilityRole="radio"
                                                    accessibilityLabel={`Effort ${rpe}`}
                                                    accessibilityState={{ selected: draft.rpe === rpe }}
                                                    onPress={() => update(current, { rpe })}
                                                    style={[
                                                        local.rpeItem,
                                                        { backgroundColor: draft.rpe === rpe ? color : c.raised },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            local.rpeText,
                                                            { color: draft.rpe === rpe ? c.onAccent : c.ink2 },
                                                        ]}
                                                    >
                                                        {rpe}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                        {current.equipment.some((e) => e === "dumbbell" || e === "kettlebell") ? (
                                            <TextInput
                                                value={draft.weight}
                                                onChangeText={(weight) => update(current, { weight })}
                                                keyboardType="decimal-pad"
                                                placeholder="Weight in kg"
                                                placeholderTextColor={c.ink3}
                                                keyboardAppearance="dark"
                                                style={local.input}
                                            />
                                        ) : null}
                                        {current.equipment.includes("band") ? (
                                            <View style={local.row}>
                                                {bands.map((band) => (
                                                    <Small
                                                        key={band}
                                                        label={`${band[0]?.toUpperCase()}${band.slice(1)}`}
                                                        on={draft.band === band}
                                                        color={color}
                                                        onPress={() =>
                                                            update(current, { band: draft.band === band ? null : band })
                                                        }
                                                    />
                                                ))}
                                            </View>
                                        ) : null}
                                    </View>
                                ) : null}
                            </>
                        ) : (
                            <View style={local.center}>
                                <Text style={local.name}>Empty session</Text>
                                <Text style={local.sub}>Add an exercise to get going.</Text>
                            </View>
                        )}
                    </ScrollView>

                    <ScrollView
                        style={{ width }}
                        contentContainerStyle={[local.metrics, { paddingBottom: dock + space.lg }]}
                    >
                        <Metric value={elapsed} unit="ELAPSED" color={restColor} large />
                        {resting && rest ? (
                            <Metric value={clock(rest.endsAt - now + 999)} unit="REST LEFT" color={restColor} />
                        ) : null}
                        <Metric value={String(sets.length)} unit="SETS" />
                        {totalReps ? <Metric value={String(totalReps)} unit="REPS" /> : null}
                        {totalHold ? <Metric value={clock(totalHold * 1000)} unit="HELD" /> : null}
                        <Metric value={`${finished}/${plan.length}`} unit="EXERCISES DONE" />
                    </ScrollView>

                    <ScrollView
                        style={{ width }}
                        contentContainerStyle={[local.plan, { paddingBottom: dock + space.lg }]}
                    >
                        {plan.map((item) => {
                            const exercise = exercises.get(item.exerciseSlug);
                            const logged = setsBySlug.get(item.exerciseSlug) ?? [];
                            const selected = item.exerciseSlug === currentSlug;
                            const tint = exercise ? c.category[exercise.category] : c.ink3;
                            return (
                                <Pressable
                                    key={item.exerciseSlug}
                                    onPress={() => setPicked(item.exerciseSlug)}
                                    onLongPress={() =>
                                        logged.length ? undefined : confirmRemoveExercise(item.exerciseSlug)
                                    }
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                    style={[local.card, selected ? { borderColor: tint } : null]}
                                >
                                    <View style={local.row}>
                                        <Text style={[local.cardTitle, local.grow]}>
                                            {exercise?.name ?? item.exerciseSlug}
                                        </Text>
                                        <Text
                                            style={[
                                                local.cardMeta,
                                                logged.length >= item.sets ? { color: tint } : null,
                                            ]}
                                        >
                                            {logged.length}/{item.sets}
                                        </Text>
                                    </View>
                                    <Text style={local.cardMeta}>{target(item, exercise?.dose.perSide)}</Text>
                                    {logged.map((set, i) => (
                                        <Pressable
                                            key={set._id}
                                            onLongPress={() => confirmDeleteSet(set)}
                                            accessibilityRole="button"
                                            accessibilityHint="Long-press to delete"
                                        >
                                            <Text style={local.cardSet}>
                                                {i + 1}.{" "}
                                                {set.reps !== undefined ? `${set.reps} reps` : `${set.seconds}s`}
                                                {set.weightKg !== undefined ? ` · ${set.weightKg} kg` : ""}
                                                {set.band ? ` · ${set.band} band` : ""} · effort {set.rpe}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </Pressable>
                            );
                        })}
                        <Text style={local.hint}>
                            Tap an exercise to do it next. Long-press a set to delete it, or an empty exercise to remove
                            it.
                        </Text>
                    </ScrollView>
                </ScrollView>

                <View
                    style={[local.dock, { paddingBottom: insets.bottom + space.sm }]}
                    onLayout={(event) => setDock(event.nativeEvent.layout.height)}
                    pointerEvents="box-none"
                >
                    {page !== "focus" && current && draft ? (
                        <Glass dark fallback={c.panel} style={local.status}>
                            <Text style={[local.dockText, local.grow]} numberOfLines={1}>
                                {current.name} · {setLabel}
                            </Text>
                            {resting && rest ? (
                                <Pressable onPress={() => setRest(null)} accessibilityRole="button" hitSlop={8}>
                                    <Text style={[numerals, local.dockText, { color: restColor }]}>
                                        Rest {clock(rest.endsAt - now + 999)} · Skip
                                    </Text>
                                </Pressable>
                            ) : (
                                <Text style={local.dockText}>
                                    {draft.value}
                                    {current.mode === "reps" ? " reps" : "s"} · effort {draft.rpe}
                                </Text>
                            )}
                        </Glass>
                    ) : null}
                    <Pressable
                        onPress={primary}
                        disabled={busy}
                        accessibilityRole="button"
                        style={{ opacity: busy ? 0.5 : 1 }}
                    >
                        <Glass interactive dark tint={color} fallback={color} style={local.go}>
                            <Text style={local.goText}>{action}</Text>
                        </Glass>
                    </Pressable>
                </View>
            </KeyboardAvoidingView>

            {counting ? (
                <Countdown color={color} title={current?.name ?? "Your session"} onDone={() => setCounting(false)} />
            ) : null}

            <HowToSheet exercise={howTo} onClose={() => setHowTo(null)} />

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
        </View>
    );
}

function Small({
    label,
    onPress,
    on,
    color = c.accent,
}: {
    label: string;
    onPress: () => void;
    on?: boolean;
    color?: string;
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={on === undefined ? undefined : { selected: on }}
            hitSlop={6}
            style={({ pressed }) => [
                local.small,
                { backgroundColor: on ? color : c.raised, opacity: pressed ? 0.7 : 1 },
            ]}
        >
            <Text style={[local.smallText, { color: on ? c.onAccent : c.ink }]}>{label}</Text>
        </Pressable>
    );
}

function Round({ symbol, label, onPress }: { symbol: SFSymbol; label: string; onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [local.dialButton, { opacity: pressed ? 0.6 : 1 }]}
        >
            <SymbolView name={symbol} size={28} tintColor={c.ink} weight="bold" />
        </Pressable>
    );
}

function Metric({
    value,
    unit,
    color = c.ink,
    large,
}: {
    value: string;
    unit: string;
    color?: string;
    large?: boolean;
}) {
    return (
        <View accessible accessibilityLabel={`${unit.toLowerCase()} ${value}`}>
            <Text
                style={[numerals, { color, fontSize: large ? 80 : 56, lineHeight: large ? 88 : 62 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
            >
                {value}
            </Text>
            <Text style={local.metricUnit} numberOfLines={1}>
                {unit}
            </Text>
        </View>
    );
}

const local = StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    grow: { flex: 1 },
    center: { alignItems: "center", justifyContent: "center", gap: space.lg },
    row: { flexDirection: "row", alignItems: "center", gap: space.sm },
    top: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: space.lg,
        paddingBottom: space.sm,
    },
    topClock: { color: c.ink, fontSize: 20 },
    round: {
        width: 44,
        height: 44,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
    howTo: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, paddingHorizontal: space.sm },
    tabOn: { backgroundColor: "rgba(255,255,255,0.16)" },
    capsule: { minHeight: 44, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: "center" },
    status: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        minHeight: 40,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
    },
    tabs: {
        flexDirection: "row",
        marginHorizontal: space.lg,
        padding: 3,
        borderRadius: radius.pill,
    },
    tab: { flex: 1, minHeight: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    tabText: { fontSize: 15, fontWeight: "600" },
    focus: { padding: space.xl, gap: space.lg, alignItems: "center", flexGrow: 1, justifyContent: "center" },
    kicker: { fontSize: 13, fontWeight: "700", letterSpacing: 0.6 },
    name: { color: c.ink, fontSize: 34, lineHeight: 40, fontWeight: "800", textAlign: "center" },
    sub: { color: c.ink2, fontSize: 17, textAlign: "center" },
    dial: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", alignSelf: "stretch" },
    dialButton: {
        width: 64,
        height: 64,
        borderRadius: radius.pill,
        backgroundColor: c.raised,
        alignItems: "center",
        justifyContent: "center",
    },
    big: { fontSize: 120, lineHeight: 128 },
    unit: { color: c.ink2, fontSize: 15, fontWeight: "700", letterSpacing: 1, marginTop: -space.md },
    ringValue: { fontSize: 64, lineHeight: 72 },
    ringLabel: { color: c.ink2, fontSize: 17, fontWeight: "600" },
    extras: { gap: space.sm, alignSelf: "stretch" },
    label: { color: c.ink3, fontSize: 13, fontWeight: "600" },
    rpe: { flexDirection: "row", gap: 4 },
    rpeItem: { flex: 1, height: 44, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
    rpeText: { fontSize: 17, fontWeight: "700" },
    input: {
        height: 48,
        borderRadius: radius.sm,
        paddingHorizontal: space.lg,
        fontSize: 17,
        color: c.ink,
        backgroundColor: c.raised,
    },
    small: {
        minHeight: 40,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
    },
    smallText: { fontSize: 15, fontWeight: "600" },
    metrics: { padding: space.xl, gap: space.lg },
    metricUnit: { color: c.ink2, fontSize: 15, fontWeight: "700", letterSpacing: 1 },
    plan: { padding: space.lg, gap: space.md },
    card: {
        backgroundColor: c.panel,
        borderRadius: radius.md,
        borderWidth: 2,
        borderColor: "transparent",
        padding: space.lg,
        gap: space.xs,
    },
    cardTitle: { color: c.ink, fontSize: 17, fontWeight: "600" },
    cardMeta: { color: c.ink3, fontSize: 15 },
    cardSet: { color: c.ink2, fontSize: 15, paddingVertical: 2 },
    hint: { color: c.ink3, fontSize: 13, textAlign: "center", paddingVertical: space.sm },
    dock: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, gap: space.sm },
    dockText: { color: c.ink2, fontSize: 15 },
    go: { minHeight: 64, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    goText: { color: c.onAccent, fontSize: 20, fontWeight: "700" },
});
