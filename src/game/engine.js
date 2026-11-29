// engine.js
// The game itself. The whole game lives in ONE state object, and the only
// way to change it is to send an action to gameReducer(state, action).
// This is the same pattern React's useReducer uses, so the UI can call
// dispatch({ type: 'PLAY_CARD', cardId: '7H' }) and get a new state back.
//
// Actions:
//   PLAY_CARD      { cardId }  play a card from the current player's hand
//   CHOOSE_SUIT    { suit }    name the suit after playing a Jack
//   DRAW                       draw one card (ends the turn)
//   ACCEPT_PENALTY             take the pending 2s / Ace of Spades / skip
//   NEXT_ROUND                 deal the next round after scores are shown
//   RESTART                    start a brand-new match with the same people and bots

import { createDeck, shuffle, drawCard, cardLabel, SUIT_NAMES } from './deck.js';
import {
  HAND_SIZE,
  ELIMINATION_SCORE,
  canPlayCard,
  handPoints,
  isValidStartCard,
  isSevenOfHearts,
  isAceOfSpades,
} from './rules.js';

// ---------- setting up ----------

// setup = { humans, bots }: how many people share the phone and how many
// computer players join them. People sit first, then the computer players.
// A single person is called "You"; several are "Player 1", "Player 2", ...
export function createGame({ humans, bots }) {
  const players = [];
  for (let i = 1; i <= humans; i++) {
    players.push({ name: humans === 1 ? 'You' : `Player ${i}`, isBot: false });
  }
  for (let i = 1; i <= bots; i++) {
    players.push({ name: `Bot ${i}`, isBot: true });
  }

  const state = {
    players: players.map((p, index) => ({
      ...p,
      id: index,
      hand: [],
      score: 0,
      eliminated: false,
    })),
    round: 0,
    drawPile: [],
    discardPile: [],
    activeSuit: null, // suit named by the last Jack
    pending: null, // { type: 'two', amount } | { type: 'ace', amount: 5 } | { type: 'skip' }
    turn: 0, // index of the player whose turn it is
    phase: 'playing', // 'playing' | 'choosingSuit' | 'roundOver' | 'gameOver'
    roundWinner: null,
    roundResults: [], // [{ playerId, points }] for the round just finished
    eliminatedThisRound: [],
    winner: null,
    message: '',
  };

  // Round 1 is started by the first person.
  return startRound(state, 0);
}

// Shuffle, deal 7 to everyone still in, and flip a neutral starting card.
function startRound(state, starter) {
  const deck = shuffle(createDeck());

  for (const player of state.players) {
    player.hand = player.eliminated ? [] : deck.splice(0, HAND_SIZE);
  }

  // A 2, Jack, Ace or 7♥ is put at the bottom of the deck and another is turned.
  let startCard = deck.pop();
  while (!isValidStartCard(startCard)) {
    deck.unshift(startCard);
    startCard = deck.pop();
  }

  state.drawPile = deck;
  state.discardPile = [startCard];
  state.activeSuit = null;
  state.pending = null;
  state.turn = starter; // the previous round's winner starts
  state.phase = 'playing';
  state.round += 1;
  state.roundWinner = null;
  state.roundResults = [];
  state.eliminatedThisRound = [];
  state.message = `Round ${state.round} — ${state.players[starter].name} to start`;
  return state;
}

// ---------- small helpers ----------

// The { humans, bots } setup this game was created with (used by RESTART).
function getSetup(state) {
  const humans = state.players.filter((p) => !p.isBot).length;
  return { humans, bots: state.players.length - humans };
}

// The next player (in a fixed direction) who has not been eliminated.
function nextPlayer(state, fromIndex) {
  let i = fromIndex;
  do {
    i = (i + 1) % state.players.length;
  } while (state.players[i].eliminated);
  return i;
}

// Give `count` cards to a player. Returns how many were actually drawn
// (can be fewer if the whole deck is in players' hands).
function drawMany(state, playerIndex, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    const card = drawCard(state);
    if (!card) break;
    state.players[playerIndex].hand.push(card);
    drawn++;
  }
  return drawn;
}

// ---------- actions ----------

function playCard(state, cardId) {
  if (state.phase !== 'playing') return null;

  const player = state.players[state.turn];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card || !canPlayCard(card, state)) return null; // illegal move: ignore it

  player.hand = player.hand.filter((c) => c.id !== cardId);
  state.discardPile.push(card);
  state.activeSuit = null;
  state.message = `${player.name} played ${cardLabel(card)}`;

  // 7♥ ends the round at once, no matter how many cards are left.
  if (isSevenOfHearts(card)) return endRound(state, state.turn);

  // Set up the effect the next player has to answer.
  // (If a penalty was pending, canPlayCard guaranteed this card answers it.)
  if (card.rank === '2') {
    const previous = state.pending ? state.pending.amount : 0;
    state.pending = { type: 'two', amount: previous + 2 }; // 2, 4, 6, 8 ...
  } else if (card.rank === 'A' && (state.pending || isAceOfSpades(card))) {
    state.pending = { type: 'ace', amount: 5 }; // never grows
  } else if (card.rank === '8') {
    state.pending = { type: 'skip' };
  }

  // Going out: the round ends. If the last card was a 2 or an Ace penalty,
  // the next player still has to draw it, with no chance to answer.
  if (player.hand.length === 0) {
    if (state.pending && state.pending.type !== 'skip') {
      drawMany(state, nextPlayer(state, state.turn), state.pending.amount);
    }
    state.pending = null;
    return endRound(state, state.turn);
  }

  // A Jack: the same player must now name a suit before play moves on.
  if (card.rank === 'J') {
    state.phase = 'choosingSuit';
    return state;
  }

  state.turn = nextPlayer(state, state.turn);
  return state;
}

function chooseSuit(state, suit) {
  if (state.phase !== 'choosingSuit' || !SUIT_NAMES[suit]) return null;
  state.activeSuit = suit;
  state.phase = 'playing';
  state.message = `${state.players[state.turn].name} chose ${SUIT_NAMES[suit]}`;
  state.turn = nextPlayer(state, state.turn);
  return state;
}

// Draw one card. Drawing always ends the turn (you can't play the drawn card).
// If there is nothing at all to draw, the player simply passes.
function draw(state) {
  if (state.phase !== 'playing' || state.pending) return null;
  const player = state.players[state.turn];
  const card = drawCard(state);
  if (card) {
    player.hand.push(card);
    state.message = `${player.name} drew a card`;
  } else {
    state.message = `${player.name} passed (no cards left to draw)`;
  }
  state.turn = nextPlayer(state, state.turn);
  return state;
}

// Accept the pending penalty instead of answering it. This ends the turn.
function acceptPenalty(state) {
  if (state.phase !== 'playing' || !state.pending) return null;
  const player = state.players[state.turn];

  if (state.pending.type === 'skip') {
    state.message = `${player.name} was skipped`;
  } else {
    const drawn = drawMany(state, state.turn, state.pending.amount);
    state.message = `${player.name} drew ${drawn} penalty card${drawn === 1 ? '' : 's'}`;
  }

  state.pending = null;
  state.turn = nextPlayer(state, state.turn);
  return state;
}

// Score the round, knock out anyone at 502+, and check for a match winner.
function endRound(state, winnerIndex) {
  state.roundWinner = winnerIndex;
  const active = state.players.filter((p) => !p.eliminated);

  // Everyone (including the round winner) scores the cards left in hand.
  state.roundResults = active.map((p) => {
    const points = handPoints(p.hand);
    p.score += points;
    return { playerId: p.id, points };
  });

  let knockedOut;
  if (active.every((p) => p.score >= ELIMINATION_SCORE)) {
    // Tie-break: everyone crossed 502 together -> lowest total wins
    // (the round winner wins any tie for lowest).
    const lowest = Math.min(...active.map((p) => p.score));
    const champion =
      active.find((p) => p.id === winnerIndex && p.score === lowest) ||
      active.find((p) => p.score === lowest);
    knockedOut = active.filter((p) => p.id !== champion.id);
  } else {
    // Normal case: 502+ is out, but the round winner is safe this round.
    knockedOut = active.filter((p) => p.id !== winnerIndex && p.score >= ELIMINATION_SCORE);
  }

  knockedOut.forEach((p) => {
    p.eliminated = true;
  });
  state.eliminatedThisRound = knockedOut.map((p) => p.id);

  const remaining = state.players.filter((p) => !p.eliminated);
  if (remaining.length === 1) {
    state.winner = remaining[0].id;
    state.phase = 'gameOver';
  } else {
    state.phase = 'roundOver';
  }

  state.message = `${state.players[winnerIndex].name} won round ${state.round}`;
  return state;
}

// ---------- the reducer ----------

export function gameReducer(state, action) {
  // Work on a deep copy so the previous state is never modified.
  // (Cards and players are plain data, so JSON copying is safe.)
  const next = JSON.parse(JSON.stringify(state));
  let result = null;

  switch (action.type) {
    case 'PLAY_CARD':
      result = playCard(next, action.cardId);
      break;
    case 'CHOOSE_SUIT':
      result = chooseSuit(next, action.suit);
      break;
    case 'DRAW':
      result = draw(next);
      break;
    case 'ACCEPT_PENALTY':
      result = acceptPenalty(next);
      break;
    case 'NEXT_ROUND':
      result = next.phase === 'roundOver' ? startRound(next, next.roundWinner) : null;
      break;
    case 'RESTART':
      result = createGame(getSetup(next));
      break;
  }

  // An illegal action returns the old state unchanged.
  return result || state;
}
