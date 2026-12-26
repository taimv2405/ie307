/** The sea and the land, next to the app's own colours. */
export type WorldColors = {
  seaLight: string;
  sea: string;
  land: string;
  /** The country that the learner picked. */
  country: string;
};

export const WORLD_COLORS: Record<"light" | "dark", WorldColors> = {
  light: {
    seaLight: "#E9F5FF",
    sea: "#CBE5FB",
    land: "#8FBDE6",
    country: "#2F86DE",
  },
  dark: {
    seaLight: "#1D3553",
    sea: "#12243C",
    land: "#3B618E",
    country: "#6FB4F5",
  },
};
