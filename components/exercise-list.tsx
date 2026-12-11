import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";
import { categories, type Category } from "../convex/lib/model";
import { categoryLabels, regionName, target } from "../lib/format";
import { radius, space, touch, useColors } from "../lib/theme";
import { Card, Chip, Loading, T, styles } from "./ui";

export function ExerciseList({ onPick, hide = [] }: { onPick: (exercise: Doc<"exercises">) => void; hide?: string[] }) {
    const colors = useColors();
    const exercises = useQuery(api.library.exercises);
    const settings = useQuery(api.settings.get);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<Category | null>(null);
    const [mine, setMine] = useState(true);

    const shown = useMemo(() => {
        if (!exercises) return [];
        const needle = search.trim().toLowerCase();
        return exercises.filter((e) => {
            if (hide.includes(e.slug)) return false;
            if (category && e.category !== category) return false;
            if (mine && settings && !e.equipment.every((item) => settings.equipment.includes(item))) return false;
            if (!needle) return true;
            return (
                e.name.toLowerCase().includes(needle) ||
                e.targets.some((t) => regionName(t.region).toLowerCase().includes(needle))
            );
        });
    }, [exercises, settings, search, category, mine, hide]);

    if (!exercises) return <Loading />;

    return (
        <View style={styles.stack}>
            <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search by name or body part"
                placeholderTextColor={colors.ink3}
                clearButtonMode="while-editing"
                autoCorrect={false}
                style={[local.search, { backgroundColor: colors.panel, borderColor: colors.line, color: colors.ink }]}
            />
            <View style={styles.wrap}>
                <Chip label="My equipment" on={mine} onPress={() => setMine(!mine)} />
                {categories.map((c) => (
                    <Chip
                        key={c}
                        label={categoryLabels[c]}
                        on={category === c}
                        onPress={() => setCategory(category === c ? null : c)}
                    />
                ))}
            </View>
            {shown.length === 0 ? (
                <T tone="ink2">Nothing matches. Try clearing a filter.</T>
            ) : (
                shown.map((exercise) => (
                    <Pressable key={exercise._id} onPress={() => onPick(exercise)} accessibilityRole="button">
                        {({ pressed }) => (
                            <Card style={{ opacity: pressed ? 0.7 : 1 }}>
                                <View style={styles.row}>
                                    <T weight="600" style={styles.grow}>
                                        {exercise.name}
                                    </T>
                                    <T size="caption" tone="ink3">
                                        {target(exercise.dose, exercise.dose.perSide)}
                                    </T>
                                </View>
                                <T size="caption" tone="ink2">
                                    {categoryLabels[exercise.category]} ·{" "}
                                    {exercise.targets
                                        .filter((t) => t.role === "primary" || t.loading >= 0.6)
                                        .map((t) => regionName(t.region))
                                        .join(", ")}
                                </T>
                            </Card>
                        )}
                    </Pressable>
                ))
            )}
        </View>
    );
}

const local = StyleSheet.create({
    search: {
        minHeight: touch - 4,
        borderRadius: radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: space.lg,
        fontSize: 16,
    },
});
