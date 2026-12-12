import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Button, Card, Icon, Loading, Screen, T, Title, styles } from "../../components/ui";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { dueNow } from "../../convex/lib/followups";
import { clock, regionName, report, target } from "../../lib/format";
import { categorySymbols, numerals, radius, space, useCategoryColors, useColors } from "../../lib/theme";
import { useHour, useNow } from "../../lib/use-now";
import { endWorkout } from "../../lib/workout-activity";

export default function Today() {
    const router = useRouter();
    const colors = useColors();
    const tints = useCategoryColors();
    const active = useQuery(api.sessions.active);
    const templates = useQuery(api.templates.list);
    const start = useMutation(api.sessions.start);
    const [starting, setStarting] = useState<string | null>(null);
    const now = useNow(1000, Boolean(active));
    const hour = useHour();
    const suggestion = useQuery(api.insights.today, active ? "skip" : { now: hour });
    const checkIns = useQuery(api.checkIns.list);
    const minute = useNow(60_000);
    const due = checkIns ? dueNow(checkIns.pending, minute) : [];

    useEffect(() => {
        if (active === null) endWorkout();
    }, [active]);

    if (active === undefined || templates === undefined) return <Loading />;

    async function begin(key: string, templateId?: Id<"templates">) {
        setStarting(key);
        try {
            const plan =
                key === "suggested" && suggestion
                    ? suggestion.items.map(({ exerciseSlug, sets, reps, seconds, restSeconds }) => ({
                          exerciseSlug,
                          sets,
                          restSeconds,
                          ...(reps !== undefined && { reps }),
                          ...(seconds !== undefined && { seconds }),
                      }))
                    : [];
            const source = templateId ? "template" : key === "suggested" ? "suggested" : "custom";
            const sessionId = await start({ source, templateId, plan });
            router.push(`/session/${sessionId}?fresh=1`);
        } catch (error) {
            report(error);
        } finally {
            setStarting(null);
        }
    }

    const today = new Date(hour - 1).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

    return (
        <Screen>
            <Title note={today}>Today</Title>

            {due.length ? (
                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push("/check-in")}
                    style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                >
                    <Card>
                        <View style={styles.row}>
                            <Icon name="bell.badge.fill" size={22} color={colors.accent} />
                            <View style={styles.grow}>
                                <T size="caption" tone="accent" weight="700">
                                    {due.length === 1 ? "CHECK-IN DUE" : `${due.length} CHECK-INS DUE`}
                                </T>
                                <T size="headline">
                                    How do your {due.map((d) => regionName(d.region).toLowerCase()).join(", ")} feel?
                                </T>
                            </View>
                            <Icon name="chevron.right" size={14} color={colors.ink3} />
                        </View>
                    </Card>
                </Pressable>
            ) : null}

            {active ? (
                <Card style={local.hero}>
                    <T size="caption" tone="accent" weight="700">
                        SESSION IN PROGRESS
                    </T>
                    <T style={[numerals, local.clock, { color: colors.ink }]}>{clock(now - active.startedAt)}</T>
                    <T tone="ink2">
                        {active.setCount} {active.setCount === 1 ? "set" : "sets"} logged
                    </T>
                    <Button label="Resume" icon="play.fill" onPress={() => router.push(`/session/${active._id}`)} />
                </Card>
            ) : (
                <Card style={local.hero}>
                    <View style={styles.row}>
                        <T size="caption" tone="accent" weight="700" style={styles.grow}>
                            SUGGESTED FOR YOU
                        </T>
                        {suggestion?.items.length ? (
                            <T size="caption" tone="ink2" weight="600">
                                About {suggestion.minutes} min
                            </T>
                        ) : null}
                    </View>
                    {suggestion === undefined ? (
                        <T tone="ink3">Working it out…</T>
                    ) : suggestion.items.length === 0 ? (
                        <T tone="ink2">Nothing fits your equipment and difficulty. Widen them in Settings.</T>
                    ) : (
                        suggestion.items.map((item) => {
                            const tint = item.category ? tints[item.category] : colors.accent;
                            return (
                                <Pressable
                                    key={item.exerciseSlug}
                                    accessibilityRole="button"
                                    onPress={() => router.push(`/exercise/${item.exerciseSlug}`)}
                                    style={({ pressed }) => [local.item, { opacity: pressed ? 0.6 : 1 }]}
                                >
                                    <View style={[local.badge, { backgroundColor: colors.raised }]}>
                                        <Icon
                                            name={
                                                item.category ? categorySymbols[item.category] : "figure.mixed.cardio"
                                            }
                                            size={22}
                                            color={tint}
                                        />
                                    </View>
                                    <View style={styles.grow}>
                                        <View style={styles.row}>
                                            <T size="headline" style={styles.grow}>
                                                {item.name}
                                            </T>
                                            <T size="subhead" tone="ink2">
                                                {target(item)}
                                            </T>
                                        </View>
                                        <T size="caption" tone="ink2">
                                            {item.why === "feel"
                                                ? `${regionName(item.region)}: tension ${item.tension ?? 0}, pain ${item.pain ?? 0} last logged`
                                                : `${regionName(item.region)}: ${item.load7 > 0 ? "lightly" : "not"} trained this week`}
                                        </T>
                                    </View>
                                </Pressable>
                            );
                        })
                    )}
                    {suggestion?.skipped.length ? (
                        <T size="caption" tone="danger">
                            Leaving out {suggestion.skipped.map(regionName).join(", ")} until a physio or doctor has had
                            a look, or a later log is lower.
                        </T>
                    ) : null}
                    {suggestion?.items.length ? (
                        <Button
                            label="Start"
                            icon="play.fill"
                            onPress={() => void begin("suggested")}
                            busy={starting === "suggested"}
                        />
                    ) : null}
                    <Button
                        label="Empty session"
                        kind="secondary"
                        onPress={() => void begin("empty")}
                        busy={starting === "empty"}
                    />
                </Card>
            )}

            <View style={[styles.row, { marginTop: space.sm }]}>
                <T size="title" style={styles.grow}>
                    Templates
                </T>
                <Pressable
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="New template"
                    onPress={() => router.push("/template")}
                    style={styles.row}
                >
                    <Icon name="plus" size={16} color={colors.accent} />
                    <T tone="accent" weight="600">
                        New
                    </T>
                </Pressable>
            </View>
            {templates.length === 0 ? (
                <T tone="ink2">Save exercises you repeat, like a knee routine, and start them in one tap.</T>
            ) : (
                <Card style={local.list}>
                    {templates.map((template, index) => (
                        <View
                            key={template._id}
                            style={[
                                local.row,
                                index > 0 && { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
                            ]}
                        >
                            <Pressable
                                accessibilityRole="button"
                                accessibilityHint="Edit this template"
                                style={styles.grow}
                                onPress={() => router.push({ pathname: "/template", params: { id: template._id } })}
                            >
                                <T size="headline">{template.name}</T>
                                <T size="caption" tone="ink2">
                                    {template.items.length} {template.items.length === 1 ? "exercise" : "exercises"}
                                </T>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Start ${template.name}`}
                                disabled={Boolean(active) || starting !== null}
                                onPress={() => void begin(template._id, template._id)}
                                style={({ pressed }) => [
                                    local.play,
                                    { backgroundColor: colors.accent, opacity: active ? 0.4 : pressed ? 0.7 : 1 },
                                ]}
                            >
                                <Icon name="play.fill" size={16} color={colors.onAccent} />
                            </Pressable>
                        </View>
                    ))}
                </Card>
            )}

            <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/history")}
                style={({ pressed }) => [local.link, { backgroundColor: colors.panel, opacity: pressed ? 0.7 : 1 }]}
            >
                <Icon name="clock.arrow.circlepath" size={20} color={colors.ink2} />
                <T size="headline" style={styles.grow}>
                    History
                </T>
                <Icon name="chevron.right" size={14} color={colors.ink3} />
            </Pressable>
        </Screen>
    );
}

const local = StyleSheet.create({
    hero: { gap: space.md, padding: space.xl },
    clock: { fontSize: 64, lineHeight: 70 },
    item: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 52 },
    badge: { width: 44, height: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    list: { paddingVertical: 0, gap: 0 },
    row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 64, paddingVertical: space.sm },
    play: { width: 44, height: 44, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
    link: { flexDirection: "row", alignItems: "center", gap: space.md, borderRadius: radius.md, padding: space.lg },
});
