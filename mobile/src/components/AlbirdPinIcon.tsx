import { Image } from "react-native";

type Props = {
  size?: number;
};

/**
 * Official Albird 1-eye red bird-pin mark extracted from assets/mascot/app-icon-reference.jpg.
 */
export function AlbirdPinIcon({ size = 26 }: Props) {
  return (
    <Image
      source={require("../../assets/albird-pin.png")}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="Ikon Albird Maps"
    />
  );
}
