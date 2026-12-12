import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { closeEarlier } from "./checkIns";
import { requireUserId } from "./lib/auth";
import { text } from "./lib/checks";
import { needsCare } from "./lib/insights";
import { limits, vFeelingTag, vRegion } from "./lib/model";
import { ownedSession } from "./lib/owned";

async function checkInsOf(ctx: MutationCtx, sessionId: Id<"sessions">) {
    return await ctx.db
        .query("checkIns")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .collect();
}

function score(value: number, label: string) {
    if (!Number.isInteger(value) || value < 0 || value > 10) {
        throw new ConvexError(`${label} must be a whole number from 0 to 10`);
    }
}

export const log = mutation({
    args: {
        region: vRegion,
        pain: v.number(),
        tension: v.number(),
        strength: v.number(),
        note: v.optional(v.string()),
        tags: v.array(vFeelingTag),
        sessionId: v.optional(v.id("sessions")),
        checkInId: v.optional(v.id("checkIns")),
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        score(args.pain, "Pain");
        score(args.tension, "Tension");
        score(args.strength, "Strength");
        const checkIn = args.checkInId ? await ctx.db.get(args.checkInId) : null;
        if (args.checkInId) {
            if (!checkIn || checkIn.userId !== userId) throw new ConvexError("Check-in not found");
            if (checkIn.status !== "pending") throw new ConvexError("This check-in is already closed");
            if (checkIn.region !== args.region) throw new ConvexError("This check-in is for a different region");
        }
        const sessionId = checkIn?.sessionId ?? args.sessionId;
        if (sessionId) await ownedSession(ctx, sessionId, userId);
        const note = text(args.note, limits.note, "Note");
        const tags = [...new Set(args.tags)];
        const logId = await ctx.db.insert("feelingLogs", {
            userId,
            region: args.region,
            loggedAt: Date.now(),
            pain: args.pain,
            tension: args.tension,
            strength: args.strength,
            tags,
            kind: checkIn ? "follow-up" : sessionId ? "post-session" : "manual",
            ...(note !== undefined && { note }),
            ...(sessionId !== undefined && { sessionId }),
            ...(checkIn && { checkInId: checkIn._id }),
        });
        if (checkIn) {
            await ctx.db.patch(checkIn._id, { status: "done", logId });
            await closeEarlier(ctx, checkIn);
        } else if (sessionId) {
            for (const planned of await checkInsOf(ctx, sessionId)) {
                if (planned.region === args.region && planned.status === "pending") {
                    await ctx.db.patch(planned._id, { baselineLogId: logId });
                }
            }
        }
        return { logId, care: needsCare({ pain: args.pain, tags }) };
    },
});

export const remove = mutation({
    args: { logId: v.id("feelingLogs") },
    handler: async (ctx, { logId }) => {
        const userId = await requireUserId(ctx);
        const log = await ctx.db.get(logId);
        if (!log || log.userId !== userId) throw new ConvexError("Log not found");
        if (log.checkInId) {
            const checkIn = await ctx.db.get(log.checkInId);
            if (checkIn?.logId === logId) await ctx.db.patch(checkIn._id, { status: "pending", logId: undefined });
        }
        if (log.sessionId) {
            for (const planned of await checkInsOf(ctx, log.sessionId)) {
                if (planned.baselineLogId === logId) await ctx.db.patch(planned._id, { baselineLogId: undefined });
            }
        }
        await ctx.db.delete(logId);
    },
});

export const forSession = query({
    args: { sessionId: v.id("sessions") },
    handler: async (ctx, { sessionId }) => {
        const userId = await requireUserId(ctx);
        const logs = await ctx.db
            .query("feelingLogs")
            .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
            .collect();
        return logs.filter((log) => log.userId === userId).map((log) => log.region);
    },
});
