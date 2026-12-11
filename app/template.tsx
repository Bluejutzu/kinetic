import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";

import { ExercisePicker } from "../components/exercise-picker";
import { Button, Card, Empty, Loading, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import type { Doc, Id } from "../convex/_generated/dataModel";
import type { PlanItem } from "../convex/lib/model";
import { defaultItem } from "../convex/lib/plan";
import { report } from "../lib/format";
import { leave } from "../lib/nav";
import { radius, space, useColors } from "../lib/theme";

function Mini({
    label,
    value,
    step,
    min,
    max,
    onChange,
}: {
    label: string;
    value: number;
    step: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
}) {
    const colors = useColors();
    const press = (text: string, next: number) => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${text === "−" ? "Less" : "More"} ${label}`}
            onPress={() => onChange(Math.min(max, Math.max(min, next)))}
            style={[local.mini, { backgroundColor: colors.raised }]}
        >
            <T weight="600">{text}</T>
        </Pressable>
    );
    return (
        <View style={[styles.grow, styles.center, { gap: space.xs }]}>
            <T size="caption" tone="ink3">
                {label}
            </T>
            <View style={styles.row}>
                {press("−", value - step)}
                <T weight="600" style={{ minWidth: 32, textAlign: "center" }}>
                    {value}
                </T>
                {press("+", value + step)}
            </View>
        </View>
    );
}

export default function TemplateEditor() {
    const { id } = useLocalSearchParams<{ id?: Id<"templates"> }>();
    const stored = useQuery(api.templates.get, id ? { templateId: id } : "skip");
    const exercises = useQuery(api.library.exercises);
    if (!exercises || (id && stored === undefined)) return <Loading />;
    if (id && stored === null) {
        return (
            <Screen header>
                <Empty title="Template not found" note="It may have been deleted." />
                <Button label="Back" kind="secondary" onPress={leave} />
            </Screen>
        );
    }
    return <Editor id={id} initial={stored ?? undefined} exercises={exercises} />;
}

function Editor({
    id,
    initial,
    exercises,
}: {
    id?: Id<"templates">;
    initial?: Doc<"templates">;
    exercises: Doc<"exercises">[];
}) {
    const colors = useColors();
    const save = useMutation(api.templates.save);
    const remove = useMutation(api.templates.remove);
    const [name, setName] = useState(initial?.name ?? "");
    const [items, setItems] = useState<PlanItem[]>(initial?.items ?? []);
    const [picking, setPicking] = useState(false);
    const [busy, setBusy] = useState(false);
    const names = new Map(exercises.map((e) => [e.slug, e] as const));

    function change(index: number, patch: Partial<PlanItem>) {
        setItems((all) => all.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    }

    async function submit() {
        setBusy(true);
        try {
            await save({ templateId: id, name, items });
            leave();
        } catch (error) {
            report(error);
        } finally {
            setBusy(false);
        }
    }

    function confirmDelete() {
        if (!id) return;
        Alert.alert("Delete this template?", undefined, [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: () =>
                    void remove({ templateId: id })
                        .then(() => leave())
                        .catch(report),
            },
        ]);
    }

    return (
        <>
            <Stack.Screen options={{ title: id ? "Edit template" : "New template" }} />
            <Screen header>
                <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Name, like Knee day"
                    placeholderTextColor={colors.ink3}
                    maxLength={60}
                    style={[local.name, { color: colors.ink, backgroundColor: colors.panel, borderColor: colors.line }]}
                />
                {items.map((item, index) => {
                    const exercise = names.get(item.exerciseSlug);
                    const reps = item.reps !== undefined;
                    return (
                        <Card key={item.exerciseSlug}>
                            <View style={styles.row}>
                                <T weight="600" style={styles.grow}>
                                    {exercise?.name ?? item.exerciseSlug}
                                </T>
                                <Pressable
                                    hitSlop={12}
                                    accessibilityRole="button"
                                    onPress={() => setItems((all) => all.filter((_, i) => i !== index))}
                                >
                                    <T tone="danger" size="caption" weight="600">
                                        Remove
                                    </T>
                                </Pressable>
                            </View>
                            <View style={styles.row}>
                                <Mini
                                    label="Sets"
                                    value={item.sets}
                                    step={1}
                                    min={1}
                                    max={20}
                                    onChange={(sets) => change(index, { sets })}
                                />
                                <Mini
                                    label={reps ? "Reps" : "Seconds"}
                                    value={item.reps ?? item.seconds ?? 0}
                                    step={reps ? 1 : 5}
                                    min={1}
                                    max={reps ? 500 : 3600}
                                    onChange={(value) => change(index, reps ? { reps: value } : { seconds: value })}
                                />
                                <Mini
                                    label="Rest"
                                    value={item.restSeconds}
                                    step={15}
                                    min={0}
                                    max={600}
                                    onChange={(restSeconds) => change(index, { restSeconds })}
                                />
                            </View>
                        </Card>
                    );
                })}
                <Button label="Add exercise" kind="secondary" onPress={() => setPicking(true)} />
                <Button
                    label="Save"
                    onPress={() => void submit()}
                    busy={busy}
                    disabled={!name.trim() || !items.length}
                />
                {id ? <Button label="Delete template" kind="danger" onPress={confirmDelete} /> : null}
            </Screen>
            <ExercisePicker
                open={picking}
                onClose={() => setPicking(false)}
                hide={items.map((item) => item.exerciseSlug)}
                onPick={(exercise) => setItems((all) => [...all, defaultItem(exercise)])}
            />
        </>
    );
}

const local = StyleSheet.create({
    name: {
        minHeight: 52,
        borderRadius: radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: space.lg,
        fontSize: 17,
    },
    mini: { width: 40, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
});
