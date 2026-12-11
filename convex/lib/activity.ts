import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { consistency, dayMs, feelingTrend, improvementSignal, regionLoads, type FeelingPoint } from "./insights";
import type { RegionSlug } from "./model";
import { exerciseMap } from "./owned";

export async function trainingSince(ctx: QueryCtx, userId: string, since: number) {
    const sets = await ctx.db
        .query("sets")
        .withIndex("by_user_time", (q) => q.eq("userId", userId).gte("completedAt", since))
        .collect();
    const exercises = await exerciseMap(
        ctx,
        sets.map((s) => s.exerciseSlug),
    );
    return { sets, exercises };
}

export async function latestLog(ctx: QueryCtx, userId: string, region: RegionSlug) {
    return await ctx.db
        .query("feelingLogs")
        .withIndex("by_user_region_time", (q) => q.eq("userId", userId).eq("region", region))
        .order("desc")
        .first();
}

export function regionTraining(
    training: { sets: Doc<"sets">[]; exercises: Map<string, Doc<"exercises">> },
    region: RegionSlug,
    now: number,
) {
    const touching = training.sets.filter((s) =>
        training.exercises.get(s.exerciseSlug)?.targets.some((t) => t.region === region),
    );
    const targets = new Map([...training.exercises].map(([slug, e]) => [slug, e.targets]));
    const loadSince = (days: number) =>
        regionLoads(
            touching.filter((s) => s.completedAt >= now - days * dayMs),
            targets,
        ).get(region) ?? 0;
    const starts = new Map<string, number>();
    for (const set of touching) {
        starts.set(set.sessionId, Math.min(starts.get(set.sessionId) ?? Infinity, set.completedAt));
    }
    return { touching, load7: loadSince(7), load28: loadSince(28), sessionTimes: [...starts.values()] };
}

export function regionInsight(training: ReturnType<typeof regionTraining>, logs: FeelingPoint[], now: number) {
    const trend = feelingTrend(logs, now);
    const weekly = consistency(training.sessionTimes, now);
    const result = improvementSignal({
        trend,
        load7: training.load7,
        load28: training.load28,
        perWeek: weekly.perWeek,
    });
    return { ...result, trend, weekly, load7: training.load7, load28: training.load28 };
}
