import type { RegionSlug } from "../convex/lib/model";

type Point = [number, number];
export type Shape = { region: RegionSlug | null; d: string };

export const width = 200;
export const height = 404;

function poly(points: Point[]) {
    return `M${points.map(([x, y]) => `${x},${y}`).join(" L")} Z`;
}

function ellipse(cx: number, cy: number, rx: number, ry: number) {
    return `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0 Z`;
}

function flip(points: Point[]): Point[] {
    return points.map(([x, y]) => [width - x, y]);
}

function pair(region: RegionSlug | null, points: Point[]): Shape[] {
    return [
        { region, d: poly(points) },
        { region, d: poly(flip(points)) },
    ];
}

function pairEllipse(region: RegionSlug | null, cx: number, cy: number, rx: number, ry: number): Shape[] {
    return [
        { region, d: ellipse(cx, cy, rx, ry) },
        { region, d: ellipse(width - cx, cy, rx, ry) },
    ];
}

const arm = {
    upper: [
        [56, 82],
        [69, 86],
        [64, 140],
        [51, 136],
    ] as Point[],
    fore: [
        [51, 142],
        [64, 146],
        [58, 198],
        [46, 196],
    ] as Point[],
    wrist: [
        [46, 200],
        [58, 202],
        [57, 212],
        [45, 210],
    ] as Point[],
    hand: [
        [45, 214],
        [57, 216],
        [55, 238],
        [43, 234],
    ] as Point[],
};

const shared: Shape[] = [
    { region: null, d: ellipse(100, 26, 17, 21) },
    {
        region: "neck",
        d: poly([
            [91, 44],
            [109, 44],
            [111, 60],
            [89, 60],
        ]),
    },
];

export const front: Shape[] = [
    ...shared,
    ...pair("chest", [
        [74, 64],
        [99, 64],
        [99, 104],
        [78, 104],
        [72, 88],
    ]),
    ...pairEllipse("shoulders", 70, 72, 15, 11),
    {
        region: "abs",
        d: poly([
            [80, 106],
            [120, 106],
            [118, 160],
            [82, 160],
        ]),
    },
    {
        region: null,
        d: poly([
            [82, 160],
            [118, 160],
            [116, 194],
            [100, 200],
            [84, 194],
        ]),
    },
    ...pair("hips", [
        [72, 150],
        [81, 160],
        [84, 192],
        [74, 190],
        [70, 170],
    ]),
    ...pair("biceps", arm.upper),
    ...pair("forearms", arm.fore),
    ...pair("wrists", arm.wrist),
    ...pair(null, arm.hand),
    ...pair("quads", [
        [74, 194],
        [90, 196],
        [92, 262],
        [90, 274],
        [80, 274],
        [74, 234],
    ]),
    ...pair("adductors", [
        [90, 196],
        [99, 200],
        [98, 232],
        [92, 262],
    ]),
    ...pairEllipse("knees", 85, 284, 9, 9),
    ...pair("shins", [
        [78, 296],
        [92, 296],
        [90, 368],
        [81, 368],
    ]),
    ...pairEllipse("ankles", 85.5, 376, 6, 6),
    ...pair("feet", [
        [78, 384],
        [93, 384],
        [95, 400],
        [74, 400],
    ]),
];

export const back: Shape[] = [
    ...shared,
    {
        region: "upper-back",
        d: poly([
            [72, 62],
            [128, 62],
            [124, 122],
            [76, 122],
        ]),
    },
    ...pairEllipse("shoulders", 70, 72, 15, 11),
    {
        region: "lower-back",
        d: poly([
            [77, 124],
            [123, 124],
            [120, 160],
            [80, 160],
        ]),
    },
    ...pairEllipse("hips", 73, 174, 6, 14),
    ...pair("glutes", [
        [80, 162],
        [100, 162],
        [100, 198],
        [84, 198],
        [78, 184],
    ]),
    ...pair("triceps", arm.upper),
    ...pair("forearms", arm.fore),
    ...pair("wrists", arm.wrist),
    ...pair(null, arm.hand),
    ...pair("hamstrings", [
        [75, 200],
        [99, 202],
        [96, 272],
        [80, 272],
        [74, 236],
    ]),
    ...pairEllipse("knees", 86, 284, 9, 9),
    ...pair("calves", [
        [78, 296],
        [93, 296],
        [94, 320],
        [90, 356],
        [82, 356],
        [77, 320],
    ]),
    ...pairEllipse("ankles", 85.5, 376, 6, 6),
    ...pair("feet", [
        [79, 384],
        [93, 384],
        [93, 396],
        [79, 396],
    ]),
];

export const mappedRegions = new Set([...front, ...back].flatMap((shape) => (shape.region ? [shape.region] : [])));
