import { Stack } from 'expo-router';
import { useOrientationLock } from '../utils/orientation';

export default function RootLayout() {
  // Управляет ориентацией: на телефонах — только landscape, на планшетах — обе
  useOrientationLock();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="study" />
      <Stack.Screen name="bubbles" />
      <Stack.Screen name="match3" />
      <Stack.Screen name="game" />
      <Stack.Screen name="syllables" />
      <Stack.Screen name="build-word" />
      <Stack.Screen name="missing-letter" />
      <Stack.Screen name="memory" />
      <Stack.Screen name="trace-letter" />
      <Stack.Screen name="snake" />
      <Stack.Screen name="mosaic" />
      <Stack.Screen name="trophies" />
      <Stack.Screen name="parents" />
    </Stack>
  );
}
