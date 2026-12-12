import { v } from "convex/values";

import { internal } from "./_generated/api";
import { internalMutation, mutation, type MutationCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";

const batch = 500;

async function purge(ctx: MutationCtx, userId: string) {
    const groups = [
        () =>
            ctx.db
                .query("checkIns")
                .withIndex("by_user_status_due", (q) => q.eq("userId", userId))
                .take(batch),
        () =>
            ctx.db
                .query("feelingLogs")
                .withIndex("by_user_time", (q) => q.eq("userId", userId))
                .take(batch),
        () =>
            ctx.db
                .query("sets")
                .withIndex("by_user_time", (q) => q.eq("userId", userId))
                .take(batch),
        () =>
            ctx.db
                .query("sessions")
                .withIndex("by_user_time", (q) => q.eq("userId", userId))
                .take(batch),
        () =>
            ctx.db
                .query("templates")
                .withIndex("by_user", (q) => q.eq("userId", userId))
                .take(batch),
        () =>
            ctx.db
                .query("userSettings")
                .withIndex("by_user", (q) => q.eq("userId", userId))
                .take(batch),
    ];
    for (const next of groups) {
        const docs = await next();
        if (!docs.length) continue;
        for (const doc of docs) await ctx.db.delete(doc._id);
        await ctx.scheduler.runAfter(0, internal.account.keepDeleting, { userId });
        return { done: false };
    }
    return { done: true };
}

export const deleteEverything = mutation({
    args: {},
    handler: async (ctx) => purge(ctx, await requireUserId(ctx)),
});

export const keepDeleting = internalMutation({
    args: { userId: v.string() },
    handler: async (ctx, { userId }) => {
        await purge(ctx, userId);
    },
});
