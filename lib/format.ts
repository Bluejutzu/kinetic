import { ConvexError } from "convex/values";
import { Alert } from "react-native";

import { regions } from "../convex/data/regions";
import type { Category, Equipment, FeelingTag, RegionSlug } from "../convex/lib/model";

const regionNameMap = new Map(regions.map((r) => [r.slug, r.name]));

export function regionName(slug: RegionSlug) {
    return regionNameMap.get(slug) ?? slug;
}

export const equipmentLabels: Record<Equipment, string> = {
    band: "Resistance band",
    dumbbell: "Dumbbells",
    kettlebell: "Kettlebell",
    step: "Step or box",
    chair: "Sturdy chair",
    mat: "Mat",
};

export const categoryLabels: Record<Category, string> = {
    strength: "Strength",
    mobility: "Mobility",
    stretch: "Stretch",
    stability: "Stability",
};

export const difficultyLabels = { 1: "Easy", 2: "Medium", 3: "Hard" } as const;

export const tagLabels: Record<FeelingTag, string> = {
    sharp: "Sharp",
    dull: "Dull",
    clicking: "Clicking",
    swelling: "Swelling",
    "morning-stiffness": "Morning stiffness",
};

export const careNote =
    "Pain this strong, or sharp pain, is worth getting checked by a physio or doctor. Kinetic won't suggest more exercises for this region until a later log is lower.";

export const disclaimer = "Kinetic isn't medical advice. It only tracks what you log and can't diagnose anything.";

export function target(item: { sets: number; reps?: number; seconds?: number }, perSide?: boolean) {
    const each = item.reps !== undefined ? `${item.reps}` : `${item.seconds ?? 0}s`;
    return `${item.sets} × ${each}${perSide ? " each side" : ""}`;
}

export function clock(ms: number) {
    const total = Math.max(0, Math.round(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function minutes(ms: number) {
    const value = Math.max(1, Math.round(ms / 60000));
    return `${value} min`;
}

export function day(timestamp: number) {
    return new Date(timestamp).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function when(timestamp: number) {
    const time = new Date(timestamp).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    return `${day(timestamp)}, ${time}`;
}

export function report(error: unknown) {
    const message = error instanceof ConvexError ? String(error.data) : "Something went wrong. Try again.";
    Alert.alert("Couldn't do that", message);
}
