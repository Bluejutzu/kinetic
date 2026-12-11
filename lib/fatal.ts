import { Alert } from "react-native";

import { restartApp, updatesEnabled } from "./updates";

type Handler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsShape = { getGlobalHandler(): Handler; setGlobalHandler(handler: Handler): void };

const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
let showing = false;

function describe(error: unknown) {
    if (error instanceof Error) return error.message;
    return String(error);
}

export function installFatalHandler() {
    if (!errorUtils || __DEV__) return;
    errorUtils.setGlobalHandler((error) => {
        if (showing) return;
        showing = true;
        const done = () => {
            showing = false;
        };
        try {
            Alert.alert(
                "Kinetic hit a problem",
                `${describe(error)}\n\nNothing you logged is lost.`,
                updatesEnabled()
                    ? [
                          { text: "Keep going", style: "cancel", onPress: done },
                          {
                              text: "Restart",
                              onPress: () => {
                                  done();
                                  restartApp();
                              },
                          },
                      ]
                    : [{ text: "OK", onPress: done }],
                { onDismiss: done },
            );
        } catch {
            done();
        }
    });
}
