import { View } from "react-native";

export default function ProgressDots({ currentStep }: { currentStep: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {[1, 2, 3].map(step => (
        <View
          key={step}
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: currentStep === step ? "green" : "#ccc",
          }}
        />
      ))}
    </View>
  );
}