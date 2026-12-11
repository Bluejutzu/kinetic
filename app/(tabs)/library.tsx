import { useQuery } from "convex/react";
import { View } from "react-native";

import { Card, Loading, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";

export default function Library() {
    const exercises = useQuery(api.library.exercises);
    if (!exercises) return <Loading />;
    return (
        <Screen>
            <T size="display">Library</T>
            <T tone="ink2">{exercises.length} exercises</T>
            {exercises.map((exercise) => (
                <Card key={exercise._id}>
                    <View style={styles.row}>
                        <T weight="600" style={styles.grow}>
                            {exercise.name}
                        </T>
                        <T size="caption" tone="ink3">
                            {exercise.category}
                        </T>
                    </View>
                    <T size="caption" tone="ink2">
                        {exercise.targets
                            .filter((target) => target.role === "primary")
                            .map((target) => target.region)
                            .join(", ") || exercise.targets[0]?.region}
                    </T>
                </Card>
            ))}
        </Screen>
    );
}
