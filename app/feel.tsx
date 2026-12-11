import { useMutation } from "convex/react";
import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, TextInput, View } from "react-native";

import { ScoreRow } from "../components/score-row";
import { Button, Card, Chip, Notice, Screen, T, styles } from "../components/ui";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { needsCare } from "../convex/lib/insights";
import { feelingTags, limits, regionSlugs, type FeelingTag, type RegionSlug } from "../convex/lib/model";
import { careNote, disclaimer, regionName, report, tagLabels } from "../lib/format";
import { leave } from "../lib/nav";
import { radius, space, useColors } from "../lib/theme";

function isRegion(value: string | undefined): value is RegionSlug {
    return regionSlugs.some((slug) => slug === value);
}

export default function Feel() {
    const params = useLocalSearchParams<{ region?: string; sessionId?: Id<"sessions"> }>();
    const colors = useColors();
    const log = useMutation(api.feelings.log);
    const [region, setRegion] = useState<RegionSlug | null>(isRegion(params.region) ? params.region : null);
    const [pain, setPain] = useState(0);
    const [tension, setTension] = useState(0);
    const [strength, setStrength] = useState(5);
    const [tags, setTags] = useState<FeelingTag[]>([]);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const care = needsCare({ pain, tags });

    function toggle(tag: FeelingTag) {
        setTags((all) => (all.includes(tag) ? all.filter((t) => t !== tag) : [...all, tag]));
    }

    async function save() {
        if (!region) return;
        setBusy(true);
        try {
            const result = await log({
                region,
                pain,
                tension,
                strength,
                tags,
                note: note.trim() || undefined,
                sessionId: params.sessionId,
            });
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
            if (result.care) {
                Alert.alert("Consider seeing a physio or doctor", careNote, [{ text: "OK", onPress: leave }]);
            } else {
                leave();
            }
        } catch (error) {
            report(error);
        } finally {
            setBusy(false);
        }
    }

    return (
        <KeyboardAvoidingView behavior="padding" style={[styles.grow, { backgroundColor: colors.bg }]}>
            <Stack.Screen options={{ title: region ? regionName(region) : "How it feels" }} />
            <Screen header>
                <T size="caption" tone="ink3">
                    {disclaimer}
                </T>

                {!isRegion(params.region) ? (
                    <Card>
                        <T size="title">Which region?</T>
                        <View style={styles.wrap}>
                            {regionSlugs.map((slug) => (
                                <Chip
                                    key={slug}
                                    label={regionName(slug)}
                                    on={slug === region}
                                    onPress={() => setRegion(slug)}
                                />
                            ))}
                        </View>
                    </Card>
                ) : null}

                <Card style={{ gap: space.lg }}>
                    <ScoreRow label="Pain" low="None" high="Worst" value={pain} onChange={setPain} />
                    <ScoreRow
                        label="Tension or stiffness"
                        low="Loose"
                        high="Very stiff"
                        value={tension}
                        onChange={setTension}
                    />
                    <ScoreRow
                        label="Strength or stability"
                        low="Weak"
                        high="Strong"
                        value={strength}
                        onChange={setStrength}
                    />
                </Card>

                <Card>
                    <T size="title">Anything else?</T>
                    <View style={styles.wrap}>
                        {feelingTags.map((tag) => (
                            <Chip
                                key={tag}
                                label={tagLabels[tag]}
                                on={tags.includes(tag)}
                                onPress={() => toggle(tag)}
                            />
                        ))}
                    </View>
                    <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder="Note (optional)"
                        placeholderTextColor={colors.ink3}
                        maxLength={limits.note}
                        multiline
                        style={{
                            minHeight: 80,
                            borderRadius: radius.sm,
                            padding: space.md,
                            fontSize: 16,
                            color: colors.ink,
                            backgroundColor: colors.raised,
                            textAlignVertical: "top",
                        }}
                    />
                </Card>

                {care ? (
                    <Notice title="Consider seeing a physio or doctor" tone="danger">
                        {careNote}
                    </Notice>
                ) : null}

                <Button
                    label={region ? "Save" : "Pick a region first"}
                    onPress={() => void save()}
                    disabled={!region}
                    busy={busy}
                />
            </Screen>
        </KeyboardAvoidingView>
    );
}
