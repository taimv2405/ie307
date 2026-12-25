type Library = typeof import("expo-speech-recognition");
type SpeechModule = Library["ExpoSpeechRecognitionModule"];

let library: Promise<SpeechModule | null> | null = null;

export function loadSpeechModule() {
  library ??= import("expo-speech-recognition").then(
    ({ ExpoSpeechRecognitionModule }) => ExpoSpeechRecognitionModule,
    () => null,
  );
  return library;
}
