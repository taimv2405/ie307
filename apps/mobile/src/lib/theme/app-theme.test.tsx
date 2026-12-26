import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { THEMES } from "@/lib/theme";
import { AppThemeProvider, useAppThemeStore } from "@/lib/theme/app-theme";

const { registerCSS, setupAllComponents } = jest.requireActual<{
  registerCSS: (css: string) => void;
  setupAllComponents: () => void;
}>("react-native-css-interop/test");
setupAllComponents();

// The library writes the same color with commas.
const getColor = () =>
  StyleSheet.flatten(screen.getByTestId("box").props.style)
    .backgroundColor?.toString()
    .replaceAll(",", "");

it("gives class names the colors of the chosen theme", async () => {
  registerCSS(
    ":root { --primary: 0 0% 0% } .bg-primary { background-color: hsl(var(--primary)) }",
  );
  await render(
    <AppThemeProvider>
      <View testID="box" className="bg-primary" />
    </AppThemeProvider>,
  );
  expect(getColor()).toBe(THEMES.ocean.light.primary);

  await act(() => useAppThemeStore.getState().actions.choose("violet"));
  expect(getColor()).toBe(THEMES.violet.light.primary);
});
