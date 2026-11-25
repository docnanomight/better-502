// deck.js
// Everything about the physical deck: building it, shuffling it and drawing from it.
//
// A card is a plain object: { id: '10H', rank: '10', suit: 'H' }
// Suits:  S = Spades, H = Hearts, D = Diamonds, C = Clubs
// Piles are arrays. The LAST element of an array is the TOP of that pile.

export const SUITS = ['S', 'H', 'D', 'C'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOLS = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAMES = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };

// Build a fresh, ordered 52-card deck (no jokers).
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: rank + suit, rank, suit });
    }
  }
  return deck;
}

// Fisher-Yates shuffle. Returns a NEW array and leaves the input untouched.
export function shuffle(cards) {
  const result = [...cards];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Human-readable name for a card, e.g. "10♥".
export function cardLabel(card) {
  return card.rank + SUIT_SYMBOLS[card.suit];
}

// Rule: when the draw pile runs out, every discard except the top card
// is shuffled to become the new draw pile.
export function refillDrawPile(state) {
  if (state.discardPile.length <= 1) return; // nothing to reuse
  const top = state.discardPile.pop();
  state.drawPile = shuffle(state.discardPile);
  state.discardPile = [top];
}

// Take the top card of the draw pile (refilling first if needed).
// Returns null when there is truly no card left anywhere to draw.
export function drawCard(state) {
  if (state.drawPile.length === 0) refillDrawPile(state);
  if (state.drawPile.length === 0) return null;
  return state.drawPile.pop();
}
