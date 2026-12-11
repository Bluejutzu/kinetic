import type { RegionSeed } from "../lib/model";

export const regions: RegionSeed[] = [
    { slug: "neck", name: "Neck", kind: "joint", order: 1 },
    { slug: "shoulders", name: "Shoulders", kind: "joint", order: 2 },
    { slug: "chest", name: "Chest", kind: "muscle", order: 3 },
    { slug: "upper-back", name: "Upper back", kind: "muscle", order: 4 },
    { slug: "lower-back", name: "Lower back", kind: "joint", order: 5 },
    { slug: "biceps", name: "Biceps", kind: "muscle", order: 6 },
    { slug: "triceps", name: "Triceps", kind: "muscle", order: 7 },
    { slug: "forearms", name: "Forearms", kind: "muscle", order: 8 },
    { slug: "wrists", name: "Wrists", kind: "joint", order: 9 },
    { slug: "abs", name: "Abs", kind: "muscle", order: 10 },
    { slug: "glutes", name: "Glutes", kind: "muscle", order: 11 },
    { slug: "hips", name: "Hips", kind: "joint", order: 12 },
    { slug: "quads", name: "Quads", kind: "muscle", order: 13 },
    { slug: "hamstrings", name: "Hamstrings", kind: "muscle", order: 14 },
    { slug: "adductors", name: "Adductors", kind: "muscle", order: 15 },
    { slug: "knees", name: "Knees", kind: "joint", order: 16 },
    { slug: "calves", name: "Calves", kind: "muscle", order: 17 },
    { slug: "shins", name: "Shins", kind: "muscle", order: 18 },
    { slug: "ankles", name: "Ankles", kind: "joint", order: 19 },
    { slug: "feet", name: "Feet", kind: "joint", order: 20 },
];
