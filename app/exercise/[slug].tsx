import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Demo } from "../../components/demo";
import { Bar, Button, Card, Empty, Icon, Loading, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { categoryLabels, difficultyLabels, equipmentLabels, regionName, report, target } from "../../lib/format";
import { categorySymbols, numerals, radius, space, useCategoryColors, useColors } from "../../lib/theme";

const roleLabels = { primary: "Main", secondary: "Also", stabilizer: "Steadies", mobilized: "Moves" } as const;
const benefitLabels = {
    strength: "Strength",
    rangeOfMotion: "Range of motion",
    tensionRelief: "Tension relief",
    jointStability: "Joint stability",
} as const;

export default function ExerciseDetail() {
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const router = useRouter();
    const exercise = useQuery(api.library.exercise, { slug });
    const active = useQuery(api.sessions.active);
    const startWith = useMutation(api.sessions.startWith);
    const [busy, setBusy] = useState(false);
    const colors = useColors();
    const tints = useCategoryColors();

    if (exercise === undefined || active === undefined) return <Loading />;
    if (exercise === null) return <Empty title="Not found" note="This exercise isn't in the library anymore." />;

    async function go() {
        setBusy(true);
        try {
            const sessionId = await startWith({ exerciseSlug: slug });
            router.push(`/session/${sessionId}?fresh=1`);
        } catch (error) {
            report(error);
        } finally {
            setBusy(false);
        }
    }

    const { evidenceNote, ...scores } = exercise.benefit;

    return (
        <>
            <Stack.Screen options={{ title: exercise.name }} />
            <Screen header>
                <Demo slug={exercise.slug} name={exercise.name} />

                <Card style={{ gap: space.md }}>
                    <View style={styles.row}>
                        <Icon name={categorySymbols[exercise.category]} size={22} color={tints[exercise.category]} />
                        <T size="caption" weight="700" style={{ color: tints[exercise.category] }}>
                            {categoryLabels[exercise.category].toUpperCase()} ·{" "}
                            {difficultyLabels[exercise.difficulty].toUpperCase()}
                        </T>
                    </View>
                    <T style={[numerals, { fontSize: 34, lineHeight: 40 }]}>
                        {target(exercise.dose, exercise.dose.perSide)}
                    </T>
                    <T size="subhead" tone="ink2">
                        {exercise.equipment.length
                            ? exercise.equipment.map((item) => equipmentLabels[item]).join(", ")
                            : "No equipment needed"}
                    </T>
                    <Button
                        label={active ? "Add to current session" : "Start now"}
                        icon={active ? "plus" : "play.fill"}
                        onPress={() => void go()}
                        busy={busy}
                    />
                </Card>

                <Card>
                    <T size="headline">How to do it</T>
                    {exercise.instructions.map((step, i) => (
                        <View key={step} style={[styles.row, { alignItems: "flex-start" }]}>
                            <View style={[local.step, { backgroundColor: colors.raised }]}>
                                <T size="caption" weight="700">
                                    {i + 1}
                                </T>
                            </View>
                            <T style={styles.grow}>{step}</T>
                        </View>
                    ))}
                </Card>

                <Card>
                    <T size="headline">Cues</T>
                    {exercise.cues.map((cue) => (
                        <T key={cue} tone="ink2">
                            • {cue}
                        </T>
                    ))}
                    <T size="headline">Common mistakes</T>
                    {exercise.mistakes.map((mistake) => (
                        <T key={mistake} tone="ink2">
                            • {mistake}
                        </T>
                    ))}
                </Card>

                <Card>
                    <T size="headline">Works</T>
                    {[...exercise.targets]
                        .sort((a, b) => b.loading - a.loading)
                        .map((t) => (
                            <View key={t.region} style={styles.row}>
                                <T style={{ width: 110 }}>{regionName(t.region)}</T>
                                <Bar value={t.loading} />
                                <T size="caption" tone="ink3" style={{ width: 64, textAlign: "right" }}>
                                    {roleLabels[t.role]}
                                </T>
                            </View>
                        ))}
                </Card>

                <Card>
                    <T size="headline">How it may help</T>
                    {(Object.keys(benefitLabels) as (keyof typeof benefitLabels)[])
                        .filter((key) => scores[key] !== undefined)
                        .map((key) => (
                            <View key={key} style={styles.row}>
                                <T style={{ width: 130 }}>{benefitLabels[key]}</T>
                                <Bar value={(scores[key] ?? 0) / 5} />
                                <T size="caption" tone="ink3" style={{ width: 28, textAlign: "right" }}>
                                    {scores[key]}/5
                                </T>
                            </View>
                        ))}
                    <T size="caption" tone="ink2">
                        {evidenceNote}
                    </T>
                </Card>
            </Screen>
        </>
    );
}

const local = StyleSheet.create({
    step: {
        width: 24,
        height: 24,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -1,
    },
});
