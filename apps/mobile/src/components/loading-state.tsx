import { ActivityIndicator, View } from "react-native";

export function LoadingState() {
  return (
    <View className="items-center pt-16">
      <ActivityIndicator size="large" />
    </View>
  );
}
