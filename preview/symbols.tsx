import { View, type StyleProp, type ViewStyle } from "react-native";

export function SymbolView({
    size = 20,
    tintColor,
    style,
}: {
    size?: number;
    tintColor?: string;
    style?: StyleProp<ViewStyle>;
}) {
    return (
        <View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}>
            <View
                style={{
                    width: size * 0.7,
                    height: size * 0.7,
                    borderRadius: size * 0.2,
                    borderWidth: 2,
                    borderColor: tintColor ?? "#888",
                }}
            />
        </View>
    );
}
