import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { createCheckIns } from "./checkIns";
import { requireUserId } from "./lib/auth";
import { checkInRegions } from "./lib/followups";
import { checkPlan, checkSet, text } from "./lib/checks";
import { regionLoads } from "./lib/insights";
import { limits, vPlanItem, type Target } from "./lib/model";
import { exerciseBySlug, exerciseMap, ownedSession, ownedTemplate, requireExercises } from "./lib/owned";
import { defaultItem } from "./lib/plan";

async function findActive(ctx: QueryCtx | MutationCtx, userId: string) {
    const recent = await ctx.db
        .query("sessions")
        .withIndex("by_user_time", (q) => q.eq("userId", userId))
        .order("desc")
        .take(10);
    return recent.find((s) => s.endedAt === undefined) ?? null;
}

async function setsOf(ctx: QueryCtx | MutationCtx, sessionId: Id<"sessions">) {
    return await ctx.db
        .query("sets")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .collect();
}

function requireOpen(session: Doc<"sessions">) {
    if (session.endedAt !== undefined) throw new ConvexError("This session is already finished");
}

export const active = query({
    args: {},
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        const session = await findActive(ctx, userId);
        if (!session) return null;
        const sets = await setsOf(ctx, session._id);
        return { _id: session._id, startedAt: session.startedAt, setCount: sets.length, planned: session.plan.length };
    },
});

export const get = query({
    args: { sessionId: v.id("sessions") },
    handler: async (ctx, { sessionId }) => {
        const userId = await requireUserId(ctx);
        const session = await ctx.db.get(sessionId);
        if (!session || session.userId !== userId) return null;
        const sets = await setsOf(ctx, sessionId);
        const slugs = [
            ...new Set([...session.plan.map((item) => item.exerciseSlug), ...sets.map((s) => s.exerciseSlug)]),
        ];
        const exercises: Doc<"exercises">[] = [];
        for (const slug of slugs) {
            const exercise = await exerciseBySlug(ctx, slug);
            if (exercise) exercises.push(exercise);
        }
        const targets = new Map<string, Target[]>(exercises.map((e) => [e.slug, e.targets]));
        const loads = [...regionLoads(sets, targets)]
            .map(([region, load]) => ({ region, load }))
            .sort((a, b) => b.load - a.load);
        return { session, sets, exercises, loads };
    },
});

export const start = mutation({
    args: {
        source: v.union(v.literal("template"), v.literal("custom"), v.literal("suggested")),
        templateId: v.optional(v.id("templates")),
        plan: v.array(vPlanItem),
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        if (await findActive(ctx, userId)) throw new ConvexError("Finish or discard your current session first");
        let plan = args.plan;
        if (args.templateId) plan = (await ownedTemplate(ctx, args.templateId, userId)).items;
        checkPlan(plan);
        await requireExercises(
            ctx,
            plan.map((item) => item.exerciseSlug),
        );
        return await ctx.db.insert("sessions", {
            userId,
            startedAt: Date.now(),
            source: args.source,
            templateId: args.templateId,
            plan,
        });
    },
});

export const startWith = mutation({
    args: { exerciseSlug: v.string() },
    handler: async (ctx, { exerciseSlug }) => {
        const userId = await requireUserId(ctx);
        const exercise = await exerciseBySlug(ctx, exerciseSlug);
        if (!exercise) throw new ConvexError("Unknown exercise");
        const active = await findActive(ctx, userId);
        if (active) {
            if (!active.plan.some((item) => item.exerciseSlug === exerciseSlug)) {
                if (active.plan.length >= limits.planItems) throw new ConvexError("This session is full");
                await ctx.db.patch(active._id, { plan: [...active.plan, defaultItem(exercise)] });
            }
            return active._id;
        }
        return await ctx.db.insert("sessions", {
            userId,
            startedAt: Date.now(),
            source: "custom",
            plan: [defaultItem(exercise)],
        });
    },
});

export const addExercise = mutation({
    args: { sessionId: v.id("sessions"), exerciseSlug: v.string() },
    handler: async (ctx, { sessionId, exerciseSlug }) => {
        const userId = await requireUserId(ctx);
        const session = await ownedSession(ctx, sessionId, userId);
        requireOpen(session);
        if (session.plan.some((item) => item.exerciseSlug === exerciseSlug)) return;
        if (session.plan.length >= limits.planItems) throw new ConvexError("This session is full");
        const exercise = await exerciseBySlug(ctx, exerciseSlug);
        if (!exercise) throw new ConvexError("Unknown exercise");
        await ctx.db.patch(sessionId, { plan: [...session.plan, defaultItem(exercise)] });
    },
});

export const removeExercise = mutation({
    args: { sessionId: v.id("sessions"), exerciseSlug: v.string() },
    handler: async (ctx, { sessionId, exerciseSlug }) => {
        const userId = await requireUserId(ctx);
        const session = await ownedSession(ctx, sessionId, userId);
        requireOpen(session);
        const sets = await setsOf(ctx, sessionId);
        if (sets.some((s) => s.exerciseSlug === exerciseSlug)) {
            throw new ConvexError("Delete its logged sets first");
        }
        await ctx.db.patch(sessionId, { plan: session.plan.filter((item) => item.exerciseSlug !== exerciseSlug) });
    },
});

const setFields = {
    reps: v.optional(v.number()),
    seconds: v.optional(v.number()),
    weightKg: v.optional(v.number()),
    band: v.optional(v.string()),
    rpe: v.number(),
};

export const logSet = mutation({
    args: { sessionId: v.id("sessions"), exerciseSlug: v.string(), ...setFields },
    handler: async (ctx, { sessionId, exerciseSlug, ...set }) => {
        const userId = await requireUserId(ctx);
        const session = await ownedSession(ctx, sessionId, userId);
        requireOpen(session);
        if (!session.plan.some((item) => item.exerciseSlug === exerciseSlug)) {
            throw new ConvexError("Add the exercise to the session first");
        }
        checkSet(set);
        const sets = await setsOf(ctx, sessionId);
        const order = sets.reduce((max, s) => Math.max(max, s.order), 0) + 1;
        return await ctx.db.insert("sets", {
            userId,
            sessionId,
            exerciseSlug,
            order,
            ...set,
            band: text(set.band, limits.band, "Band"),
            completedAt: Date.now(),
        });
    },
});

export const updateSet = mutation({
    args: { setId: v.id("sets"), ...setFields },
    handler: async (ctx, { setId, ...set }) => {
        const userId = await requireUserId(ctx);
        const stored = await ctx.db.get(setId);
        if (!stored || stored.userId !== userId) throw new ConvexError("Set not found");
        checkSet(set);
        await ctx.db.replace(setId, {
            ...stored,
            reps: set.reps,
            seconds: set.seconds,
            weightKg: set.weightKg,
            band: text(set.band, limits.band, "Band"),
            rpe: set.rpe,
        });
    },
});

export const deleteSet = mutation({
    args: { setId: v.id("sets") },
    handler: async (ctx, { setId }) => {
        const userId = await requireUserId(ctx);
        const stored = await ctx.db.get(setId);
        if (!stored || stored.userId !== userId) throw new ConvexError("Set not found");
        await ctx.db.delete(setId);
    },
});

export const finish = mutation({
    args: { sessionId: v.id("sessions"), note: v.optional(v.string()) },
    handler: async (ctx, { sessionId, note }) => {
        const userId = await requireUserId(ctx);
        const session = await ownedSession(ctx, sessionId, userId);
        requireOpen(session);
        const sets = await setsOf(ctx, sessionId);
        if (!sets.length) {
            await ctx.db.delete(sessionId);
            return { kept: false };
        }
        const endedAt = Math.max(...sets.map((s) => s.completedAt), Date.now());
        await ctx.db.patch(sessionId, { endedAt, note: text(note, limits.note, "Note") });
        const exercises = await exerciseMap(
            ctx,
            sets.map((s) => s.exerciseSlug),
        );
        const targets = new Map([...exercises].map(([slug, e]) => [slug, e.targets]));
        await createCheckIns(ctx, userId, sessionId, checkInRegions(regionLoads(sets, targets)), endedAt);
        return { kept: true };
    },
});

export const remove = mutation({
    args: { sessionId: v.id("sessions") },
    handler: async (ctx, { sessionId }) => {
        const userId = await requireUserId(ctx);
        await ownedSession(ctx, sessionId, userId);
        for (const set of await setsOf(ctx, sessionId)) await ctx.db.delete(set._id);
        const checkIns = await ctx.db
            .query("checkIns")
            .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
            .collect();
        for (const checkIn of checkIns) await ctx.db.delete(checkIn._id);
        const logs = await ctx.db
            .query("feelingLogs")
            .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
            .collect();
        for (const log of logs) await ctx.db.patch(log._id, { sessionId: undefined, checkInId: undefined });
        await ctx.db.delete(sessionId);
    },
});

export const history = query({
    args: { paginationOpts: paginationOptsValidator },
    handler: async (ctx, { paginationOpts }) => {
        const userId = await requireUserId(ctx);
        const page = await ctx.db
            .query("sessions")
            .withIndex("by_user_time", (q) => q.eq("userId", userId))
            .order("desc")
            .paginate(paginationOpts);
        const rows = [];
        for (const session of page.page) {
            const sets = await setsOf(ctx, session._id);
            const templateId = session.templateId ? ctx.db.normalizeId("templates", session.templateId) : null;
            const template = templateId ? await ctx.db.get(templateId) : null;
            rows.push({
                _id: session._id,
                name: template?.name ?? (session.source === "suggested" ? "Suggested" : "Your own session"),
                startedAt: session.startedAt,
                endedAt: session.endedAt,
                setCount: sets.length,
                exerciseCount: new Set(sets.map((s) => s.exerciseSlug)).size,
            });
        }
        return { ...page, page: rows };
    },
});
