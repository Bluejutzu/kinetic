import { v } from "convex/values";

import { query } from "./_generated/server";
import { latestLog, regionInsight, regionTraining, trainingSince } from "./lib/activity";
import { requireUserId } from "./lib/auth";
import { dayMs, needsCare, regionLoads } from "./lib/insights";
import { regionSlugs, vRegion } from "./lib/model";
import { settingsFor } from "./settings";

const chartDays = 60;

export const overview = query({
    args: { now: v.number() },
    handler: async (ctx, { now }) => {
        const userId = await requireUserId(ctx);
        const { sets, exercises } = await trainingSince(ctx, userId, now - 7 * dayMs);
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

        const training = await trainingSince(ctx, userId, now - chartDays * dayMs);
        const used = training.exercises;
        const regionWork = regionTraining(training, region, now);
        const { touching } = regionWork;
        const points = await ctx.db
            .query("feelingLogs")
            .withIndex("by_user_region_time", (q) =>
                q
                    .eq("userId", userId)
                    .eq("region", region)
                    .gt("loggedAt", now - chartDays * dayMs),
            )
            .collect();
        const insight = regionInsight(regionWork, points, now);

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
            insight,
            chart: {
                from: now - chartDays * dayMs,
                points: points.map(({ loggedAt, pain, tension, strength }) => ({ loggedAt, pain, tension, strength })),
                sessions: regionWork.sessionTimes,
            },
            usedExercises,
            suggestions,
        };
    },
});
