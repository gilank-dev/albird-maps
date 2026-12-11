import { Image, StyleSheet, View } from "react-native";
import { colors, radii } from "@/theme/tokens";

export type AlbirdPose = "idle" | "searching" | "presenting" | "alert" | "happy";

type Props = {
  pose?: AlbirdPose;
  size?: number;
};

/**
 * Official Albird geometric parrot mascot extracted from assets/mascot/mascot-reference.jpg.
 * Appears only in informative states (empty greeting, agent searching, HITL gate, error/arrival).
 */
export function AlbirdMascot({ pose = "idle", size = 56 }: Props) {
  const rotation =
    pose === "searching" ? "-6deg" : pose === "presenting" ? "5deg" : pose === "happy" ? "-4deg" : "0deg";

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radii.card,
          backgroundColor: pose === "alert" ? colors.warningAmberBg : colors.cleanWhite,
          borderColor: pose === "alert" ? colors.beakGold : colors.sandBorder,
        },
      ]}
      accessibilityLabel={`Maskot Albird (${pose})`}
    >
      <Image
        source={require("../../assets/albird-mascot.png")}
        style={{ width: size * 0.86, height: size * 0.86, transform: [{ rotate: rotation }] }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
