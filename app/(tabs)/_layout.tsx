import { useQuery } from "convex/react";
import { NativeTabs } from "expo-router/native-tabs";

import { RouteError } from "../../components/route-error";
import { SessionAccessory } from "../../components/session-accessory";
import { api } from "../../convex/_generated/api";
import { useReminders } from "../../lib/reminders";
import { useColors } from "../../lib/theme";

export { RouteError as ErrorBoundary };

export default function TabsLayout() {
    const colors = useColors();
    const active = useQuery(api.sessions.active);
    useReminders();
    return (
        <NativeTabs tintColor={colors.accent} minimizeBehavior="onScrollDown">
            <NativeTabs.Trigger name="index">
                <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon sf={{ default: "figure.run", selected: "figure.run" }} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="library">
                <NativeTabs.Trigger.Label>Library</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon sf={{ default: "books.vertical", selected: "books.vertical.fill" }} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="body">
                <NativeTabs.Trigger.Label>Body</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon sf={{ default: "figure.stand", selected: "figure.stand" }} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="progress">
                <NativeTabs.Trigger.Label>Progress</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    sf={{ default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }}
                />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="settings">
                <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} />
            </NativeTabs.Trigger>
            {active ? (
                <NativeTabs.BottomAccessory>
                    <SessionAccessory id={active._id} startedAt={active.startedAt} sets={active.setCount} />
                </NativeTabs.BottomAccessory>
            ) : null}
        </NativeTabs>
    );
}
