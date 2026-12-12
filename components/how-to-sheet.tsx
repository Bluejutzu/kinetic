import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import type { Doc } from "../convex/_generated/dataModel";
import { space, useColors } from "../lib/theme";
import { Demo } from "./demo";
import { T, styles } from "./ui";

export function HowToSheet({ exercise, onClose }: { exercise: Doc<"exercises"> | null; onClose: () => void }) {
    const colors = useColors();
    return (
        <Modal visible={exercise !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            {exercise ? (
                <View style={[styles.grow, { backgroundColor: colors.bg }]}>
                    <View style={local.bar}>
                        <T size="headline" style={styles.grow}>
                            {exercise.name}
                        </T>
                        <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
                            <T size="headline" tone="accent">
                                Done
                            </T>
                        </Pressable>
                    </View>
                    <ScrollView contentContainerStyle={local.body}>
                        <Demo slug={exercise.slug} name={exercise.name} />
                        {exercise.instructions.map((step, i) => (
                            <View key={step} style={[styles.row, { alignItems: "flex-start" }]}>
                                <T weight="700" tone="accent" style={{ width: 20 }}>
                                    {i + 1}
                                </T>
                                <T style={styles.grow}>{step}</T>
                            </View>
                        ))}
                        {exercise.cues.length ? (
                            <View style={{ gap: space.xs }}>
                                <T size="headline">Keep in mind</T>
                                {exercise.cues.map((cue) => (
                                    <T key={cue} tone="ink2">
                                        • {cue}
                                    </T>
                                ))}
                            </View>
                        ) : null}
                    </ScrollView>
                </View>
            ) : null}
        </Modal>
    );
}

const local = StyleSheet.create({
    bar: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg },
    body: { paddingHorizontal: space.lg, paddingBottom: space.xxl, gap: space.lg },
});
