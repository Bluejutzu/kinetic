import { describe, expect, test } from "bun:test";

import { exercises } from "../convex/data/exercises";
import { regions } from "../convex/data/regions";
import { regionSlugs } from "../convex/lib/model";
import { itemSeconds, suggestRules, suggestSession, type SuggestRegion } from "../convex/lib/suggest";

const blank: SuggestRegion[] = regionSlugs.map((slug) => ({ slug, pain: null, tension: null, care: false, load7: 0 }));

function withRegion(list: SuggestRegion[], slug: string, patch: Partial<SuggestRegion>) {
    return list.map((r) => (r.slug === slug ? { ...r, ...patch } : r));
}

const base = {
    regions: blank,
    exercises,
    equipment: ["chair", "step", "mat"] as ("chair" | "step" | "mat")[],
    maxDifficulty: 2 as const,
    minutes: 15,
};

const bySlug = new Map(exercises.map((e) => [e.slug, e]));

describe("suggestSession", () => {
    test("is deterministic", () => {
        expect(suggestSession(base)).toEqual(suggestSession(base));
    });

    test("fills 10 to 20 minutes", () => {
        for (const minutes of [5, 10, 15, 20, 60]) {
            const result = suggestSession({ ...base, minutes });
            const total = result.items.reduce(
                (sum, item) => sum + itemSeconds(item, bySlug.get(item.exerciseSlug)!.dose.perSide),
                0,
            );
            expect(total).toBeLessThanOrEqual(suggestRules.maxMinutes * 60);
            expect(total).toBeGreaterThanOrEqual(suggestRules.minMinutes * 60);
            if (minutes > 10 && minutes < 20) expect(total).toBeGreaterThanOrEqual(minutes * 60);
        }
    });

    test("respects equipment and difficulty", () => {
        const result = suggestSession({ ...base, equipment: ["mat"], maxDifficulty: 1 });
        expect(result.items.length).toBeGreaterThan(0);
        for (const item of result.items) {
            const exercise = bySlug.get(item.exerciseSlug)!;
            expect(exercise.difficulty).toBe(1);
            expect(exercise.equipment.every((e) => e === "mat")).toBe(true);
        }
    });

    test("puts tense or sore regions first, worst first", () => {
        let list = withRegion(blank, "knees", { pain: 3, tension: 4 });
        list = withRegion(list, "neck", { pain: 1, tension: 6 });
        list = withRegion(list, "wrists", { pain: 2, tension: 2 });
        const result = suggestSession({ ...base, regions: list });
        expect(result.items[0]?.region).toBe("neck");
        expect(result.items[0]?.why).toBe("feel");
        expect(result.items[1]?.region).toBe("knees");
        expect(result.items.some((i) => i.region === "wrists" && i.why === "feel")).toBe(false);
    });

    test("prefers mobility and stretch for tense regions", () => {
        const result = suggestSession({ ...base, regions: withRegion(blank, "hips", { tension: 7, pain: 2 }) });
        const first = bySlug.get(result.items[0]!.exerciseSlug)!;
        expect(["mobility", "stretch", "stability"]).toContain(first.category);
    });

    test("never loads a region flagged for a physio check", () => {
        const flagged = withRegion(blank, "knees", { pain: 8, tension: 5, care: true });
        const result = suggestSession({ ...base, regions: flagged });
        expect(result.skipped).toEqual(["knees"]);
        for (const item of result.items) {
            expect(item.region).not.toBe("knees");
            const knees = bySlug.get(item.exerciseSlug)!.targets.find((t) => t.region === "knees");
            expect(knees === undefined || knees.loading < suggestRules.avoidLoading).toBe(true);
        }
    });

    test("trains the least-loaded regions otherwise", () => {
        const loaded = blank.map((r, i) => ({ ...r, load7: i < 3 ? 500 : 0 }));
        const result = suggestSession({ ...base, regions: loaded });
        const firstThree = regions.slice(0, 3).map((r) => r.slug);
        expect(firstThree).not.toContain(result.items[0]!.region);
    });

    test("never repeats an exercise", () => {
        const slugs = suggestSession(base).items.map((i) => i.exerciseSlug);
        expect(new Set(slugs).size).toBe(slugs.length);
    });

    test("empty library gives an empty session", () => {
        expect(suggestSession({ ...base, exercises: [] }).items).toEqual([]);
    });
});
