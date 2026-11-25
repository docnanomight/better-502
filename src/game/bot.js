// bot.js
// Decides the move for a computer player. It only READS the state and returns
// an action; the engine then applies it, exactly like a human tap would.
//
// Strategy (simple on purpose):
//   1. Play the 7 of Hearts when it is worth ending the round now.
//   2. Otherwise play the most valuable legal card, to get rid of points.
//   3. Keep Jacks as a last resort, because they go on anything.
//   4. With nothing to play: accept the penalty, or draw.
//   5. After a Jack, name the suit the bot holds most of.

import { SUITS } from './deck.js';
import { cardPoints, getPlayableCards, handPoints, isSevenOfHearts } from './rules.js';

// Ending the round with the 7♥ is good when the bot's own leftover cards are
// cheap, or when an opponent is about to go out anyway.
const CHEAP_HAND_POINTS = 30;
const OPPONENT_ALMOST_OUT = 2;

export function chooseBotAction(state) {
  const me = state.players[state.turn];

  if (state.phase === 'choosingSuit') {
    return { type: 'CHOOSE_SUIT', suit: mostCommonSuit(me.hand) };
  }

  const playable = getPlayableCards(state);
  if (playable.length === 0) {
    return { type: state.pending ? 'ACCEPT_PENALTY' : 'DRAW' };
  }

  const sevenOfHearts = playable.find(isSevenOfHearts);
  if (sevenOfHearts && shouldEndRound(state, me)) {
    return { type: 'PLAY_CARD', cardId: sevenOfHearts.id };
  }

  const normalCards = playable.filter((c) => c.rank !== 'J' && !isSevenOfHearts(c));
  const jacks = playable.filter((c) => c.rank === 'J');

  if (normalCards.length > 0) {
    const best = [...normalCards].sort((a, b) => cardPoints(b) - cardPoints(a))[0];
    return { type: 'PLAY_CARD', cardId: best.id };
  }
  if (jacks.length > 0) {
    return { type: 'PLAY_CARD', cardId: jacks[0].id };
  }

  // Only the 7♥ is playable but now is not a good moment: draw instead.
  return { type: 'DRAW' };
}

function shouldEndRound(state, me) {
  const leftover = me.hand.filter((c) => !isSevenOfHearts(c));
  const opponentAlmostOut = state.players.some(
    (p) => p.id !== me.id && !p.eliminated && p.hand.length <= OPPONENT_ALMOST_OUT,
  );
  return handPoints(leftover) <= CHEAP_HAND_POINTS || opponentAlmostOut;
}

function mostCommonSuit(hand) {
  const counts = { S: 0, H: 0, D: 0, C: 0 };
  hand.forEach((c) => counts[c.suit]++);
  return SUITS.reduce((best, suit) => (counts[suit] > counts[best] ? suit : best), SUITS[0]);
}
