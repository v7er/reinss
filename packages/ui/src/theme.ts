import { createTheme } from "@mantine/core";

export const reinsTheme = createTheme({
  fontFamily: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
  fontFamilyMonospace: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  primaryColor: "blue",
  primaryShade: { light: 6, dark: 4 },
  defaultRadius: "md",
  radius: { xs: "4px", sm: "6px", md: "10px", lg: "14px", xl: "20px" },
  headings: {
    fontFamily: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
    fontWeight: "700",
  },
  components: {
    Button: { defaultProps: { radius: "md" } },
    Paper: { defaultProps: { radius: "lg", withBorder: true } },
    TextInput: { defaultProps: { radius: "md" } },
    Badge: { defaultProps: { radius: "sm" } },
  },
});
