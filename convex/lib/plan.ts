import type { Exercise, PlanItem } from "./model";

export function defaultItem(exercise: Pick<Exercise, "slug" | "dose" | "category">): PlanItem {
    return {
        exerciseSlug: exercise.slug,
        sets: exercise.dose.sets,
        reps: exercise.dose.reps,
        seconds: exercise.dose.seconds,
        restSeconds: exercise.category === "strength" ? 60 : 30,
    };
}
