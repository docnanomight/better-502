// GameScreen.js
// The game table. It holds the game state with useReducer, shows it, and turns
// taps into actions for the engine. Computer players move on their own after a
// short delay, so you can follow what they do.
//
// Layout, top to bottom:
//   top bar (round number, restart)
//   opponents
//   the table: draw pile, discard pile, current suit / penalty
//   status message
//   your hand and action button

import { useEffect, useReducer } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import GameButton from '../components/GameButton';
import OpponentSeat from '../components/OpponentSeat';
import PlayingCard from '../components/PlayingCard';
import RoundSummary from '../components/RoundSummary';
import SuitPicker from '../components/SuitPicker';
import { chooseBotAction } from '../game/bot';
import { SUIT_NAMES, SUIT_SYMBOLS } from '../game/deck';
import { createGame, gameReducer } from '../game/engine';
import { getPlayableCards } from '../game/rules';
import { colors, fontSize, radius, spacing } from '../theme';

const HUMAN = 0; // player 0 is always you
const BOT_DELAY_MS = 900;

export default function GameScreen({ botCount, onExit }) {
  // createGame(botCount) builds the first state; gameReducer handles every move.
  const [state, dispatch] = useReducer(gameReducer, botCount, createGame);

  const me = state.players[HUMAN];
  const opponents = state.players.filter((p) => p.id !== HUMAN);
  const currentPlayer = state.players[state.turn];
  const topCard = state.discardPile[state.discardPile.length - 1];

  const isMyTurn = state.turn === HUMAN && state.phase === 'playing';
  const playableIds = isMyTurn ? getPlayableCards(state).map((c) => c.id) : [];
  const canDraw = isMyTurn && !state.pending;

  // Let the computer play whenever it is a bot's turn.
  useEffect(() => {
    const bot = state.players[state.turn];
    const botHasToMove = bot.isBot && (state.phase === 'playing' || state.phase === 'choosingSuit');
    if (!botHasToMove) return;

    const timer = setTimeout(() => dispatch(chooseBotAction(state)), BOT_DELAY_MS);
    return () => clearTimeout(timer); // cancel if the state changes first
  }, [state]);

  function confirmRestart() {
    Alert.alert('Restart match?', 'All scores will be reset.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: () => dispatch({ type: 'RESTART' }) },
    ]);
  }

  function confirmExit() {
    Alert.alert('Leave match?', 'This match will not be saved.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onExit },
    ]);
  }

  return (
    <View style={styles.screen}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <GameButton title="Menu" variant="ghost" onPress={confirmExit} />
        <Text style={styles.round}>Round {state.round}</Text>
        <GameButton title="Restart" variant="ghost" onPress={confirmRestart} />
      </View>

      {/* Opponents */}
      <View style={styles.opponents}>
        {opponents.map((player) => (
          <OpponentSeat key={player.id} player={player} isTurn={state.turn === player.id} />
        ))}
      </View>

      {/* The table */}
      <View style={styles.table}>
        <View style={styles.piles}>
          <Pressable onPress={() => dispatch({ type: 'DRAW' })} disabled={!canDraw} style={styles.pile}>
            <PlayingCard faceDown />
            <Text style={styles.pileLabel}>Draw ({state.drawPile.length})</Text>
          </Pressable>

          <View style={styles.pile}>
            <PlayingCard card={topCard} />
            <Text style={styles.pileLabel}>Discard</Text>
          </View>
        </View>

        {state.activeSuit && (
          <Text style={styles.badge}>
            Suit: {SUIT_SYMBOLS[state.activeSuit]} {SUIT_NAMES[state.activeSuit]}
          </Text>
        )}
        {state.pending && (
          <Text style={[styles.badge, styles.penaltyBadge]}>{penaltyText(state.pending)}</Text>
        )}

        <Text style={styles.message}>{state.message}</Text>
      </View>

      {/* Your area */}
      <View style={styles.myArea}>
        <View style={styles.myHeader}>
          <Text style={[styles.status, isMyTurn && styles.myTurn]}>
            {statusText(state, isMyTurn, currentPlayer)}
          </Text>
          <Text style={styles.myScore}>{me.score} pts</Text>
        </View>

        {isMyTurn && state.pending && (
          <GameButton
            title={state.pending.type === 'skip' ? 'Accept skip' : `Draw ${state.pending.amount}`}
            variant="primary"
            onPress={() => dispatch({ type: 'ACCEPT_PENALTY' })}
          />
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hand}>
          {me.hand.map((card) => {
            const playable = playableIds.includes(card.id);
            return (
              <View key={card.id} style={styles.handCard}>
                <PlayingCard
                  card={card}
                  playable={playable}
                  onPress={playable ? () => dispatch({ type: 'PLAY_CARD', cardId: card.id }) : undefined}
                />
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Pop-ups */}
      <SuitPicker
        visible={state.phase === 'choosingSuit' && state.turn === HUMAN}
        onPick={(suit) => dispatch({ type: 'CHOOSE_SUIT', suit })}
      />
      <RoundSummary
        state={state}
        onNextRound={() => dispatch({ type: 'NEXT_ROUND' })}
        onPlayAgain={() => dispatch({ type: 'RESTART' })}
        onExit={onExit}
      />
    </View>
  );
}

function penaltyText(pending) {
  if (pending.type === 'two') return `Draw ${pending.amount} — or play a 2`;
  if (pending.type === 'ace') return 'Draw 5 — or play an Ace';
  return 'Skip — or play an 8';
}

function statusText(state, isMyTurn, currentPlayer) {
  if (state.players[HUMAN].eliminated) return 'You are out — watching';
  if (isMyTurn) return state.pending ? 'Answer the penalty or take it' : 'Your turn';
  return `${currentPlayer.name} is playing…`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  round: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  opponents: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  table: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  piles: {
    flexDirection: 'row',
    gap: spacing.xxl,
  },
  pile: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  pileLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  badge: {
    color: colors.textOnAccent,
    backgroundColor: colors.primary,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    fontSize: fontSize.md,
    fontWeight: 'bold',
    overflow: 'hidden',
  },
  penaltyBadge: {
    color: colors.text,
    backgroundColor: colors.danger,
  },
  message: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  myArea: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  myHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  status: {
    color: colors.textMuted,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  myTurn: {
    color: colors.accent,
  },
  myScore: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  hand: {
    paddingTop: spacing.md, // room for playable cards to lift up
    paddingBottom: spacing.sm,
    paddingRight: spacing.xl,
  },
  handCard: {
    marginRight: -spacing.lg, // overlap cards so more fit on screen
  },
});
