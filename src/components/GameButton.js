// GameButton.js
// The one button style used across the app.
//   variant="accent"   lemon, for the main action on screen
//   variant="primary"  glacier blue, for secondary actions
//   variant="ghost"    outlined, for small actions like "Restart"

import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, spacing } from '../theme';

export default function GameButton({ title, onPress, variant = 'accent', disabled = false }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.text, variant === 'ghost' && styles.ghostText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  accent: {
    backgroundColor: colors.accent,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  ghost: {
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    color: colors.textOnAccent,
    fontSize: fontSize.md,
    fontWeight: 'bold',
  },
  ghostText: {
    color: colors.primary,
  },
});
