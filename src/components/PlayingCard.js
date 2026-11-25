// PlayingCard.js
// Shows one playing card: an image for the face, or our own drawn back.
//
// Props:
//   card       the card object { id, rank, suit } (not needed when faceDown)
//   faceDown   show the back of the card instead of its face
//   playable   give the card a lemon border: it can be played right now
//   small      a smaller card, used for opponents and piles
//   onPress    called when the card is tapped (leave out for display-only cards)

import { Image, Pressable, StyleSheet, View } from 'react-native';

import cardImages from '../cardImages';
import { card as cardSize, colors, radius } from '../theme';

const SMALL_SCALE = 0.7;

export default function PlayingCard({ card, faceDown = false, playable = false, small = false, onPress }) {
  const scale = small ? SMALL_SCALE : 1;
  const sizeStyle = { width: cardSize.width * scale, height: cardSize.height * scale };

  if (faceDown) {
    return (
      <View style={[styles.card, styles.back, sizeStyle]}>
        <View style={styles.backPattern} />
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        styles.face,
        sizeStyle,
        playable && styles.playable,
        pressed && styles.pressed,
      ]}
    >
      <Image source={cardImages[card.id]} style={styles.image} resizeMode="contain" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 2,
    overflow: 'hidden',
  },
  face: {
    backgroundColor: colors.cardFace,
    borderColor: colors.primarySoft,
    padding: 2,
  },
  image: {
    flex: 1,
    width: '100%',
  },
  back: {
    backgroundColor: colors.primary,
    borderColor: colors.cardFace,
    padding: 5,
  },
  backPattern: {
    flex: 1,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.primarySoft,
    backgroundColor: colors.border,
  },
  playable: {
    borderColor: colors.accent,
    borderWidth: 3,
    transform: [{ translateY: -8 }], // lift playable cards up a little
  },
  pressed: {
    opacity: 0.8,
  },
});
