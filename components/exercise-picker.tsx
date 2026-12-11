import { Modal, ScrollView, View } from "react-native";

import type { Doc } from "../convex/_generated/dataModel";
import { space, useColors } from "../lib/theme";
import { ExerciseList } from "./exercise-list";
import { Button, T, styles } from "./ui";

export function ExercisePicker({
    open,
    onClose,
    onPick,
    hide,
}: {
    open: boolean;
    onClose: () => void;
    onPick: (exercise: Doc<"exercises">) => void;
    hide?: string[];
}) {
    const colors = useColors();
    return (
        <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
            <View style={[styles.grow, { backgroundColor: colors.bg }]}>
                <View style={[styles.row, { padding: space.lg }]}>
                    <T size="title" style={styles.grow}>
                        Add an exercise
                    </T>
                    <Button label="Done" kind="secondary" onPress={onClose} />
                </View>
                <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: 0, paddingBottom: space.xxl }}>
                    <ExerciseList onPick={onPick} hide={hide} />
                </ScrollView>
            </View>
        </Modal>
    );
}
