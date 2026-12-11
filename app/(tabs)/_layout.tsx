import { Tabs } from "expo-router";
import { Dumbbell, PersonStanding, Settings, Sun, TrendingUp, type LucideIcon } from "lucide-react-native";
import type { ColorValue } from "react-native";

import { RouteError } from "../../components/route-error";
import { useColors } from "../../lib/theme";

export { RouteError as ErrorBoundary };

function icon(Icon: LucideIcon) {
    return ({ color, size }: { color: ColorValue; size: number }) => <Icon color={String(color)} size={size} />;
}

export default function TabsLayout() {
    const colors = useColors();
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.accent,
                tabBarInactiveTintColor: colors.ink3,
                tabBarStyle: { backgroundColor: colors.panel, borderTopColor: colors.line },
            }}
        >
            <Tabs.Screen name="index" options={{ title: "Today", tabBarIcon: icon(Sun) }} />
            <Tabs.Screen name="library" options={{ title: "Library", tabBarIcon: icon(Dumbbell) }} />
            <Tabs.Screen name="body" options={{ title: "Body", tabBarIcon: icon(PersonStanding) }} />
            <Tabs.Screen name="progress" options={{ title: "Progress", tabBarIcon: icon(TrendingUp) }} />
            <Tabs.Screen name="settings" options={{ title: "Settings", tabBarIcon: icon(Settings) }} />
        </Tabs>
    );
}
