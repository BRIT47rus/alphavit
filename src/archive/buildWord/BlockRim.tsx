import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

/** Открытая середина оставляет видимым цвет слога под рамкой. */
export default function BlockRim({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', top: '9%', bottom: '9%', left: '5%', right: '5%', backgroundColor: color }} />
      <Image
        source={require('../../../assets/images/playsets/syllable-block.webp')}
        style={StyleSheet.absoluteFill}
        contentFit="fill"
        transition={0}
      />
    </View>
  );
}
