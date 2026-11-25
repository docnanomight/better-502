// OpponentSeat.js
// One computer opponent at the top of the table: name, score, and how many
// cards they hold (shown as a face-down card with a count).
// The count bounces whenever it changes, so you notice cards being drawn.

import { StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import PlayingCard from './PlayingCard';
import { colors, fontSize, radius, spacing } from '../theme';

export default function OpponentSeat({ player, isTurn }) {
  return (
    <View style={[styles.seat, isTurn && styles.activeSeat, player.eliminated && styles.out]}>
      <Text style={styles.name}>{player.name}</Text>
      <Text style={styles.score}>{player.score} pts</Text>

      {player.eliminated ? (
        <Animatable.Text animation="zoomIn" useNativeDriver style={styles.outLabel}>
          OUT
        </Animatable.Text>
      ) : (
        <View style={styles.cards}>
          <PlayingCard faceDown small />
          <Animatable.Text key={player.hand.length} animation="bounceIn" useNativeDriver style={styles.count}>
            ×{player.hand.length}
          </Animatable.Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: '30%',
    alignItems: 'center',
    padding: spacing.sm,
    margin: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  activeSeat: {
    borderColor: colors.accent,
  },
  out: {
    opacity: 0.4,
  },
  name: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: 'bold',
  },
  score: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginBottom: spacing.xs,
  },
  cards: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  count: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  outLabel: {
    color: colors.danger,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
});
