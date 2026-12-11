import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { clock } from "../lib/format";
import { space } from "../lib/theme";
import { useNow } from "../lib/use-now";
import { Bar, T, styles } from "./ui";

export function RestTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
    const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
    const [total, setTotal] = useState(seconds);
    const now = useNow(250);
    const left = endsAt - now;
    const done = left <= 0;
    const fired = useRef(false);

    useEffect(() => {
        if (!done || fired.current) return;
        fired.current = true;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        onDone();
    }, [done, onDone]);

    const action = (label: string, run: () => void) => (
        <Pressable accessibilityRole="button" onPress={run} hitSlop={12} style={{ paddingHorizontal: space.sm }}>
            <T tone="accent" weight="600">
                {label}
            </T>
        </Pressable>
    );

    return (
        <View style={styles.row}>
            <T weight="600" style={{ width: 92 }}>
                Rest {clock(left)}
            </T>
            <Bar value={left / (total * 1000)} />
            {action("+15", () => {
                setEndsAt(endsAt + 15000);
                setTotal(total + 15);
            })}
            {action("Skip", onDone)}
        </View>
    );
}
