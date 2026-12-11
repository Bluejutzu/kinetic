import { v, type Infer } from "convex/values";

export const regionSlugs = [
    "neck",
    "shoulders",
    "chest",
    "upper-back",
    "lower-back",
    "biceps",
    "triceps",
    "forearms",
    "wrists",
    "abs",
    "glutes",
    "hips",
    "quads",
    "hamstrings",
    "adductors",
    "knees",
    "calves",
    "shins",
    "ankles",
    "feet",
] as const;

export const categories = ["strength", "mobility", "stretch", "stability"] as const;
export const equipmentKinds = ["band", "dumbbell", "kettlebell", "step", "chair", "mat"] as const;
export const roles = ["primary", "secondary", "stabilizer", "mobilized"] as const;
export const feelingTags = ["sharp", "dull", "clicking", "swelling", "morning-stiffness"] as const;
export const checkInOffsets = ["24h", "3d", "7d"] as const;

export type RegionSlug = (typeof regionSlugs)[number];
export type Category = (typeof categories)[number];
export type Equipment = (typeof equipmentKinds)[number];
export type Role = (typeof roles)[number];
export type FeelingTag = (typeof feelingTags)[number];
export type CheckInOffset = (typeof checkInOffsets)[number];

export const vRegion = v.union(...regionSlugs.map((slug) => v.literal(slug)));
export const vCategory = v.union(...categories.map((c) => v.literal(c)));
export const vEquipment = v.union(...equipmentKinds.map((e) => v.literal(e)));
export const vRole = v.union(...roles.map((r) => v.literal(r)));
export const vFeelingTag = v.union(...feelingTags.map((t) => v.literal(t)));
export const vCheckInOffset = v.union(...checkInOffsets.map((o) => v.literal(o)));
export const vDifficulty = v.union(v.literal(1), v.literal(2), v.literal(3));
export const vMode = v.union(v.literal("reps"), v.literal("seconds"));

export const vTarget = v.object({
    region: vRegion,
    loading: v.number(),
    role: vRole,
});

export const vBenefit = v.object({
    strength: v.optional(v.number()),
    rangeOfMotion: v.optional(v.number()),
    tensionRelief: v.optional(v.number()),
    jointStability: v.optional(v.number()),
    evidenceNote: v.string(),
});

export const vDose = v.object({
    sets: v.number(),
    reps: v.optional(v.number()),
    seconds: v.optional(v.number()),
    perSide: v.boolean(),
});

export const vPlanItem = v.object({
    exerciseSlug: v.string(),
    sets: v.number(),
    reps: v.optional(v.number()),
    seconds: v.optional(v.number()),
    restSeconds: v.number(),
});

export const exerciseFields = {
    slug: v.string(),
    name: v.string(),
    category: vCategory,
    equipment: v.array(vEquipment),
    difficulty: vDifficulty,
    mode: vMode,
    dose: vDose,
    instructions: v.array(v.string()),
    cues: v.array(v.string()),
    mistakes: v.array(v.string()),
    targets: v.array(vTarget),
    benefit: vBenefit,
};

export const regionFields = {
    slug: vRegion,
    name: v.string(),
    kind: v.union(v.literal("joint"), v.literal("muscle")),
    order: v.number(),
};

export const vExercise = v.object(exerciseFields);
export const vRegionSeed = v.object(regionFields);

export type Exercise = Infer<typeof vExercise>;
export type RegionSeed = Infer<typeof vRegionSeed>;
export type Target = Infer<typeof vTarget>;
export type Difficulty = Infer<typeof vDifficulty>;
export type PlanItem = Infer<typeof vPlanItem>;

export const limits = {
    reps: 500,
    seconds: 3600,
    weightKg: 500,
    planItems: 30,
    name: 60,
    note: 500,
    band: 30,
};

export const painWarningThreshold = 7;
