import { ConvexError } from "convex/values";

import { limits, type PlanItem } from "./model";

export function wholeNumber(value: number, max: number, label: string) {
    if (!Number.isInteger(value) || value < 1 || value > max) {
        throw new ConvexError(`${label} must be a whole number from 1 to ${max}`);
    }
}

export function text(value: string | undefined, max: number, label: string) {
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    if (trimmed.length > max) throw new ConvexError(`${label} is too long`);
    return trimmed.length ? trimmed : undefined;
}

export function checkPlan(items: PlanItem[]) {
    if (items.length > limits.planItems) throw new ConvexError(`At most ${limits.planItems} exercises`);
    for (const item of items) {
        wholeNumber(item.sets, 20, "Sets");
        if (item.reps !== undefined) wholeNumber(item.reps, limits.reps, "Reps");
        if (item.seconds !== undefined) wholeNumber(item.seconds, limits.seconds, "Seconds");
        if (item.restSeconds < 0 || item.restSeconds > 600) throw new ConvexError("Rest must be 0 to 600 seconds");
    }
}

export function checkSet(set: { reps?: number; seconds?: number; weightKg?: number; rpe: number }) {
    if ((set.reps === undefined) === (set.seconds === undefined)) {
        throw new ConvexError("Log either reps or seconds");
    }
    if (set.reps !== undefined) wholeNumber(set.reps, limits.reps, "Reps");
    if (set.seconds !== undefined) wholeNumber(set.seconds, limits.seconds, "Seconds");
    if (set.weightKg !== undefined && (set.weightKg < 0 || set.weightKg > limits.weightKg)) {
        throw new ConvexError("Weight is out of range");
    }
    wholeNumber(set.rpe, 10, "Effort");
}
