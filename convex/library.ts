import { v } from "convex/values";

import { query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { exerciseBySlug } from "./lib/owned";

export const exercises = query({
    args: {},
    handler: async (ctx) => {
        await requireUserId(ctx);
        const all = await ctx.db.query("exercises").collect();
        return all.sort((a, b) => a.name.localeCompare(b.name));
    },
});

export const exercise = query({
    args: { slug: v.string() },
    handler: async (ctx, { slug }) => {
        await requireUserId(ctx);
        return await exerciseBySlug(ctx, slug);
    },
});

export const regions = query({
    args: {},
    handler: async (ctx) => {
        await requireUserId(ctx);
        const all = await ctx.db.query("regions").collect();
        return all.sort((a, b) => a.order - b.order);
    },
});
