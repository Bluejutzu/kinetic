import { ConvexError, v } from "convex/values";

import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { vDifficulty, vEquipment, type Difficulty, type Equipment } from "./lib/model";

export const defaults = {
    equipment: ["chair", "step", "mat"] as Equipment[],
    maxDifficulty: 2 as Difficulty,
    sessionMinutes: 15,
    healthEnabled: false,
};

export async function settingsFor(ctx: QueryCtx, userId: string) {
    const stored = await ctx.db
        .query("userSettings")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
    if (!stored) return { ...defaults, saved: false };
    const { equipment, maxDifficulty, sessionMinutes, healthEnabled } = stored;
    return { equipment, maxDifficulty, sessionMinutes, healthEnabled, saved: true };
}

export const get = query({
    args: {},
    handler: async (ctx) => settingsFor(ctx, await requireUserId(ctx)),
});

export const update = mutation({
    args: {
        equipment: v.optional(v.array(vEquipment)),
        maxDifficulty: v.optional(vDifficulty),
        sessionMinutes: v.optional(v.number()),
        healthEnabled: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        if (args.sessionMinutes !== undefined && (args.sessionMinutes < 5 || args.sessionMinutes > 60)) {
            throw new ConvexError("Session length must be between 5 and 60 minutes");
        }
        const changes = {
            ...(args.equipment !== undefined && { equipment: args.equipment }),
            ...(args.maxDifficulty !== undefined && { maxDifficulty: args.maxDifficulty }),
            ...(args.sessionMinutes !== undefined && { sessionMinutes: args.sessionMinutes }),
            ...(args.healthEnabled !== undefined && { healthEnabled: args.healthEnabled }),
        };
        const stored = await ctx.db
            .query("userSettings")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .unique();
        if (stored) await ctx.db.patch(stored._id, { ...changes, updatedAt: Date.now() });
        else await ctx.db.insert("userSettings", { ...defaults, ...changes, userId, updatedAt: Date.now() });
    },
});
