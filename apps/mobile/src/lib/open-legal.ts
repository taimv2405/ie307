import { router } from "expo-router";

export function openLegal(document: "terms" | "privacy") {
  router.push({ pathname: "/legal/[document]", params: { document } });
}
