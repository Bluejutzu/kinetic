import { Empty, Screen, T } from "../../components/ui";

export default function Body() {
    return (
        <Screen>
            <T size="display">Body</T>
            <Empty title="Nothing trained yet" note="Regions you train light up here after your first session." />
        </Screen>
    );
}
