import { useRouter } from "expo-router";

import { ExerciseList } from "../../components/exercise-list";
import { Screen, Title } from "../../components/ui";

export default function Library() {
    const router = useRouter();
    return (
        <Screen>
            <Title>Library</Title>
            <ExerciseList onPick={(exercise) => router.push(`/exercise/${exercise.slug}`)} />
        </Screen>
    );
}
