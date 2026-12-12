import { useAuth } from "@clerk/expo";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { Alert, Linking, View } from "react-native";

import { UpdateCard } from "../../components/update-card";
import { Button, Card, Chip, Icon, Loading, Screen, Segmented, Stepper, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { equipmentKinds, type Difficulty, type Equipment } from "../../convex/lib/model";
import { difficultyLabels, equipmentLabels, report } from "../../lib/format";
import { probeHealthKit, type ProbeResult } from "../../lib/health/probe";
import { askForReminders, clearReminders, reminderState, syncReminders, type ReminderState } from "../../lib/reminders";
import { useColors } from "../../lib/theme";

const difficultyNotes: Record<Difficulty, string> = {
    1: "Only gentle exercises.",
    2: "Gentle and moderate exercises.",
    3: "Everything, including the hardest exercises.",
};

function healthMessage(probe: ProbeResult) {
    if (probe.ok) return probe.detail;
    if (probe.detail.includes("entitlement")) {
        return "This install wasn't given permission to use Apple Health, so iOS blocked it. Everything else works without it.";
    }
    return `Apple Health didn't respond (${probe.stage}). Everything else works without it.`;
}

function Reminders() {
    const colors = useColors();
    const list = useQuery(api.checkIns.list);
    const [state, setState] = useState<ReminderState | null>(null);

    useEffect(() => {
        void reminderState()
            .then(setState)
            .catch(() => setState("off"));
    }, []);

    async function turnOn() {
        try {
            const next = await askForReminders();
            setState(next);
            if (next === "on" && list) await syncReminders(list.pending);
        } catch (error) {
            report(error);
        }
    }

    if (!state) return null;
    return (
        <Card>
            <View style={styles.row}>
                <Icon
                    name={state === "on" ? "bell.fill" : "bell.slash"}
                    size={20}
                    color={state === "on" ? colors.accent : colors.ink3}
                />
                <T size="headline" style={styles.grow}>
                    Check-in reminders
                </T>
                <T size="subhead" tone={state === "on" ? "good" : "ink3"} weight="600">
                    {state === "on" ? "On" : "Off"}
                </T>
            </View>
            <T size="subhead" tone="ink2">
                {state === "on"
                    ? "Kinetic nudges you a day, 3 days and a week after training to log how it feels."
                    : state === "ask"
                      ? "Get a nudge a day, 3 days and a week after training to log how it feels."
                      : "Notifications are off for Kinetic. Turn them on in iOS Settings to get check-in nudges."}
            </T>
            {state === "ask" ? (
                <Button label="Turn on reminders" icon="bell" kind="secondary" onPress={() => void turnOn()} />
            ) : state === "off" ? (
                <Button
                    label="Open iOS Settings"
                    kind="secondary"
                    onPress={() => void Linking.openSettings().catch(report)}
                />
            ) : null}
        </Card>
    );
}

export default function Settings() {
    const { signOut } = useAuth();
    const settings = useQuery(api.settings.get);
    const update = useMutation(api.settings.update).withOptimisticUpdate((store, changes) => {
        const current = store.getQuery(api.settings.get, {});
        if (current) store.setQuery(api.settings.get, {}, { ...current, ...changes });
    });
    const deleteEverything = useMutation(api.account.deleteEverything);
    const [deleting, setDeleting] = useState(false);
    const [probe, setProbe] = useState<ProbeResult | null>(null);
    const [probing, setProbing] = useState(false);

    if (!settings) return <Loading />;

    function toggle(item: Equipment) {
        if (!settings) return;
        const equipment = settings.equipment.includes(item)
            ? settings.equipment.filter((e) => e !== item)
            : [...settings.equipment, item];
        void update({ equipment }).catch(report);
    }

    async function runProbe() {
        setProbing(true);
        try {
            setProbe(await probeHealthKit());
        } catch (error) {
            setProbe({ ok: false, stage: "load", detail: error instanceof Error ? error.message : String(error) });
        } finally {
            setProbing(false);
        }
    }

    async function wipe() {
        setDeleting(true);
        try {
            await clearReminders();
            await deleteEverything();
            Alert.alert("Your data is deleted", "Sessions, logs, check-ins, templates and settings are gone.");
        } catch (error) {
            report(error);
        } finally {
            setDeleting(false);
        }
    }

    function confirmWipe() {
        Alert.alert(
            "Delete all your data?",
            "This removes every session, feeling log, check-in, template and setting. It can't be undone. Your sign-in stays, so you can start fresh.",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete everything", style: "destructive", onPress: () => void wipe() },
            ],
        );
    }

    return (
        <Screen>
            <Title>Settings</Title>

            <Card>
                <T size="headline">Suggested sessions</T>
                <T size="subhead" tone="ink2">
                    How long Today's suggestion should take.
                </T>
                <Stepper
                    value={settings.sessionMinutes}
                    onChange={(sessionMinutes) => void update({ sessionMinutes }).catch(report)}
                    step={5}
                    min={5}
                    max={60}
                    unit="minutes"
                />
                <T size="subhead" tone="ink2" style={{ marginTop: 8 }}>
                    Hardest exercises to suggest
                </T>
                <Segmented
                    options={([1, 2, 3] as const).map((level) => ({
                        key: String(level) as "1" | "2" | "3",
                        label: difficultyLabels[level],
                    }))}
                    value={String(settings.maxDifficulty) as "1" | "2" | "3"}
                    onChange={(key) => void update({ maxDifficulty: Number(key) as Difficulty }).catch(report)}
                />
                <T size="caption" tone="ink3">
                    {difficultyNotes[settings.maxDifficulty]}
                </T>
            </Card>

            <Card>
                <T size="headline">Equipment</T>
                <T size="subhead" tone="ink2">
                    Suggestions only use what you have. Bodyweight and a wall are always assumed.
                </T>
                <View style={styles.wrap}>
                    {equipmentKinds.map((item) => (
                        <Chip
                            key={item}
                            label={equipmentLabels[item]}
                            on={settings.equipment.includes(item)}
                            onPress={() => toggle(item)}
                        />
                    ))}
                </View>
            </Card>

            <Reminders />

            <UpdateCard />

            <Card>
                <T size="headline">Apple Health</T>
                <T size="subhead" tone="ink2">
                    Optional. Checks whether this install can save workouts to Health.
                </T>
                {probe ? (
                    <View style={{ gap: 2 }}>
                        <T size="subhead" tone={probe.ok ? "ink" : "danger"}>
                            {healthMessage(probe)}
                        </T>
                        {probe.ok ? null : (
                            <T size="caption" tone="ink3">
                                {probe.detail}
                            </T>
                        )}
                    </View>
                ) : null}
                <Button label="Test Apple Health" kind="secondary" onPress={() => void runProbe()} busy={probing} />
            </Card>

            <Card>
                <T size="headline">Account</T>
                <T size="subhead" tone="ink2">
                    Everything you log is stored in your own account. Signing out keeps it; deleting wipes it and lets
                    you start over.
                </T>
                <Button
                    label="Sign out"
                    kind="secondary"
                    onPress={() =>
                        void clearReminders()
                            .then(() => signOut())
                            .catch(report)
                    }
                />
                <Button label="Delete all my data" kind="danger" busy={deleting} onPress={confirmWipe} />
            </Card>

            <T size="caption" tone="ink3" style={{ textAlign: "center", paddingHorizontal: 8 }}>
                Kinetic is a personal training log, not a medical device, and can't diagnose anything. If something
                hurts sharply, keeps getting worse, or you're unsure, see a physio or doctor.
            </T>
        </Screen>
    );
}
