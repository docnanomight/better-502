// PassDevice.js
// Local multiplayer cover. When the turn moves to a different person, this
// hides the whole table so nobody sees the previous player's cards.
// The next person taps the button once they are holding the phone.

import { Modal, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import GameButton from './GameButton';
import { colors, fontSize, radius, spacing } from '../theme';

export default function PassDevice({ visible, playerName, onReady }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animatable.View animation="bounceIn" duration={600} useNativeDriver style={styles.panel}>
          <Text style={styles.small}>Pass the phone to</Text>
          <Animatable.Text animation="pulse" iterationCount="infinite" useNativeDriver style={styles.name}>
            {playerName}
          </Animatable.Text>
          <Text style={styles.small}>Everyone else, no peeking!</Text>
          <GameButton title={`I'm ${playerName} — show my cards`} onPress={onReady} />
        </Animatable.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Fully opaque, so the cards underneath cannot be seen.
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  panel: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  small: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  name: {
    color: colors.accent,
    fontSize: fontSize.title,
    fontWeight: 'bold',
  },
});
