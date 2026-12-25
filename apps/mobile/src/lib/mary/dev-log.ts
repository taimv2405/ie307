export function devLog(area: "whisper" | "call", step: string, details = {}) {
  if (__DEV__) console.log(`[mary ${area}]`, step, JSON.stringify(details));
}
