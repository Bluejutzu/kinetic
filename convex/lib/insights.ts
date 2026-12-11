import { painWarningThreshold, type RegionSlug, type Target } from "./model";

export const dayMs = 86_400_000;

export function needsCare(log: { pain: number; tags: readonly string[] } | null | undefined) {
    return !!log && (log.pain >= painWarningThreshold || log.tags.includes("sharp"));
}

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
