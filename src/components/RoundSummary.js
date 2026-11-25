// RoundSummary.js
// Pop-up shown when a round ends: who won, the points everyone scored this
// round, the running totals, and who has been knocked out.
// When only one player is left, it shows the match winner instead.
// The panel bounces in; the match winner's title celebrates with "tada".

import { Modal, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import GameButton from './GameButton';
import { ELIMINATION_SCORE, isSevenOfHearts } from '../game/rules';
import { colors, fontSize, radius, spacing } from '../theme';

export default function RoundSummary({ state, onNextRound, onPlayAgain, onExit }) {
  const visible = state.phase === 'roundOver' || state.phase === 'gameOver';
  if (!visible) return null;

  const isGameOver = state.phase === 'gameOver';
  const roundWinner = state.players[state.roundWinner];
  const title = isGameOver
    ? `${state.players[state.winner].name} won the match!`
    : `${roundWinner.name} won round ${state.round}`;
  const topCard = state.discardPile[state.discardPile.length - 1];
  const wonWithSevenOfHearts = isSevenOfHearts(topCard);

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animatable.View animation="bounceIn" duration={600} useNativeDriver style={styles.panel}>
          <Animatable.Text
            animation={isGameOver ? 'tada' : 'fadeIn'}
            iterationCount={isGameOver ? 3 : 1}
            delay={400}
            useNativeDriver
            style={styles.title}
          >
            {title}
          </Animatable.Text>
          {wonWithSevenOfHearts && <Text style={styles.sevenOfHearts}>7♥ instant win!</Text>}
          <Text style={styles.subtitle}>Out at {ELIMINATION_SCORE} points</Text>

          <View style={[styles.row, styles.headerRow]}>
            <Text style={[styles.cell, styles.nameCell, styles.header]}>Player</Text>
            <Text style={[styles.cell, styles.header]}>Round</Text>
            <Text style={[styles.cell, styles.header]}>Total</Text>
          </View>

          {state.roundResults.map(({ playerId, points }) => {
            const player = state.players[playerId];
            const justOut = state.eliminatedThisRound.includes(playerId);
            return (
              <View key={playerId} style={styles.row}>
                <Text style={[styles.cell, styles.nameCell]}>
                  {player.name}
                  {playerId === state.roundWinner ? ' ★' : ''}
                </Text>
                <Text style={styles.cell}>+{points}</Text>
                <Text style={[styles.cell, justOut && styles.outText]}>
                  {player.score}
                  {justOut ? ' OUT' : ''}
                </Text>
              </View>
            );
          })}

          <View style={styles.buttons}>
            {isGameOver ? (
              <>
                <GameButton title="Play again" onPress={onPlayAgain} />
                <GameButton title="Main menu" variant="primary" onPress={onExit} />
              </>
            ) : (
              <GameButton title="Next round" onPress={onNextRound} />
            )}
          </View>
        </Animatable.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  panel: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  title: {
    color: colors.accent,
    fontSize: fontSize.xl,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sevenOfHearts: {
    color: colors.suitRed,
    fontSize: fontSize.md,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerRow: {
    borderBottomColor: colors.primary,
  },
  header: {
    color: colors.textMuted,
    fontWeight: 'bold',
  },
  cell: {
    flex: 1,
    color: colors.text,
    fontSize: fontSize.md,
    textAlign: 'right',
  },
  nameCell: {
    flex: 2,
    textAlign: 'left',
  },
  outText: {
    color: colors.danger,
    fontWeight: 'bold',
  },
  buttons: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
});
