import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";

import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";
import { categories, type Category } from "../convex/lib/model";
import { categoryLabels, regionName, target } from "../lib/format";
import { categorySymbols, radius, space, touch, useCategoryColors, useColors } from "../lib/theme";
import { Button, Card, Chip, Icon, Loading, Press, T, styles } from "./ui";

function worked(exercise: Doc<"exercises">) {
    const main = exercise.targets.filter((t) => t.role === "primary" || t.loading >= 0.6);
    const shown = main.length ? main : [...exercise.targets].sort((a, b) => b.loading - a.loading).slice(0, 1);
    return shown.map((t) => regionName(t.region)).join(", ");
}

export function ExerciseList({ onPick, hide = [] }: { onPick: (exercise: Doc<"exercises">) => void; hide?: string[] }) {
    const colors = useColors();
    const tints = useCategoryColors();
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

    function clear() {
        setSearch("");
        setCategory(null);
        setMine(false);
    }

    return (
        <View style={styles.stack}>
            <View style={[local.search, { backgroundColor: colors.panel, borderColor: colors.line }]}>
                <Icon name="magnifyingglass" size={16} color={colors.ink3} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search by name or body part"
                    placeholderTextColor={colors.ink3}
                    clearButtonMode="while-editing"
                    autoCorrect={false}
                    returnKeyType="search"
                    style={[local.input, { color: colors.ink }]}
                />
            </View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={local.chips}
                style={local.rail}
            >
                <Chip label="My equipment" on={mine} onPress={() => setMine(!mine)} />
                {categories.map((c) => (
                    <Chip
                        key={c}
                        label={categoryLabels[c]}
                        on={category === c}
                        onPress={() => setCategory(category === c ? null : c)}
                    />
                ))}
            </ScrollView>

            {shown.length === 0 ? (
                <Card style={{ alignItems: "center", paddingVertical: space.xl }}>
                    <T tone="ink2">Nothing matches.</T>
                    <Button label="Clear filters" kind="secondary" onPress={clear} />
                </Card>
            ) : (
                <View style={{ gap: space.sm }}>
                    <T size="caption" tone="ink3" style={{ paddingHorizontal: space.xs }}>
                        {shown.length} {shown.length === 1 ? "exercise" : "exercises"}
                        {mine ? " you can do with your equipment" : ""}
                    </T>
                    <Card style={local.list}>
                        {shown.map((exercise, index) => (
                            <Press
                                key={exercise._id}
                                onPress={() => onPick(exercise)}
                                accessibilityRole="button"
                                style={[
                                    local.row,
                                    index > 0 && {
                                        borderTopColor: colors.line,
                                        borderTopWidth: StyleSheet.hairlineWidth,
                                    },
                                ]}
                            >
                                <View style={[local.badge, { backgroundColor: colors.raised }]}>
                                    <Icon
                                        name={categorySymbols[exercise.category]}
                                        size={20}
                                        color={tints[exercise.category]}
                                    />
                                </View>
                                <View style={[styles.grow, { gap: 2 }]}>
                                    <T size="headline">{exercise.name}</T>
                                    <T size="caption" tone="ink2">
                                        {worked(exercise)}
                                    </T>
                                </View>
                                <T size="caption" tone="ink3" style={local.dose}>
                                    {target(exercise.dose, exercise.dose.perSide)}
                                </T>
                            </Press>
                        ))}
                    </Card>
                </View>
            )}
        </View>
    );
}

const local = StyleSheet.create({
    search: {
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        minHeight: touch - 4,
        borderRadius: radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: space.md,
    },
    input: { flex: 1, fontSize: 16, minHeight: touch - 4 },
    rail: { marginHorizontal: -space.lg },
    chips: { gap: space.sm, paddingHorizontal: space.lg },
    list: { gap: 0, paddingVertical: space.xs },
    row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 60, paddingVertical: space.sm },
    badge: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    dose: { maxWidth: 96, textAlign: "right" },
});
