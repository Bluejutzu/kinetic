import { Empty, Screen, T } from "../../components/ui";

export default function Progress() {
    return (
        <Screen>
            <T size="display">Progress</T>
            <Empty
                title="Not enough data yet"
                note="Trends appear once there are a few weeks of sessions and check-ins."
            />
        </Screen>
    );
}
