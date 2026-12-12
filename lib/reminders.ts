import { useQuery } from "convex/react";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import { api } from "../convex/_generated/api";
import { checkInLabels, reminderGroups } from "../convex/lib/followups";
import type { CheckInOffset, RegionSlug } from "../convex/lib/model";
import { regionName } from "./format";
import { safely } from "./safely";
import { stamp } from "./use-now";

export type ReminderState = "on" | "ask" | "off";

type Reminder = { sessionId: string; offset: CheckInOffset; region: RegionSlug; dueAt: number };

const prefix = "check-in-";

export function setUpReminders() {
    safely(() =>
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: false,
                shouldSetBadge: false,
            }),
        }),
    );
}

export async function reminderState(): Promise<ReminderState> {
    try {
        const permission = await Notifications.getPermissionsAsync();
        if (permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
            return "on";
        }
        return permission.canAskAgain ? "ask" : "off";
    } catch {
        return "off";
    }
}

export async function askForReminders(): Promise<ReminderState> {
    try {
        const permission = await Notifications.requestPermissionsAsync();
        return permission.granted ? "on" : "off";
    } catch {
        return "off";
    }
}

function names(regions: RegionSlug[]) {
    const all = regions.map((region) => regionName(region).toLowerCase());
    return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : (all[0] ?? "");
}

export function reminderText(offset: CheckInOffset, regions: RegionSlug[]) {
    return {
        title: `How do your ${names(regions)} feel?`,
        body: `It's been ${checkInLabels[offset]} since you trained. A quick log shows whether it's helping.`,
    };
}

export async function syncReminders(items: Reminder[]) {
    try {
        if ((await reminderState()) !== "on") return;
        const scheduled = (await Notifications.getAllScheduledNotificationsAsync()).filter((n) =>
            n.identifier.startsWith(prefix),
        );
        const existing = new Map(scheduled.map((n) => [n.identifier, n.content.body]));
        const keep = new Set<string>();
        for (const group of reminderGroups(items, stamp() + 60_000)) {
            keep.add(group.id);
            const text = reminderText(group.offset, group.regions);
            if (existing.get(group.id) === text.body) continue;
            await Notifications.scheduleNotificationAsync({
                identifier: group.id,
                content: { ...text, data: { url: "/check-in" } },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(group.dueAt) },
            });
        }
        for (const n of scheduled) {
            if (!keep.has(n.identifier)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
        }
    } catch {
        return;
    }
}

export async function clearReminders() {
    try {
        for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
            if (n.identifier.startsWith(prefix)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
        }
    } catch {
        return;
    }
}

export function useReminders() {
    const router = useRouter();
    const list = useQuery(api.checkIns.list);
    const response = Notifications.useLastNotificationResponse();

    useEffect(() => {
        if (list) void syncReminders(list.pending);
    }, [list]);

    useEffect(() => {
        if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
        if (response.notification.request.content.data?.url !== "/check-in") return;
        void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
        router.push("/check-in");
    }, [response, router]);
}
