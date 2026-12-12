import { useAuth } from "@clerk/expo";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Alert, View } from "react-native";

import { UpdateCard } from "../../components/update-card";
import { Button, Card, Chip, Loading, Screen, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { equipmentKinds, type Equipment } from "../../convex/lib/model";
import { equipmentLabels, report } from "../../lib/format";
import { probeHealthKit, type ProbeResult } from "../../lib/health/probe";
import { clearReminders } from "../../lib/reminders";

function healthMessage(probe: ProbeResult) {
    if (probe.ok) return probe.detail;
    if (probe.detail.includes("entitlement")) {
        return "This install wasn't given permission to use Apple Health, so iOS blocked it. Everything else works without it.";
    }
    return `Apple Health didn't respond (${probe.stage}). Everything else works without it.`;
}

export default function Settings() {
    const { signOut } = useAuth();
    const settings = useQuery(api.settings.get);
    const update = useMutation(api.settings.update);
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

            <UpdateCard />

            <Card>
                <T size="headline">Your data</T>
                <T size="subhead" tone="ink2">
                    Everything you log is stored in your own account. You can wipe it all and start over.
                </T>
                <Button label="Delete all my data" kind="danger" busy={deleting} onPress={confirmWipe} />
            </Card>

            <Button
                label="Sign out"
                kind="danger"
                onPress={() =>
                    void clearReminders()
                        .then(() => signOut())
                        .catch(report)
                }
            />

            <T size="caption" tone="ink3" style={{ textAlign: "center", paddingHorizontal: 8 }}>
                Kinetic is a personal training log, not a medical device, and can't diagnose anything. If something
                hurts sharply, keeps getting worse, or you're unsure, see a physio or doctor.
            </T>
        </Screen>
    );
}
