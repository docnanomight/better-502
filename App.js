// App.js
// The root of the app. It keeps content inside the phone's safe area
// (away from the notch and status bar) and shows the current screen.

import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import GameScreen from './src/screens/GameScreen';
import { colors } from './src/theme';

const DEFAULT_BOTS = 3;

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <GameScreen botCount={DEFAULT_BOTS} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
