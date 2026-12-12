import { v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { checkInDelay, checkInRegions } from "./lib/followups";
import { regionLoads } from "./lib/insights";
import { checkInOffsets, type FeelingTag, type RegionSlug } from "./lib/model";
import { exerciseMap } from "./lib/owned";

const day = 86_400_000;

type Item = { slug: string; sets: number; reps?: number; seconds?: number; rest: number };

type Routine = "knees" | "desk" | "back" | "strength";

const routines: Record<Routine, { name: string; items: Item[] }> = {
    knees: {
        name: "Knee care",
        items: [
            { slug: "terminal-knee-extension", sets: 3, reps: 15, rest: 45 },
            { slug: "spanish-squat", sets: 3, seconds: 30, rest: 60 },
            { slug: "step-up", sets: 3, reps: 10, rest: 60 },
            { slug: "wall-sit", sets: 2, seconds: 30, rest: 60 },
            { slug: "calf-raise", sets: 2, reps: 15, rest: 45 },
        ],
    },
    desk: {
        name: "Desk reset",
        items: [
            { slug: "chin-tuck", sets: 2, reps: 10, rest: 30 },
            { slug: "neck-isometrics", sets: 2, seconds: 10, rest: 30 },
            { slug: "band-pull-apart", sets: 3, reps: 15, rest: 45 },
            { slug: "open-book", sets: 2, reps: 8, rest: 30 },
            { slug: "upper-trap-stretch", sets: 2, seconds: 30, rest: 20 },
        ],
    },
    back: {
        name: "Back and hips",
        items: [
            { slug: "cat-cow", sets: 2, reps: 10, rest: 20 },
            { slug: "bird-dog", sets: 3, reps: 8, rest: 45 },
            { slug: "dead-bug", sets: 3, reps: 8, rest: 45 },
            { slug: "glute-bridge", sets: 3, reps: 12, rest: 45 },
            { slug: "half-kneeling-hip-flexor-stretch", sets: 2, seconds: 30, rest: 20 },
        ],
    },
    strength: {
        name: "Full body",
        items: [
            { slug: "goblet-squat", sets: 3, reps: 10, rest: 75 },
            { slug: "romanian-deadlift", sets: 3, reps: 10, rest: 75 },
            { slug: "incline-push-up", sets: 3, reps: 10, rest: 60 },
            { slug: "band-row", sets: 3, reps: 12, rest: 60 },
            { slug: "side-plank", sets: 2, seconds: 20, rest: 45 },
        ],
    },
};

const schedule: [number, Routine][] = [
    [42, "knees"],
    [40, "desk"],
    [38, "back"],
    [36, "knees"],
    [34, "strength"],
    [32, "desk"],
    [29, "back"],
    [27, "knees"],
    [25, "desk"],
    [22, "back"],
    [20, "knees"],
    [18, "strength"],
    [15, "desk"],
    [13, "back"],
    [11, "knees"],
    [8, "strength"],
    [6, "back"],
    [3.7, "desk"],
    [1.1, "knees"],
];

const story: Partial<Record<RegionSlug, { from: [number, number, number]; to: [number, number, number] }>> = {
    knees: { from: [5, 5, 4], to: [2, 3, 7] },
    quads: { from: [3, 5, 4], to: [1, 3, 7] },
    "lower-back": { from: [4, 6, 5], to: [2, 3, 6] },
    glutes: { from: [2, 4, 4], to: [1, 2, 6] },
    abs: { from: [1, 3, 4], to: [0, 2, 6] },
    neck: { from: [3, 6, 5], to: [1, 4, 6] },
    "upper-back": { from: [2, 5, 5], to: [1, 3, 6] },
    shoulders: { from: [3, 5, 5], to: [1, 3, 6] },
};

export const fill = internalMutation({
    args: { userId: v.string() },
    handler: async (ctx, { userId }) => {
        let seed = 42;
        const random = () => {
            seed = (seed + 0x6d2b79f5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
        };
        const jitter = () => Math.round(random() * 2 - 1);
        const clamp = (n: number) => Math.max(0, Math.min(10, Math.round(n)));
        const now = Date.now();
        const span = 42 * day;

        function feel(region: RegionSlug, at: number, shift = 0) {
            const shape = story[region];
            if (!shape) return null;
            const t = Math.min(1, Math.max(0, 1 - (now - at) / span));
            const flare = region === "lower-back" && now - at > 22 * day && now - at < 26 * day ? 2 : 0;
            const blend = (i: 0 | 1 | 2) => shape.from[i] + (shape.to[i] - shape.from[i]) * t;
            const [pain, tension, strength] = [blend(0), blend(1), blend(2)];
            return {
                pain: clamp(pain + flare + shift + jitter()),
                tension: clamp(tension + flare + shift + jitter()),
                strength: clamp(strength - flare + jitter()),
                tags: (flare ? ["dull", "morning-stiffness"] : []) as FeelingTag[],
            };
        }

        const slugs = Object.values(routines).flatMap((r) => r.items.map((i) => i.slug));
        const exercises = await exerciseMap(ctx, slugs);
        const targets = new Map([...exercises].map(([slug, e]) => [slug, e.targets]));

        const templateIds = new Map<string, Id<"templates">>();
        for (const key of ["knees", "desk"] as const) {
            const routine = routines[key];
            const id = await ctx.db.insert("templates", {
                userId,
                name: routine.name,
                items: routine.items.map(({ slug, sets, reps, seconds, rest }) => ({
                    exerciseSlug: slug,
                    sets,
                    restSeconds: rest,
                    ...(reps !== undefined && { reps }),
                    ...(seconds !== undefined && { seconds }),
                })),
                updatedAt: now - 43 * day,
            });
            templateIds.set(key, id);
        }

        const trained: { sessionId: Id<"sessions">; endedAt: number; regions: RegionSlug[] }[] = [];
        const baselines = new Map<string, Id<"feelingLogs">>();
        const notes = new Map([
            [36, "Knees felt better on the stairs today."],
            [22, "Back stiff this morning, went easy."],
            [8, "Felt strong. Added a rep on most things."],
        ]);

        for (const [ago, key] of schedule) {
            const routine = routines[key];
            const startedAt = now - ago * day + Math.round(random() * 3_600_000) - 1_800_000;
            const progress = 1 - ago / 42;
            const templateId = templateIds.get(key);
            const sessionId = await ctx.db.insert("sessions", {
                userId,
                startedAt,
                source: templateId ? "template" : "suggested",
                ...(templateId && { templateId }),
                plan: routine.items.map(({ slug, sets, reps, seconds, rest }) => ({
                    exerciseSlug: slug,
                    sets,
                    restSeconds: rest,
                    ...(reps !== undefined && { reps }),
                    ...(seconds !== undefined && { seconds }),
                })),
            });

            let at = startedAt + 60_000;
            let order = 0;
            const logged = [];
            for (const item of routine.items) {
                for (let s = 0; s < item.sets; s++) {
                    const reps = item.reps && item.reps + Math.round(progress * 3) - (s === item.sets - 1 ? 1 : 0);
                    const seconds = item.seconds && item.seconds + Math.round(progress * 2) * 5;
                    at += (seconds ?? (reps ?? 10) * 3) * 1000 + item.rest * 1000;
                    const set = {
                        userId,
                        sessionId,
                        exerciseSlug: item.slug,
                        order: order++,
                        ...(reps !== undefined && { reps }),
                        ...(seconds !== undefined && { seconds }),
                        rpe: Math.max(4, Math.min(9, Math.round(6 + random() * 2 - progress))),
                        completedAt: at,
                    };
                    await ctx.db.insert("sets", set);
                    logged.push(set);
                }
            }
            const endedAt = at + 30_000;
            const note = notes.get(ago);
            await ctx.db.patch(sessionId, { endedAt, ...(note && { note }) });

            const regions = checkInRegions(regionLoads(logged, targets));
            trained.push({ sessionId, endedAt, regions });
            for (const region of regions) {
                const scores = feel(region, endedAt, -1);
                if (!scores || random() < 0.15) continue;
                const logId = await ctx.db.insert("feelingLogs", {
                    userId,
                    region,
                    loggedAt: endedAt + 120_000,
                    ...scores,
                    kind: "post-session",
                    sessionId,
                });
                baselines.set(`${sessionId}-${region}`, logId);
            }
        }

        for (const [index, session] of trained.entries()) {
            for (const region of session.regions) {
                const next = trained.slice(index + 1).find((later) => later.regions.includes(region));
                for (const offset of checkInOffsets) {
                    const dueAt = session.endedAt + checkInDelay[offset];
                    const baselineLogId = baselines.get(`${session.sessionId}-${region}`);
                    const base = {
                        userId,
                        sessionId: session.sessionId,
                        region,
                        offset,
                        dueAt,
                        ...(baselineLogId && { baselineLogId }),
                    };
                    if (next && next.endedAt < dueAt) {
                        await ctx.db.insert("checkIns", { ...base, status: "skipped" });
                        continue;
                    }
                    const loggedAt = dueAt + Math.round(random() * 5 * 3_600_000);
                    const scores = feel(region, loggedAt);
                    if (loggedAt > now - 6 * 3_600_000 || !scores) {
                        await ctx.db.insert("checkIns", { ...base, status: dueAt > now - day ? "pending" : "skipped" });
                        continue;
                    }
                    if (random() < 0.12) {
                        await ctx.db.insert("checkIns", { ...base, status: "skipped" });
                        continue;
                    }
                    const checkInId = await ctx.db.insert("checkIns", { ...base, status: "pending" });
                    const logId = await ctx.db.insert("feelingLogs", {
                        userId,
                        region,
                        loggedAt,
                        ...scores,
                        kind: "follow-up",
                        sessionId: session.sessionId,
                        checkInId,
                    });
                    await ctx.db.patch(checkInId, { status: "done", logId });
                }
            }
        }

        for (const ago of [39, 31, 24, 23, 17, 9, 2]) {
            const region: RegionSlug =
                ago === 24 || ago === 23 || ago === 9 ? "lower-back" : ago % 2 ? "neck" : "knees";
            const loggedAt = now - ago * day + 8 * 3_600_000;
            const scores = feel(region, loggedAt);
            if (!scores) continue;
            await ctx.db.insert("feelingLogs", {
                userId,
                region,
                loggedAt,
                ...scores,
                ...(ago === 24 && { note: "Woke up stiff, eased off after a walk." }),
                kind: "manual",
            });
        }

        const existing = await ctx.db
            .query("userSettings")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .unique();
        if (!existing) {
            await ctx.db.insert("userSettings", {
                userId,
                equipment: ["band", "dumbbell", "step", "chair", "mat"],
                maxDifficulty: 2,
                sessionMinutes: 15,
                healthEnabled: false,
                updatedAt: now,
            });
        }

        return { sessions: trained.length };
    },
});
