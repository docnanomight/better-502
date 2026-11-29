// GameScreen.js
// The game table. It holds the game state with useReducer, shows it, and turns
// taps into actions for the engine. Computer players move on their own after a
// short delay, so you can follow what they do.
//
// Local multiplayer: several people can share the phone. The hand at the
// bottom belongs to the person holding the phone ("holder"). When the turn
// moves to a different person, the PassDevice cover hides the table until
// they tap to show their cards.
//
// Layout, top to bottom:
//   top bar (menu, round number, restart)
//   opponents
//   the table: draw pile, discard pile, current suit / penalty, last move
//   your status, your hand and the penalty button
//
// Animations (react-native-animatable):
//   - a new deal slides your cards in one after another
//   - every card played lands on the discard pile with a bounce
//   - a new penalty shakes, "Your turn" pulses

import { useEffect, useReducer, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import GameButton from '../components/GameButton';
import OpponentSeat from '../components/OpponentSeat';
import PassDevice from '../components/PassDevice';
import PlayingCard from '../components/PlayingCard';
import RoundSummary from '../components/RoundSummary';
import SuitPicker from '../components/SuitPicker';
import { chooseBotAction } from '../game/bot';
import { SUIT_NAMES, SUIT_SYMBOLS } from '../game/deck';
import { createGame, gameReducer } from '../game/engine';
import { HAND_SIZE, getPlayableCards } from '../game/rules';
import { colors, fontSize, radius, spacing } from '../theme';

const BOT_DELAY_MS = 900;
const DEAL_STAGGER_MS = 70;

export default function GameScreen({ setup, onExit }) {
  // createGame(setup) builds the first state; gameReducer handles every move.
  const [state, dispatch] = useReducer(gameReducer, setup, createGame);

  // The person holding the phone; their hand is shown at the bottom.
  // Player 0 is always a person, and starts with the phone.
  const [holder, setHolder] = useState(0);

  // Counts matches played on this screen. Together with the round number and
  // the holder it gives every hand a unique key, so the deal animation replays
  // for each new round, each restart and each person who takes the phone.
  const [matchNumber, setMatchNumber] = useState(1);
  const dealKey = `${matchNumber}-${state.round}-${holder}`;

  const me = state.players[holder];
  const opponents = state.players.filter((p) => p.id !== holder);
  const currentPlayer = state.players[state.turn];
  const topCard = state.discardPile[state.discardPile.length - 1];
  const sharedPhone = setup.humans > 1;

  // It is another person's turn, so the phone has to be handed over first.
  const needsPass =
    !currentPlayer.isBot &&
    currentPlayer.id !== holder &&
    (state.phase === 'playing' || state.phase === 'choosingSuit');

  const isMyTurn = state.turn === holder && state.phase === 'playing';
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

  function restart() {
    setMatchNumber((n) => n + 1);
    dispatch({ type: 'RESTART' });
  }

  function confirmRestart() {
    Alert.alert('Restart match?', 'All scores will be reset.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: restart },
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
            <View style={canDraw && styles.drawable}>
              <PlayingCard faceDown />
            </View>
            <Text style={[styles.pileLabel, canDraw && styles.drawableLabel]}>
              {canDraw ? 'Tap to draw' : `Draw (${state.drawPile.length})`}
            </Text>
          </Pressable>

          <View style={styles.pile}>
            {/* The key changes with every card played, so each one animates in. */}
            <Animatable.View
              key={`${state.discardPile.length}-${topCard.id}`}
              animation="bounceIn"
              duration={450}
              useNativeDriver
            >
              <PlayingCard card={topCard} />
            </Animatable.View>
            <Text style={styles.pileLabel}>Discard</Text>
          </View>
        </View>

        {state.activeSuit && (
          <Animatable.Text key={state.activeSuit} animation="fadeIn" useNativeDriver style={styles.badge}>
            Suit: {SUIT_SYMBOLS[state.activeSuit]} {SUIT_NAMES[state.activeSuit]}
          </Animatable.Text>
        )}
        {state.pending && (
          <Animatable.Text
            key={`${state.pending.type}-${state.pending.amount}`}
            animation="shake"
            useNativeDriver
            style={[styles.badge, styles.penaltyBadge]}
          >
            {penaltyText(state.pending)}
          </Animatable.Text>
        )}

        <Animatable.Text key={state.message} animation="fadeIn" duration={300} useNativeDriver style={styles.message}>
          {state.message}
        </Animatable.Text>
      </View>

      {/* Your area */}
      <View style={styles.myArea}>
        <View style={styles.myHeader}>
          <Animatable.Text
            key={isMyTurn ? 'my-turn' : 'waiting'}
            animation={isMyTurn ? 'pulse' : undefined}
            iterationCount="infinite"
            useNativeDriver
            style={[styles.status, isMyTurn && styles.myTurn]}
          >
            {statusText(state, me, currentPlayer)}
          </Animatable.Text>
          <Text style={styles.myScore}>
            {sharedPhone ? `${me.name} · ` : ''}
            {me.score} pts
          </Text>
        </View>

        {isMyTurn && state.pending && (
          <GameButton
            title={state.pending.type === 'skip' ? 'Accept skip' : `Draw ${state.pending.amount}`}
            variant="primary"
            onPress={() => dispatch({ type: 'ACCEPT_PENALTY' })}
          />
        )}

        {/* A new dealKey re-creates the hand, so the deal animation plays again. */}
        <ScrollView
          key={dealKey}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hand}
        >
          {me.hand.map((card, index) => {
            const playable = playableIds.includes(card.id);
            return (
              <Animatable.View
                key={card.id}
                animation="fadeInUp"
                duration={350}
                delay={index < HAND_SIZE ? index * DEAL_STAGGER_MS : 0}
                useNativeDriver
                style={styles.handCard}
              >
                <PlayingCard
                  card={card}
                  playable={playable}
                  onPress={playable ? () => dispatch({ type: 'PLAY_CARD', cardId: card.id }) : undefined}
                />
              </Animatable.View>
            );
          })}
        </ScrollView>
      </View>

      {/* Pop-ups */}
      <SuitPicker
        visible={state.phase === 'choosingSuit' && state.turn === holder}
        onPick={(suit) => dispatch({ type: 'CHOOSE_SUIT', suit })}
      />
      <RoundSummary
        state={state}
        onNextRound={() => dispatch({ type: 'NEXT_ROUND' })}
        onPlayAgain={restart}
        onExit={onExit}
      />
      <PassDevice visible={needsPass} playerName={currentPlayer.name} onReady={() => setHolder(state.turn)} />
    </View>
  );
}

function penaltyText(pending) {
  if (pending.type === 'two') return `Draw ${pending.amount} — or play a 2`;
  if (pending.type === 'ace') return 'Draw 5 — or play an Ace';
  return 'Skip — or play an 8';
}

function statusText(state, me, currentPlayer) {
  if (me.eliminated) return 'You are out — watching';
  if (state.phase === 'roundOver' || state.phase === 'gameOver') return 'Round over';
  if (currentPlayer.id !== me.id) return `${currentPlayer.name} is playing…`;
  if (state.phase === 'choosingSuit') return 'Choose a suit';
  return state.pending ? 'Answer the penalty or take it' : 'Your turn';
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
  drawable: {
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.accent,
  },
  pileLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  drawableLabel: {
    color: colors.accent,
    fontWeight: 'bold',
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
