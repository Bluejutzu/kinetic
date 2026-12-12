export type ReminderState = "on" | "ask" | "off";

export function setUpReminders() {}

export async function reminderState(): Promise<ReminderState> {
    return "on";
}

export async function askForReminders(): Promise<ReminderState> {
    return "on";
}

export async function syncReminders() {}

export async function clearReminders() {}

export function useReminders() {}
