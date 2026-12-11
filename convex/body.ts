import { v } from "convex/values";

import type { QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { dayMs, needsCare, regionLoads } from "./lib/insights";
import { regionSlugs, vRegion, type RegionSlug } from "./lib/model";
import { exerciseMap } from "./lib/owned";
import { settingsFor } from "./settings";

async function setsSince(ctx: QueryCtx, userId: string, since: number) {
    return await ctx.db
        .query("sets")
        .withIndex("by_user_time", (q) => q.eq("userId", userId).gte("completedAt", since))
        .collect();
}

async function latestLog(ctx: QueryCtx, userId: string, region: RegionSlug) {
    return await ctx.db
        .query("feelingLogs")
        .withIndex("by_user_region_time", (q) => q.eq("userId", userId).eq("region", region))
        .order("desc")
        .first();
}

export const overview = query({
    args: { now: v.number() },
    handler: async (ctx, { now }) => {
        const userId = await requireUserId(ctx);
        const sets = await setsSince(ctx, userId, now - 7 * dayMs);
        const exercises = await exerciseMap(
            ctx,
            sets.map((s) => s.exerciseSlug),
        );
        const loads = regionLoads(sets, new Map([...exercises].map(([slug, e]) => [slug, e.targets])));
        const regions = [];
        for (const slug of regionSlugs) {
            const log = await latestLog(ctx, userId, slug);
            regions.push({
                slug,
                load: loads.get(slug) ?? 0,
                feeling: log
                    ? {
                          pain: log.pain,
                          tension: log.tension,
                          strength: log.strength,
                          loggedAt: log.loggedAt,
                          care: needsCare(log),
                      }
                    : null,
            });
        }
        return regions;
    },
});

export const region = query({
    args: { region: vRegion, now: v.number() },
    handler: async (ctx, { region, now }) => {
        const userId = await requireUserId(ctx);
        const logs = await ctx.db
            .query("feelingLogs")
            .withIndex("by_user_region_time", (q) => q.eq("userId", userId).eq("region", region))
            .order("desc")
            .take(30);
        const care = needsCare(logs[0]);

        const sets = await setsSince(ctx, userId, now - 90 * dayMs);
        const used = await exerciseMap(
            ctx,
            sets.map((s) => s.exerciseSlug),
        );
        const touching = sets.filter((s) => used.get(s.exerciseSlug)?.targets.some((t) => t.region === region));
        const loadSince = (days: number) => {
            const recent = touching.filter((s) => s.completedAt >= now - days * dayMs);
            const targets = new Map([...used].map(([slug, e]) => [slug, e.targets]));
            return regionLoads(recent, targets).get(region) ?? 0;
        };
        const sessions28 = new Set(touching.filter((s) => s.completedAt >= now - 28 * dayMs).map((s) => s.sessionId))
            .size;

        const counts = new Map<string, number>();
        for (const set of touching) counts.set(set.exerciseSlug, (counts.get(set.exerciseSlug) ?? 0) + 1);
        const usedExercises = [...counts]
            .sort((a, b) => b[1] - a[1])
            .map(([slug, count]) => ({ slug, name: used.get(slug)?.name ?? slug, sets: count }));

        let suggestions: { slug: string; name: string; loading: number }[] = [];
        if (!care) {
            const settings = await settingsFor(ctx, userId);
            const library = await ctx.db.query("exercises").collect();
            suggestions = library
                .filter((e) => e.difficulty <= settings.maxDifficulty)
                .filter((e) => e.equipment.every((item) => settings.equipment.includes(item)))
                .map((e) => ({
                    slug: e.slug,
                    name: e.name,
                    loading: e.targets.find((t) => t.region === region)?.loading ?? 0,
                }))
                .filter((e) => e.loading > 0)
                .sort((a, b) => b.loading - a.loading || a.name.localeCompare(b.name))
                .slice(0, 5);
        }

        return {
            logs,
            care,
            load7: loadSince(7),
            load28: loadSince(28),
            sessions28,
            usedExercises,
            suggestions,
        };
    },
});
