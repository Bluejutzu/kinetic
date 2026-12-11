import { useRouter } from "expo-router";

import { ExerciseList } from "../../components/exercise-list";
import { Screen, T } from "../../components/ui";

export default function Library() {
    const router = useRouter();
    return (
        <Screen>
            <T size="display">Library</T>
            <ExerciseList onPick={(exercise) => router.push(`/exercise/${exercise.slug}`)} />
        </Screen>
    );
}
