import { describe, expect, test } from "bun:test";

import { needsCare } from "../convex/lib/insights";
import { regionSlugs } from "../convex/lib/model";
import { back, front, height, width } from "../lib/body-shapes";
import { feelColor, loadColor } from "../lib/heat";

describe("body map", () => {
    test("every region can be tapped", () => {
        const drawn = new Set([...front, ...back].flatMap((shape) => (shape.region ? [shape.region] : [])));
        expect([...drawn].sort()).toEqual([...regionSlugs].sort());
    });

    test("shapes stay inside the drawing", () => {
        for (const shape of [...front, ...back]) {
            const numbers = [...shape.d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)];
            for (const [, x, y] of numbers) {
                if (shape.d.includes("a")) continue;
                expect(Number(x)).toBeGreaterThanOrEqual(0);
                expect(Number(x)).toBeLessThanOrEqual(width);
                expect(Number(y)).toBeGreaterThanOrEqual(0);
                expect(Number(y)).toBeLessThanOrEqual(height);
            }
        }
    });
});

describe("colors", () => {
    test("scales give valid hex at the ends and middle", () => {
        for (const t of [-1, 0, 0.5, 1, 2]) {
            expect(loadColor(t)).toMatch(/^#[0-9a-f]{6}$/);
            expect(feelColor(t)).toMatch(/^#[0-9a-f]{6}$/);
        }
    });

    test("feel goes from green to red", () => {
        expect(feelColor(0)).toBe("#58b368");
        expect(feelColor(1)).toBe("#de4b3a");
    });
});

describe("needsCare", () => {
    test("flags pain at the threshold or sharp pain", () => {
        expect(needsCare({ pain: 7, tags: [] })).toBe(true);
        expect(needsCare({ pain: 2, tags: ["sharp"] })).toBe(true);
    });

    test("leaves everything else alone", () => {
        expect(needsCare({ pain: 6, tags: ["dull", "clicking"] })).toBe(false);
        expect(needsCare(null)).toBe(false);
        expect(needsCare(undefined)).toBe(false);
    });
});
