import { Empty, Screen, T } from "../../components/ui";

export default function Today() {
    return (
        <Screen>
            <T size="display">Today</T>
            <Empty
                title="No suggestion yet"
                note="Once you've logged a session or two, a short session shows up here."
            />
        </Screen>
    );
}
