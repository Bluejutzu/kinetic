import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from "expo-router/ui";
import type { SFSymbol } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { RouteError } from "../../components/route-error";
import { Icon } from "../../components/ui";
import { useColors } from "../../lib/theme";

export { RouteError as ErrorBoundary };

const tabs: {
    name: string;
    href: "/" | "/library" | "/body" | "/progress" | "/settings";
    label: string;
    icon: SFSymbol;
}[] = [
    { name: "index", href: "/", label: "Today", icon: "figure.run" },
    { name: "library", href: "/library", label: "Library", icon: "books.vertical" },
    { name: "body", href: "/body", label: "Body", icon: "figure.stand" },
    { name: "progress", href: "/progress", label: "Progress", icon: "chart.line.uptrend.xyaxis" },
    { name: "settings", href: "/settings", label: "Settings", icon: "gearshape" },
];

function TabButton({ isFocused, label, icon, onPress }: TabTriggerSlotProps & { label: string; icon: SFSymbol }) {
    const colors = useColors();
    const tint = isFocused ? colors.accent : colors.ink2;
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: !!isFocused }}
            style={local.button}
        >
            <Icon name={icon} size={22} color={tint} />
            <Text style={[local.label, { color: tint }]}>{label}</Text>
        </Pressable>
    );
}

export default function TabsLayout() {
    const colors = useColors();
    return (
        <Tabs style={{ flex: 1 }}>
            <TabSlot style={{ flex: 1 }} />
            <View style={[local.bar, { backgroundColor: colors.raised }]}>
                <TabList style={local.list}>
                    {tabs.map((tab) => (
                        <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
                            <TabButton label={tab.label} icon={tab.icon} />
                        </TabTrigger>
                    ))}
                </TabList>
            </View>
        </Tabs>
    );
}

const local = StyleSheet.create({
    bar: { position: "absolute", left: 16, right: 16, bottom: 24, borderRadius: 999, opacity: 0.96 },
    list: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 8 },
    button: { alignItems: "center", gap: 2, minWidth: 56 },
    label: { fontSize: 10, fontWeight: "600" },
});
