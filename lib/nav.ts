import { router } from "expo-router";

export function leave() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
}
