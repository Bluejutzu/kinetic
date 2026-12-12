import { v } from "convex/values";

import { query } from "./_generated/server";
import { latestLog, regionInsight, regionTraining, trainingSince } from "./lib/activity";
import { requireUserId } from "./lib/auth";
import { dayMs, needsCare, trendRules } from "./lib/insights";
import { regionSlugs, type RegionSlug } from "./lib/model";
import { suggestSession } from "./lib/suggest";
import { settingsFor } from "./settings";

export const overview = query({
    args: { now: v.number() },
    handler: async (ctx, { now }) => {
        const userId = await requireUserId(ctx);
        const training = await trainingSince(ctx, userId, now - 28 * dayMs);
        const logs = await ctx.db
            .query("feelingLogs")
            .withIndex("by_user_time", (q) =>
                q.eq("userId", userId).gt("loggedAt", now - (trendRules.recentDays + trendRules.baselineDays) * dayMs),
            )
            .collect();
        const results = [];
        for (const slug of regionSlugs) {
            const insight = regionInsight(
                regionTraining(training, slug, now),
                logs.filter((log) => log.region === slug),
                now,
            );
            const latest = await latestLog(ctx, userId, slug);
            results.push({
                slug,
                signal: insight.signal,
                because: insight.because,
                perWeek: insight.weekly.perWeek,
                load7: insight.load7,
                logs: insight.trend.recentCount + insight.trend.baselineCount,
                recent: insight.trend.recent,
                baseline: insight.trend.baseline,
                care: needsCare(latest),
            });
        }
        return results;
    },
});

export const today = query({
    args: { now: v.number() },
    handler: async (ctx, { now }) => {
        const userId = await requireUserId(ctx);
        const settings = await settingsFor(ctx, userId);
        const training = await trainingSince(ctx, userId, now - 7 * dayMs);
        const regions = [];
        for (const slug of regionSlugs) {
            const latest = await latestLog(ctx, userId, slug);
            const fresh = latest && latest.loggedAt >= now - 14 * dayMs ? latest : null;
            regions.push({
                slug: slug as RegionSlug,
                pain: fresh?.pain ?? null,
                tension: fresh?.tension ?? null,
                care: needsCare(latest),
                load7: regionTraining(training, slug, now).load7,
            });
        }
        const exercises = await ctx.db.query("exercises").collect();
        const bySlug = new Map(exercises.map((e) => [e.slug, e]));
        const plan = suggestSession({
            regions,
            exercises,
            equipment: settings.equipment,
            maxDifficulty: settings.maxDifficulty,
            minutes: settings.sessionMinutes,
        });
        return {
            ...plan,
            trainedAt: [...new Set(training.sets.map((set) => set.completedAt))],
            items: plan.items.map((item) => ({
                ...item,
                name: bySlug.get(item.exerciseSlug)?.name ?? item.exerciseSlug,
                category: bySlug.get(item.exerciseSlug)?.category,
            })),
        };
    },
});
