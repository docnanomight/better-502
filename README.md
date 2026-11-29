# Better 502

A mobile version of the **502** card game, built with React Native and Expo.
2 to 6 players: computer opponents, other people sharing the same phone (local multiplayer,
with a pass-the-phone screen between turns), or a mix of both. The rules follow the original game at
[502-game.vercel.app](https://502-game.vercel.app/rules), with our own UI and design.

## Demo

[Screen recording of the app](media/gameplay.mp4) (3 min): playing against bots, stacked penalties,
skips, a Jack's suit choice, restart, local multiplayer with the pass-the-phone screen, and a full match
ending in game over.

## Running the app

```bash
npm install
npx expo start --tunnel   # then scan the QR code with Expo Go
```

`--tunnel` is needed when developing inside WSL, because the phone cannot reach WSL's network directly.

## Checking the rules

```bash
npm test
```

This runs `scripts/check-rules.test.mjs`. It tests every rule below in a set-up situation, then plays
300 random matches to make sure every match ends correctly and no cards are lost or duplicated.

## Project structure

```
src/game/deck.js     building, shuffling and drawing cards
src/game/rules.js    legal moves and card points (reads the state, never changes it)
src/game/engine.js   the game state and the reducer that applies every move
scripts/             automated rule checks
```

## Rules

### Setup
- One 52-card deck, no jokers. 2 to 6 players.
- Each player still in the match gets **7 cards**. One card is turned face up to start the discard pile;
  the rest is the draw pile.
- The starting card must be neutral: a **2, Jack, Ace or 7♥** goes to the bottom of the deck and another
  is turned.
- Play always moves in the same direction. You start round 1; after that, **the last round's winner starts**.

### Your turn
Do **one** of these:
- **Play** a card that matches the top card by **suit or value**. After a Jack, match the named suit.
- **Draw** one card. Drawing **ends your turn**, so the drawn card can't be played until your next turn.
  You may draw even if you could play.

### Special cards

| Card | Effect |
|---|---|
| **2** | Next player draws 2, or plays a 2 to pass it on. Each 2 adds 2 more (2, 4, 6, 8…). |
| **A♠** | Next player draws 5, or plays any Ace to pass it on. It always stays at 5. |
| **8** | Next player is skipped, or plays an 8 to pass the skip on. A skipped player draws nothing. |
| **Jack** | Wild: goes on any card. You name the suit the next player must follow. |
| **7♥** | Wild: goes on any card and **wins the round immediately**. |
| A♥ A♦ A♣ | No effect, except they can pass on an A♠ penalty. |

While a penalty is waiting, you may only answer with the **same kind** of card (2 for 2, Ace for A♠,
8 for 8). Jacks and the 7♥ **cannot** cancel a penalty. Taking a penalty ends your turn.

### End of a round
- The round ends when a player plays their last card, or plays the 7♥.
- If the last card was a 2 or an A♠, the next player still draws the penalty, with no chance to answer.
- When the draw pile runs out, the discards (except the top card) are shuffled into a new draw pile.
  If there is nothing at all left to draw, the player passes.

### Scoring
Everyone scores the cards left in their hand. Going out scores 0; a 7♥ winner still counts their hand.

| Cards | Points |
|---|---|
| 7♥, A♠ | 100 |
| 2, 8, Jack | 30 |
| A♥, A♦, A♣ | 20 |
| 10, Q, K | 10 |
| 3, 4, 5, 6, 9 and the other 7s | 5 |

### Elimination and winning
- Scores carry over between rounds. Reaching **502 or more** knocks you out.
- The round winner is never knocked out in the round they won.
- The **last player left wins**. If every remaining player crosses 502 in the same round, the lowest total wins.

### Our decisions on unclear points
The original rules leave a few cases open. This app uses:
1. **Who starts:** the original says both "fewest points" and "last round's winner". We use the last round's winner.
2. **An 8 as the starting card:** treated as a normal card (nobody is skipped).
3. **Nothing left to draw:** the player passes, as in Crazy Eights.
4. **Jack or 7♥ during a penalty:** not allowed. This is the original's default; cancelling is only a house rule.
5. **After taking a penalty:** the turn ends, like a normal draw.
