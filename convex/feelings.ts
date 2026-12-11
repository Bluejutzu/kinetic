import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { text } from "./lib/checks";
import { needsCare } from "./lib/insights";
import { limits, vFeelingTag, vRegion } from "./lib/model";
import { ownedSession } from "./lib/owned";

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
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        score(args.pain, "Pain");
        score(args.tension, "Tension");
        score(args.strength, "Strength");
        if (args.sessionId) await ownedSession(ctx, args.sessionId, userId);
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
            kind: args.sessionId ? "post-session" : "manual",
            ...(note !== undefined && { note }),
            ...(args.sessionId !== undefined && { sessionId: args.sessionId }),
        });
        return { logId, care: needsCare({ pain: args.pain, tags }) };
    },
});

export const remove = mutation({
    args: { logId: v.id("feelingLogs") },
    handler: async (ctx, { logId }) => {
        const userId = await requireUserId(ctx);
        const log = await ctx.db.get(logId);
        if (!log || log.userId !== userId) throw new ConvexError("Log not found");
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
