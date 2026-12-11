import { internalMutation } from "./_generated/server";
import { exercises } from "./data/exercises";
import { regions } from "./data/regions";

function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value)
                .filter(([, v]) => v !== undefined)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([k, v]) => [k, canonical(v)]),
        );
    }
    return value;
}

function same(a: unknown, b: unknown) {
    return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

export const run = internalMutation({
    args: {},
    handler: async (ctx) => {
        const counts = { inserted: 0, updated: 0, removed: 0, unchanged: 0 };

        const regionSlugs = new Set(regions.map((r) => r.slug));
        for (const region of regions) {
            const existing = await ctx.db
                .query("regions")
                .withIndex("by_slug", (q) => q.eq("slug", region.slug))
                .unique();
            if (!existing) {
                await ctx.db.insert("regions", region);
                counts.inserted++;
                continue;
            }
            const { _id, _creationTime, ...stored } = existing;
            if (same(stored, region)) counts.unchanged++;
            else {
                await ctx.db.replace(_id, region);
                counts.updated++;
            }
        }
        for (const stale of await ctx.db.query("regions").collect()) {
            if (regionSlugs.has(stale.slug)) continue;
            await ctx.db.delete(stale._id);
            counts.removed++;
        }

        const exerciseSlugs = new Set(exercises.map((e) => e.slug));
        if (exerciseSlugs.size !== exercises.length) throw new Error("Duplicate exercise slug in seed data");
        for (const exercise of exercises) {
            const existing = await ctx.db
                .query("exercises")
                .withIndex("by_slug", (q) => q.eq("slug", exercise.slug))
                .unique();
            if (!existing) {
                await ctx.db.insert("exercises", exercise);
                counts.inserted++;
                continue;
            }
            const { _id, _creationTime, ...stored } = existing;
            if (same(stored, exercise)) counts.unchanged++;
            else {
                await ctx.db.replace(_id, exercise);
                counts.updated++;
            }
        }
        for (const stale of await ctx.db.query("exercises").collect()) {
            if (exerciseSlugs.has(stale.slug)) continue;
            await ctx.db.delete(stale._id);
            counts.removed++;
        }

        return counts;
    },
});
