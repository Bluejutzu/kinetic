import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Bar, Button, Card, Empty, Loading, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { categoryLabels, difficultyLabels, equipmentLabels, regionName, report, target } from "../../lib/format";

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

    if (exercise === undefined || active === undefined) return <Loading />;
    if (exercise === null) return <Empty title="Not found" note="This exercise isn't in the library anymore." />;

    async function go() {
        setBusy(true);
        try {
            const sessionId = await startWith({ exerciseSlug: slug });
            router.push(`/session/${sessionId}`);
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
                <T tone="ink2">
                    {categoryLabels[exercise.category]} · {difficultyLabels[exercise.difficulty]} ·{" "}
                    {target(exercise.dose, exercise.dose.perSide)}
                </T>
                <T tone="ink3" size="caption">
                    {exercise.equipment.length
                        ? exercise.equipment.map((item) => equipmentLabels[item]).join(", ")
                        : "No equipment"}
                </T>

                <Button
                    label={active ? "Add to current session" : "Start a session with this"}
                    onPress={() => void go()}
                    busy={busy}
                />

                <Card>
                    <T size="title">How to</T>
                    {exercise.instructions.map((step, i) => (
                        <View key={step} style={styles.row}>
                            <T tone="accent" weight="700">
                                {i + 1}
                            </T>
                            <T style={styles.grow}>{step}</T>
                        </View>
                    ))}
                </Card>

                <Card>
                    <T size="title">Cues</T>
                    {exercise.cues.map((cue) => (
                        <T key={cue} tone="ink2">
                            • {cue}
                        </T>
                    ))}
                    <T size="title">Common mistakes</T>
                    {exercise.mistakes.map((mistake) => (
                        <T key={mistake} tone="ink2">
                            • {mistake}
                        </T>
                    ))}
                </Card>

                <Card>
                    <T size="title">Works</T>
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
                    <T size="title">How it may help</T>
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
