import { useAuth } from "@clerk/expo";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { View } from "react-native";

import { Button, Card, Chip, Loading, Notice, Screen, T, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import { equipmentKinds, type Equipment } from "../../convex/lib/model";
import { equipmentLabels, report } from "../../lib/format";
import { probeHealthKit, type ProbeResult } from "../../lib/health/probe";

export default function Settings() {
    const { signOut } = useAuth();
    const settings = useQuery(api.settings.get);
    const update = useMutation(api.settings.update);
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

    return (
        <Screen>
            <T size="display">Settings</T>

            <Notice title="Not medical advice">
                Kinetic is a personal training log, not a medical device. It can't diagnose anything. If something hurts
                sharply, keeps getting worse, or you're unsure, see a physio or doctor.
            </Notice>

            <Card>
                <T size="title">Equipment</T>
                <T size="caption" tone="ink2">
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
                <T size="title">Apple Health</T>
                <T size="caption" tone="ink2">
                    Optional. This checks whether Health works in a sideloaded build. Kinetic works fully without it.
                </T>
                {probe ? (
                    <T tone={probe.ok ? "accent" : "danger"}>
                        {probe.ok ? probe.detail : `Failed at ${probe.stage}: ${probe.detail}`}
                    </T>
                ) : null}
                <Button label="Test Apple Health" kind="secondary" onPress={() => void runProbe()} busy={probing} />
            </Card>

            <Button label="Sign out" kind="danger" onPress={() => void signOut().catch(report)} />
        </Screen>
    );
}
