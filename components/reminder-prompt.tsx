import { useQuery } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "../convex/_generated/api";
import { askForReminders, reminderState, syncReminders, type ReminderState } from "../lib/reminders";
import { Button, Card, T } from "./ui";

export function ReminderPrompt() {
    const list = useQuery(api.checkIns.list);
    const [state, setState] = useState<ReminderState | null>(null);

    useEffect(() => {
        void reminderState().then(setState);
    }, []);

    if (state !== "ask") return null;

    async function turnOn() {
        const next = await askForReminders();
        setState(next);
        if (next === "on" && list) await syncReminders(list.pending);
    }

    return (
        <Card>
            <T size="headline">Want a reminder to check in?</T>
            <T size="subhead" tone="ink2">
                Kinetic can nudge you a day, 3 days and a week from now. It only sends check-in reminders.
            </T>
            <Button label="Turn on reminders" icon="bell" kind="secondary" onPress={() => void turnOn()} />
        </Card>
    );
}
