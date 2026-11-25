// rules.js
// The fixed rules of 502: which cards are special, which moves are legal,
// and how many points each card is worth. No game state is changed here.

export const HAND_SIZE = 7;
export const ELIMINATION_SCORE = 502;

export function isSevenOfHearts(card) {
  return card.rank === '7' && card.suit === 'H';
}

export function isAceOfSpades(card) {
  return card.rank === 'A' && card.suit === 'S';
}

// Wild cards can be played on any card (but not while a penalty is pending).
export function isWild(card) {
  return card.rank === 'J' || isSevenOfHearts(card);
}

// The first face-up card must be neutral: no 2, Jack, Ace or 7 of Hearts.
export function isValidStartCard(card) {
  return !(card.rank === '2' || card.rank === 'J' || card.rank === 'A' || isSevenOfHearts(card));
}

// Scoring table: points for each card left in hand at the end of a round.
export function cardPoints(card) {
  if (isSevenOfHearts(card) || isAceOfSpades(card)) return 100;
  if (card.rank === '2' || card.rank === '8' || card.rank === 'J') return 30;
  if (card.rank === 'A') return 20; // A♥ A♦ A♣
  if (card.rank === '10' || card.rank === 'Q' || card.rank === 'K') return 10;
  return 5; // 3, 4, 5, 6, 9 and the other 7s
}

export function handPoints(hand) {
  return hand.reduce((total, card) => total + cardPoints(card), 0);
}

// While a penalty is pending, the only way to answer is a card of this rank.
//   two  -> another 2 (adds 2 more)
//   ace  -> any Ace   (passes the 5 on)
//   skip -> another 8 (passes the skip on)
const ANSWER_RANK = { two: '2', ace: 'A', skip: '8' };

// Can this card be played right now, given the current state?
export function canPlayCard(card, state) {
  // 1. A pending penalty overrides everything (Jacks and 7♥ cannot cancel it).
  if (state.pending) return card.rank === ANSWER_RANK[state.pending.type];

  // 2. Wild cards go on anything.
  if (isWild(card)) return true;

  // 3. After a Jack, the named suit must be followed.
  if (state.activeSuit) return card.suit === state.activeSuit;

  // 4. Normal play: match the top card by suit or by value.
  const top = state.discardPile[state.discardPile.length - 1];
  return card.suit === top.suit || card.rank === top.rank;
}

// All cards the current player could legally play.
export function getPlayableCards(state) {
  const hand = state.players[state.turn].hand;
  return hand.filter((card) => canPlayCard(card, state));
}
