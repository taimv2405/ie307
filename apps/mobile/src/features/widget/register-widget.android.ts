import { isRunningInExpoGo } from "expo";

// Expo Go has no home screen widgets, and loading the library there throws.
if (!isRunningInExpoGo()) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("./sync-widget");
}
