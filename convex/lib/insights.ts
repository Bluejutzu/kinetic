import type { RegionSlug, Target } from "./model";

export type LoggedSet = {
    exerciseSlug: string;
    reps?: number;
    seconds?: number;
    rpe: number;
};

export function setVolume(set: Pick<LoggedSet, "reps" | "seconds">) {
    return set.reps ?? set.seconds ?? 0;
}

export function setLoad(set: LoggedSet, loading: number) {
    return setVolume(set) * loading * (set.rpe / 10);
}

export function regionLoads(sets: LoggedSet[], targetsBySlug: Map<string, Target[]>) {
    const loads = new Map<RegionSlug, number>();
    for (const set of sets) {
        for (const target of targetsBySlug.get(set.exerciseSlug) ?? []) {
            loads.set(target.region, (loads.get(target.region) ?? 0) + setLoad(set, target.loading));
        }
    }
    return loads;
}
