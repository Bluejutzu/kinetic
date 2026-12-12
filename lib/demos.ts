import type { ImageSourcePropType } from "react-native";

export const demos: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {
    "ankle-circles": [require("../assets/demos/ankle-circles/0.jpg"), require("../assets/demos/ankle-circles/1.jpg")],
    "band-external-rotation": [
        require("../assets/demos/band-external-rotation/0.jpg"),
        require("../assets/demos/band-external-rotation/1.jpg"),
    ],
    "band-pull-apart": [
        require("../assets/demos/band-pull-apart/0.jpg"),
        require("../assets/demos/band-pull-apart/1.jpg"),
    ],
    "calf-raise": [require("../assets/demos/calf-raise/0.jpg"), require("../assets/demos/calf-raise/1.jpg")],
    "cat-cow": [require("../assets/demos/cat-cow/0.jpg"), require("../assets/demos/cat-cow/1.jpg")],
    "childs-pose": [require("../assets/demos/childs-pose/0.jpg"), require("../assets/demos/childs-pose/1.jpg")],
    "dead-bug": [require("../assets/demos/dead-bug/0.jpg"), require("../assets/demos/dead-bug/1.jpg")],
    "dumbbell-curl": [require("../assets/demos/dumbbell-curl/0.jpg"), require("../assets/demos/dumbbell-curl/1.jpg")],
    "farmer-carry": [require("../assets/demos/farmer-carry/0.jpg"), require("../assets/demos/farmer-carry/1.jpg")],
    "front-plank": [require("../assets/demos/front-plank/0.jpg"), require("../assets/demos/front-plank/1.jpg")],
    "glute-bridge": [require("../assets/demos/glute-bridge/0.jpg"), require("../assets/demos/glute-bridge/1.jpg")],
    "goblet-squat": [require("../assets/demos/goblet-squat/0.jpg"), require("../assets/demos/goblet-squat/1.jpg")],
    "half-kneeling-hip-flexor-stretch": [
        require("../assets/demos/half-kneeling-hip-flexor-stretch/0.jpg"),
        require("../assets/demos/half-kneeling-hip-flexor-stretch/1.jpg"),
    ],
    "incline-push-up": [
        require("../assets/demos/incline-push-up/0.jpg"),
        require("../assets/demos/incline-push-up/1.jpg"),
    ],
    "neck-isometrics": [
        require("../assets/demos/neck-isometrics/0.jpg"),
        require("../assets/demos/neck-isometrics/1.jpg"),
    ],
    "overhead-triceps-extension": [
        require("../assets/demos/overhead-triceps-extension/0.jpg"),
        require("../assets/demos/overhead-triceps-extension/1.jpg"),
    ],
    "reverse-lunge": [require("../assets/demos/reverse-lunge/0.jpg"), require("../assets/demos/reverse-lunge/1.jpg")],
    "side-lying-hip-abduction": [
        require("../assets/demos/side-lying-hip-abduction/0.jpg"),
        require("../assets/demos/side-lying-hip-abduction/1.jpg"),
    ],
    "side-plank": [require("../assets/demos/side-plank/0.jpg"), require("../assets/demos/side-plank/1.jpg")],
    "single-leg-glute-bridge": [
        require("../assets/demos/single-leg-glute-bridge/0.jpg"),
        require("../assets/demos/single-leg-glute-bridge/1.jpg"),
    ],
    "split-squat": [require("../assets/demos/split-squat/0.jpg"), require("../assets/demos/split-squat/1.jpg")],
    "step-up": [require("../assets/demos/step-up/0.jpg"), require("../assets/demos/step-up/1.jpg")],
    "upper-trap-stretch": [
        require("../assets/demos/upper-trap-stretch/0.jpg"),
        require("../assets/demos/upper-trap-stretch/1.jpg"),
    ],
    "wall-calf-stretch": [
        require("../assets/demos/wall-calf-stretch/0.jpg"),
        require("../assets/demos/wall-calf-stretch/1.jpg"),
    ],
};

export function videoSearch(name: string) {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(`How to do ${name} exercise`)}`;
}
