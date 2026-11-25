// SuitPicker.js
// Pop-up shown after you play a Jack, so you can name the next suit.

import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import { SUITS, SUIT_NAMES, SUIT_SYMBOLS } from '../game/deck';
import { colors, fontSize, radius, spacing } from '../theme';

export default function SuitPicker({ visible, onPick }) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animatable.View animation="zoomIn" duration={300} useNativeDriver style={styles.panel}>
          <Text style={styles.title}>Choose the next suit</Text>
          <View style={styles.row}>
            {SUITS.map((suit) => {
              const isRed = suit === 'H' || suit === 'D';
              return (
                <Pressable
                  key={suit}
                  onPress={() => onPick(suit)}
                  style={({ pressed }) => [styles.suit, pressed && styles.pressed]}
                >
                  <Text style={[styles.symbol, { color: isRed ? colors.suitRed : colors.suitDark }]}>
                    {SUIT_SYMBOLS[suit]}
                  </Text>
                  <Text style={styles.suitName}>{SUIT_NAMES[suit]}</Text>
                </Pressable>
              );
            })}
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
    borderColor: colors.accent,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  suit: {
    width: '23%',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.cardFace,
  },
  pressed: {
    backgroundColor: colors.accent,
  },
  symbol: {
    fontSize: fontSize.title,
  },
  suitName: {
    color: colors.suitDark,
    fontSize: fontSize.sm,
  },
});
