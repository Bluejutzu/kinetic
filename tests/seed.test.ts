import { describe, expect, test } from "bun:test";

import { exercises } from "../convex/data/exercises";
import { regions } from "../convex/data/regions";
import { regionSlugs } from "../convex/lib/model";
import { videos } from "../lib/videos";

describe("seed data", () => {
    test("every exercise has a video", () => {
        for (const exercise of exercises) expect(videos[exercise.slug]?.id).toMatch(/^[\w-]{11}$/);
    });

    test("has one region per slug", () => {
        expect(regions.map((r) => r.slug).sort()).toEqual([...regionSlugs].sort());
    });

    test("has about forty exercises with unique slugs", () => {
        expect(exercises.length).toBeGreaterThanOrEqual(38);
        expect(new Set(exercises.map((e) => e.slug)).size).toBe(exercises.length);
    });

    test("loads every region with at least one exercise", () => {
        const covered = new Set(exercises.flatMap((e) => e.targets.map((t) => t.region)));
        for (const slug of regionSlugs) expect(covered.has(slug)).toBe(true);
    });

    test.each(exercises.map((e) => [e.slug, e] as const))("%s is well formed", (_slug, exercise) => {
        expect(exercise.instructions.length).toBeGreaterThan(0);
        expect(exercise.cues.length).toBeGreaterThan(0);
        expect(exercise.mistakes.length).toBeGreaterThan(0);
        expect(exercise.targets.length).toBeGreaterThan(0);
        expect(new Set(exercise.targets.map((t) => t.region)).size).toBe(exercise.targets.length);
        for (const target of exercise.targets) {
            expect(target.loading).toBeGreaterThan(0);
            expect(target.loading).toBeLessThanOrEqual(1);
        }
        const { evidenceNote, ...scores } = exercise.benefit;
        expect(evidenceNote.length).toBeGreaterThan(20);
        expect(Object.keys(scores).length).toBeGreaterThan(0);
        for (const score of Object.values(scores)) {
            expect(Number.isInteger(score)).toBe(true);
            expect(score).toBeGreaterThanOrEqual(1);
            expect(score).toBeLessThanOrEqual(5);
        }
        if (exercise.mode === "reps") expect(exercise.dose.reps).toBeGreaterThan(0);
        else expect(exercise.dose.seconds).toBeGreaterThan(0);
    });
});
