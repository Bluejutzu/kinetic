import * as Updates from "expo-updates";

export function updatesEnabled() {
    return !__DEV__ && Updates.isEnabled;
}

export function restartApp() {
    if (!updatesEnabled()) return;
    void Updates.reloadAsync().catch(() => undefined);
}

export async function fetchUpdate(): Promise<"new" | "none" | "failed" | "off"> {
    if (!updatesEnabled()) return "off";
    try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return "none";
        const fetched = await Updates.fetchUpdateAsync();
        return fetched.isNew ? "new" : "none";
    } catch {
        return "failed";
    }
}
