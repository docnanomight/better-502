// check-rules.test.mjs
// Checks the game engine against the 502 rules, without any UI.
// Uses Node's built-in test runner, so no extra packages are needed.
// Run with:  npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chooseBotAction } from '../src/game/bot.js';
import { createGame, gameReducer } from '../src/game/engine.js';
import { canPlayCard, getPlayableCards, handPoints, isValidStartCard } from '../src/game/rules.js';

// ---------- helpers ----------

// card('10H') -> { id: '10H', rank: '10', suit: 'H' }
const card = (id) => ({ id, rank: id.slice(0, -1), suit: id.slice(-1) });
const cards = (ids) => ids.map(card);

// Build a game in an exact situation: chosen hands, top card, draw pile, scores...
function setup({ hands, top, discards = [], drawPile = [], scores, turn = 0, pending = null, activeSuit = null }) {
  const state = createGame({ humans: 1, bots: hands.length - 1 });
  state.players.forEach((player, i) => {
    player.hand = cards(hands[i]);
    player.score = scores ? scores[i] : 0;
  });
  state.discardPile = cards([...discards, top]);
  state.drawPile = cards(drawPile);
  Object.assign(state, { turn, pending, activeSuit });
  return state;
}

// Apply several actions in a row.
const play = (state, ...actions) => actions.reduce(gameReducer, state);

const PLAY = (cardId) => ({ type: 'PLAY_CARD', cardId });
const DRAW = { type: 'DRAW' };
const ACCEPT = { type: 'ACCEPT_PENALTY' };

const SIX_CARDS = ['3D', '4D', '5D', '6D', '9D', 'KD'];

// Every table size from 2 to 6 seats, with and without computer players.
const SETUPS = [
  { humans: 1, bots: 1 },
  { humans: 1, bots: 5 },
  { humans: 2, bots: 0 },
  { humans: 2, bots: 2 },
  { humans: 3, bots: 1 },
  { humans: 6, bots: 0 },
];

// ---------- scoring ----------

test('scoring table matches the rules page examples', () => {
  assert.equal(handPoints(cards(['AS', 'JD', '4C'])), 135);
  assert.equal(handPoints(cards(['7H', 'AS'])), 200);
  assert.equal(handPoints(cards(['2S', '2H', '2D', '2C'])), 120);
  assert.equal(handPoints(cards(['AH', '10S', 'QD', 'KC', '7C'])), 20 + 10 + 10 + 10 + 5);
});

// ---------- matching ----------

test('a card matches the top card by suit or value', () => {
  const state = setup({ hands: [['3C', '9H', '4H'], []], top: '9C' });
  assert.equal(canPlayCard(card('3C'), state), true); // same suit
  assert.equal(canPlayCard(card('9H'), state), true); // same value
  assert.equal(canPlayCard(card('4H'), state), false); // neither
});

test('Jack and 7 of Hearts can be played on anything', () => {
  const state = setup({ hands: [['JD', '7H'], []], top: '9C' });
  assert.deepEqual(getPlayableCards(state).map((c) => c.id), ['JD', '7H']);
});

test('an illegal move leaves the state unchanged', () => {
  const state = setup({ hands: [['4H'], ['5D']], top: '9C' });
  assert.equal(gameReducer(state, PLAY('4H')), state);
});

// ---------- drawing ----------

test('drawing takes one card and ends the turn', () => {
  const state = play(setup({ hands: [['4H'], ['5D']], top: '9C', drawPile: SIX_CARDS }), DRAW);
  assert.equal(state.players[0].hand.length, 2);
  assert.equal(state.turn, 1);
});

test('an empty draw pile is refilled from the discards (top card stays)', () => {
  const state = play(setup({ hands: [['4H'], ['5D']], discards: ['4S', '5S'], top: '6S' }), DRAW);
  assert.equal(state.players[0].hand.length, 2);
  assert.deepEqual(state.discardPile.map((c) => c.id), ['6S']);
});

test('with nothing at all to draw, the player passes', () => {
  const state = play(setup({ hands: [['4H'], ['5D']], top: '6S' }), DRAW);
  assert.equal(state.players[0].hand.length, 1);
  assert.equal(state.turn, 1);
  assert.match(state.message, /passed/);
});

// ---------- special cards ----------

test('2s stack (2 -> 4) and the next player draws the total', () => {
  let state = setup({
    hands: [['2S', '5D'], ['2H', '6D'], ['3C', '9C']],
    top: '5S',
    drawPile: SIX_CARDS,
  });
  state = play(state, PLAY('2S'));
  assert.deepEqual(state.pending, { type: 'two', amount: 2 });
  state = play(state, PLAY('2H'));
  assert.deepEqual(state.pending, { type: 'two', amount: 4 });
  state = play(state, ACCEPT);
  assert.equal(state.players[2].hand.length, 2 + 4);
  assert.equal(state.pending, null);
  assert.equal(state.turn, 0);
});

test('a Jack or 7 of Hearts cannot cancel a pending penalty', () => {
  const state = setup({
    hands: [['3C'], ['JH', '7H']],
    top: '2S',
    turn: 1,
    pending: { type: 'two', amount: 2 },
  });
  assert.deepEqual(getPlayableCards(state), []);
  assert.equal(gameReducer(state, PLAY('JH')), state);
  assert.equal(gameReducer(state, DRAW), state); // must accept instead of drawing normally
});

test('Ace of Spades makes the next player draw 5; any Ace passes it on and it stays 5', () => {
  let state = setup({
    hands: [['AS', '5D'], ['AH', '6D'], ['3C', '9C']],
    top: '5S',
    drawPile: SIX_CARDS,
  });
  state = play(state, PLAY('AS'));
  assert.deepEqual(state.pending, { type: 'ace', amount: 5 });
  state = play(state, PLAY('AH'));
  assert.deepEqual(state.pending, { type: 'ace', amount: 5 });
  state = play(state, ACCEPT);
  assert.equal(state.players[2].hand.length, 2 + 5);
});

test('other Aces have no effect when no penalty is pending', () => {
  const state = play(setup({ hands: [['AH', '5D'], ['6D']], top: '5H' }), PLAY('AH'));
  assert.equal(state.pending, null);
  assert.equal(state.turn, 1);
});

test('an 8 skips the next player; another 8 passes the skip on', () => {
  let state = setup({ hands: [['8C', '5D'], ['8D', '6D'], ['3C', '9C']], top: '5C' });
  state = play(state, PLAY('8C'));
  assert.deepEqual(state.pending, { type: 'skip' });
  state = play(state, PLAY('8D')); // Player 1 answers with an 8
  state = play(state, ACCEPT); // Player 2 is skipped
  assert.equal(state.players[2].hand.length, 2); // a skip draws nothing
  assert.equal(state.turn, 0);
});

test('a Jack lets the player name the suit that must be followed', () => {
  let state = setup({ hands: [['JC', '5D'], ['3H', '3C'], ['4S']], top: '5C' });
  state = play(state, PLAY('JC'));
  assert.equal(state.phase, 'choosingSuit');
  assert.equal(state.turn, 0); // same player chooses
  state = play(state, { type: 'CHOOSE_SUIT', suit: 'H' });
  assert.equal(state.activeSuit, 'H');
  assert.equal(state.turn, 1);
  assert.deepEqual(getPlayableCards(state).map((c) => c.id), ['3H']); // 3C no longer matches
});

// ---------- ending a round ----------

test('7 of Hearts wins the round at once, but cards left still count', () => {
  const state = play(setup({ hands: [['7H', 'KS', '3D'], ['5D']], top: '9C' }), PLAY('7H'));
  assert.equal(state.phase, 'roundOver');
  assert.equal(state.roundWinner, 0);
  assert.equal(state.players[0].score, 10 + 5);
  assert.equal(state.players[1].score, 5);
});

test('going out on a 2 still makes the next player draw 2', () => {
  const state = play(
    setup({ hands: [['2S'], ['3D']], top: '5S', drawPile: ['4C', '6C'] }),
    PLAY('2S'),
  );
  assert.equal(state.phase, 'roundOver');
  assert.equal(state.players[1].hand.length, 3);
  assert.equal(state.players[1].score, 5 + 5 + 5);
});

test('the round winner starts the next round with fresh 7-card hands', () => {
  let state = setup({ hands: [['5D', '6D'], ['5S']], top: '5C', turn: 1 });
  state = play(state, PLAY('5S'), { type: 'NEXT_ROUND' });
  assert.equal(state.round, 2);
  assert.equal(state.turn, 1);
  assert.ok(state.players.every((p) => p.hand.length === 7));
});

// ---------- elimination and winning ----------

test('502+ is eliminated, but the round winner is safe that round', () => {
  const state = play(
    setup({ hands: [['7H', 'KS'], ['AS'], ['3D']], top: '9C', scores: [495, 495, 100] }),
    PLAY('7H'),
  );
  assert.equal(state.players[0].score, 505);
  assert.equal(state.players[0].eliminated, false); // winner is safe
  assert.equal(state.players[1].eliminated, true); // 595
  assert.deepEqual(state.eliminatedThisRound, [1]);
  assert.equal(state.phase, 'roundOver'); // two players still in
});

test('the last player left wins the match', () => {
  const state = play(setup({ hands: [['5S'], ['AS']], top: '5H', scores: [0, 450] }), PLAY('5S'));
  assert.equal(state.phase, 'gameOver');
  assert.equal(state.winner, 0);
});

test('if everyone crosses 502 together, the lowest total wins', () => {
  const state = play(
    setup({ hands: [['7H', 'AS'], ['2C', '2D']], top: '9C', scores: [480, 450] }),
    PLAY('7H'),
  );
  // Player 0: 480 + 100 = 580, Player 1: 450 + 60 = 510
  assert.equal(state.phase, 'gameOver');
  assert.equal(state.winner, 1);
});

test('restart begins a new match with the same number of players', () => {
  const state = play(setup({ hands: [['5S'], ['AS'], ['3D']], top: '5H', scores: [0, 450, 300] }), {
    type: 'RESTART',
  });
  assert.equal(state.players.length, 3);
  assert.equal(state.round, 1);
  assert.ok(state.players.every((p) => p.score === 0 && !p.eliminated));
});

// ---------- local multiplayer ----------

test('one person is called You; several people are numbered and sit before the bots', () => {
  assert.deepEqual(
    createGame({ humans: 1, bots: 2 }).players.map((p) => p.name),
    ['You', 'Bot 1', 'Bot 2'],
  );
  const state = createGame({ humans: 2, bots: 1 });
  assert.deepEqual(state.players.map((p) => p.name), ['Player 1', 'Player 2', 'Bot 1']);
  assert.deepEqual(state.players.map((p) => p.isBot), [false, false, true]);
});

test('restart keeps the same people and computer players', () => {
  const state = gameReducer(createGame({ humans: 3, bots: 0 }), { type: 'RESTART' });
  assert.deepEqual(state.players.map((p) => p.name), ['Player 1', 'Player 2', 'Player 3']);
  assert.ok(state.players.every((p) => !p.isBot));
});

// ---------- whole-game simulation ----------

test('the starting card is never a 2, Jack, Ace or 7 of Hearts', () => {
  for (let i = 0; i < 300; i++) {
    const state = createGame({ humans: 1, bots: 5 });
    assert.ok(isValidStartCard(state.discardPile[0]));
  }
});

test('300 random matches all finish correctly with 52 cards in play', () => {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  for (let game = 0; game < 300; game++) {
    let state = createGame(SETUPS[game % SETUPS.length]);

    for (let step = 0; state.phase !== 'gameOver'; step++) {
      assert.ok(step < 100000, 'match never ended');

      const allCards = [...state.players.flatMap((p) => p.hand), ...state.drawPile, ...state.discardPile];
      assert.equal(new Set(allCards.map((c) => c.id)).size, 52);
      assert.equal(allCards.length, 52);

      let action;
      if (state.phase === 'roundOver') {
        action = { type: 'NEXT_ROUND' };
      } else if (state.phase === 'choosingSuit') {
        action = { type: 'CHOOSE_SUIT', suit: pick(['S', 'H', 'D', 'C']) };
      } else {
        const options = getPlayableCards(state).map((c) => PLAY(c.id));
        options.push(state.pending ? ACCEPT : DRAW);
        action = pick(options);
      }

      const next = gameReducer(state, action);
      assert.notEqual(next, state, `legal move was rejected: ${JSON.stringify(action)}`);
      state = next;
    }

    assert.equal(state.players.filter((p) => !p.eliminated).length, 1);
  }
});

// ---------- computer players ----------

test('bots only make legal moves and always finish a match', () => {
  for (let game = 0; game < 200; game++) {
    let state = createGame(SETUPS[game % SETUPS.length]);

    for (let step = 0; state.phase !== 'gameOver'; step++) {
      assert.ok(step < 100000, 'match never ended');

      // Every player (including player 0) is played by the bot here.
      const action = state.phase === 'roundOver' ? { type: 'NEXT_ROUND' } : chooseBotAction(state);
      const next = gameReducer(state, action);
      assert.notEqual(next, state, `bot move was rejected: ${JSON.stringify(action)}`);
      state = next;
    }
  }
});

test('a bot names the suit it holds most of after a Jack', () => {
  let state = setup({ hands: [['3C'], ['JS', '4H', '9H', '5D'], ['6C']], top: '5S', turn: 1 });
  state = play(state, PLAY('JS'));
  assert.deepEqual(chooseBotAction(state), { type: 'CHOOSE_SUIT', suit: 'H' });
});
