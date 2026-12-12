import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { plannedCheckIns } from "./lib/followups";
import type { RegionSlug } from "./lib/model";

async function pendingFor(ctx: QueryCtx | MutationCtx, userId: string) {
    return await ctx.db
        .query("checkIns")
        .withIndex("by_user_status_due", (q) => q.eq("userId", userId).eq("status", "pending"))
        .take(200);
}

export async function createCheckIns(
    ctx: MutationCtx,
    userId: string,
    sessionId: Id<"sessions">,
    regions: RegionSlug[],
    endedAt: number,
) {
    if (!regions.length) return;
    for (const old of await pendingFor(ctx, userId)) {
        if (regions.includes(old.region)) await ctx.db.patch(old._id, { status: "skipped" });
    }
    for (const planned of plannedCheckIns(regions, endedAt)) {
        await ctx.db.insert("checkIns", { userId, sessionId, status: "pending", ...planned });
    }
}

export async function closeEarlier(ctx: MutationCtx, checkIn: Doc<"checkIns">) {
    for (const other of await pendingFor(ctx, checkIn.userId)) {
        if (other.region === checkIn.region && other.dueAt <= checkIn.dueAt && other._id !== checkIn._id) {
            await ctx.db.patch(other._id, { status: "skipped" });
        }
    }
}

async function scores(ctx: QueryCtx, logId: Id<"feelingLogs"> | undefined) {
    if (!logId) return null;
    const log = await ctx.db.get(logId);
    return log ? { pain: log.pain, tension: log.tension, strength: log.strength } : null;
}

async function describe(ctx: QueryCtx, checkIn: Doc<"checkIns">, sessions: Map<string, number | null>) {
    if (!sessions.has(checkIn.sessionId)) {
        const session = await ctx.db.get(checkIn.sessionId);
        sessions.set(checkIn.sessionId, session ? (session.endedAt ?? session.startedAt) : null);
    }
    return {
        _id: checkIn._id,
        sessionId: checkIn.sessionId,
        region: checkIn.region,
        offset: checkIn.offset,
        dueAt: checkIn.dueAt,
        trainedAt: sessions.get(checkIn.sessionId) ?? null,
        baseline: await scores(ctx, checkIn.baselineLogId),
        result: await scores(ctx, checkIn.logId),
    };
}

export const list = query({
    args: {},
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        const sessions = new Map<string, number | null>();
        const done = await ctx.db
            .query("checkIns")
            .withIndex("by_user_status_due", (q) => q.eq("userId", userId).eq("status", "done"))
            .order("desc")
            .take(10);
        return {
            pending: await Promise.all((await pendingFor(ctx, userId)).map((c) => describe(ctx, c, sessions))),
            done: await Promise.all(done.map((c) => describe(ctx, c, sessions))),
        };
    },
});

export const one = query({
    args: { checkInId: v.id("checkIns") },
    handler: async (ctx, { checkInId }) => {
        const userId = await requireUserId(ctx);
        const checkIn = await ctx.db.get(checkInId);
        if (!checkIn || checkIn.userId !== userId) return null;
        return { ...(await describe(ctx, checkIn, new Map())), status: checkIn.status };
    },
});

export const skip = mutation({
    args: { checkInId: v.id("checkIns") },
    handler: async (ctx, { checkInId }) => {
        const userId = await requireUserId(ctx);
        const checkIn = await ctx.db.get(checkInId);
        if (!checkIn || checkIn.userId !== userId) throw new ConvexError("Check-in not found");
        if (checkIn.status !== "pending") return;
        await ctx.db.patch(checkInId, { status: "skipped" });
        await closeEarlier(ctx, checkIn);
    },
});
