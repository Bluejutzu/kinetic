import { Platform } from "react-native";

export type ProbeResult =
    | { ok: true; detail: string }
    | { ok: false; stage: "platform" | "load" | "available" | "authorize" | "status"; detail: string };

function message(error: unknown) {
    return error instanceof Error ? error.message : String(error);
}

export async function probeHealthKit(): Promise<ProbeResult> {
    if (Platform.OS !== "ios") return { ok: false, stage: "platform", detail: "Apple Health only exists on iPhone." };

    let kit: typeof import("@kingstinct/react-native-healthkit");
    try {
        kit = await import("@kingstinct/react-native-healthkit");
    } catch (error) {
        return { ok: false, stage: "load", detail: message(error) };
    }

    try {
        if (!kit.isHealthDataAvailable()) {
            return { ok: false, stage: "available", detail: "This device reports that Health data isn't available." };
        }
    } catch (error) {
        return { ok: false, stage: "available", detail: message(error) };
    }

    try {
        await kit.requestAuthorization({
            toShare: [kit.WorkoutTypeIdentifier],
            toRead: ["HKQuantityTypeIdentifierBodyMass"],
        });
    } catch (error) {
        return { ok: false, stage: "authorize", detail: message(error) };
    }

    try {
        const status = kit.authorizationStatusFor(kit.WorkoutTypeIdentifier);
        if (status === 2) return { ok: true, detail: "The entitlement works and Kinetic may save workouts." };
        if (status === 1) {
            return {
                ok: true,
                detail: "The entitlement works. Saving workouts is turned off for Kinetic in the Health app.",
            };
        }
        return { ok: false, stage: "status", detail: "Health didn't record an answer. Try again." };
    } catch (error) {
        return { ok: false, stage: "status", detail: message(error) };
    }
}
