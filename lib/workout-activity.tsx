import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { font, foregroundStyle, monospacedDigit, padding } from "@expo/ui/swift-ui/modifiers";
import type { SFSymbol } from "expo-symbols";
import {
    createLiveActivity,
    type LiveActivity,
    type LiveActivityEnvironment,
    type LiveActivityFactory,
} from "expo-widgets";

export type WorkoutProps = {
    sessionId: string;
    exercise: string;
    detail: string;
    color: string;
    symbol: SFSymbol;
    startedAt: number;
    restEndsAt: number;
};

function Workout(props: WorkoutProps, environment: LiveActivityEnvironment) {
    "widget";
    const resting = props.restEndsAt > Date.now();
    const clock = resting
        ? { lower: new Date(), upper: new Date(props.restEndsAt) }
        : { lower: new Date(props.startedAt), upper: new Date(props.startedAt + 24 * 3_600_000) };
    const timer = (size: number) => (
        <Text
            timerInterval={clock}
            countsDown={resting}
            modifiers={[
                font({ size, weight: "semibold", design: "rounded" }),
                monospacedDigit(),
                foregroundStyle(resting ? "#ffd60a" : props.color),
            ]}
        />
    );
    const label = resting ? "Rest" : props.detail;
    return {
        banner: (
            <HStack modifiers={[padding({ all: 16 })]}>
                <Image systemName={props.symbol} color={props.color} />
                <VStack alignment="leading">
                    <Text modifiers={[font({ size: 17, weight: "semibold" })]}>{props.exercise}</Text>
                    <Text
                        modifiers={[
                            font({ size: 15 }),
                            foregroundStyle(environment.colorScheme === "dark" ? "#aeaeb2" : "#555559"),
                        ]}
                    >
                        {label}
                    </Text>
                </VStack>
                <Spacer />
                {timer(34)}
            </HStack>
        ),
        compactLeading: <Image systemName={props.symbol} color={props.color} />,
        compactTrailing: timer(15),
        minimal: <Image systemName={resting ? "timer" : props.symbol} color={resting ? "#ffd60a" : props.color} />,
        expandedLeading: (
            <VStack alignment="leading" modifiers={[padding({ leading: 4 })]}>
                <Image systemName={props.symbol} color={props.color} />
                <Text modifiers={[font({ size: 13 }), foregroundStyle("#aeaeb2")]}>{label}</Text>
            </VStack>
        ),
        expandedTrailing: timer(28),
        expandedBottom: (
            <Text modifiers={[font({ size: 17, weight: "semibold" }), padding({ top: 4 })]}>{props.exercise}</Text>
        ),
    };
}

let factory: LiveActivityFactory<WorkoutProps> | null | undefined;

function workouts() {
    if (factory !== undefined) return factory;
    try {
        factory = createLiveActivity("Workout", Workout);
    } catch {
        factory = null;
    }
    return factory;
}

function running(): LiveActivity<WorkoutProps>[] {
    try {
        return workouts()?.getInstances() ?? [];
    } catch {
        return [];
    }
}

export function showWorkout(props: WorkoutProps) {
    try {
        const [current, ...extra] = running();
        for (const activity of extra) void activity.end("immediate").catch(() => undefined);
        if (current) {
            void current.update(props).catch(() => undefined);
            return;
        }
        workouts()?.start(props, `kinetic://session/${props.sessionId}`);
    } catch {
        return;
    }
}

export function endWorkout() {
    for (const activity of running()) void activity.end("immediate").catch(() => undefined);
}
