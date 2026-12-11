import * as Updates from "expo-updates";

export function updatesEnabled() {
    return !__DEV__ && Updates.isEnabled;
}

export function restartApp() {
    if (!updatesEnabled()) return;
    void Updates.reloadAsync().catch(() => undefined);
}

export async function fetchUpdate() {
    if (!updatesEnabled()) return false;
    try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return false;
        const fetched = await Updates.fetchUpdateAsync();
        return fetched.isNew;
    } catch {
        return false;
    }
}
