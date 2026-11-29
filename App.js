// App.js
// The root of the app. It keeps content inside the phone's safe area
// (away from the notch and status bar) and decides which screen to show.
//
// Navigation is a single piece of state: 'home' or 'game'. With only a few
// screens, this is simpler than adding a navigation library.

import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import GameScreen from './src/screens/GameScreen';
import HomeScreen from './src/screens/HomeScreen';
import { colors } from './src/theme';

// One person against three computer players, until the player picks otherwise.
const DEFAULT_SETUP = { humans: 1, bots: 3 };

export default function App() {
  const [screen, setScreen] = useState('home');
  const [setup, setSetup] = useState(DEFAULT_SETUP);

  function startGame(chosenSetup) {
    setSetup(chosenSetup);
    setScreen('game');
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        {screen === 'home' && <HomeScreen initialSetup={setup} onPlay={startGame} />}
        {screen === 'game' && <GameScreen setup={setup} onExit={() => setScreen('home')} />}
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
