// HomeScreen.js
// The first screen: the game title, a choice of how many computer opponents
// to play against (1 to 5), and the Play button.
// Animations: the title drops in, the cards rise into a fan one by one,
// and the Play button gently pulses.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import GameButton from '../components/GameButton';
import PlayingCard from '../components/PlayingCard';
import { colors, fontSize, radius, spacing } from '../theme';

const OPPONENT_CHOICES = [1, 2, 3, 4, 5];
const SHOWCASE_CARDS = ['JD', 'AS', '7H', '2C', '8S'].map((id) => ({ id }));

export default function HomeScreen({ initialBots, onPlay }) {
  const [botCount, setBotCount] = useState(initialBots);

  return (
    <View style={styles.screen}>
      <Animatable.View animation="bounceInDown" duration={900} useNativeDriver style={styles.titleBlock}>
        <Text style={styles.titleSmall}>BETTER</Text>
        <Text style={styles.title}>502</Text>
        <Text style={styles.tagline}>Empty your hand. Stay under 502.</Text>
      </Animatable.View>

      <View style={styles.fan}>
        {SHOWCASE_CARDS.map((card, index) => (
          // The outer View holds the fan position; the inner one animates.
          // (Animatable's own transform would replace the fan rotation.)
          <View key={card.id} style={[styles.fanCard, fanPosition(index, SHOWCASE_CARDS.length)]}>
            <Animatable.View animation="fadeInUp" delay={500 + index * 120} useNativeDriver>
              <PlayingCard card={card} />
            </Animatable.View>
          </View>
        ))}
      </View>

      <Animatable.View animation="fadeInUp" delay={300} useNativeDriver style={styles.setup}>
        <Text style={styles.label}>Computer opponents</Text>
        <View style={styles.choices}>
          {OPPONENT_CHOICES.map((count) => {
            const selected = count === botCount;
            return (
              <Pressable
                key={count}
                onPress={() => setBotCount(count)}
                style={[styles.choice, selected && styles.choiceSelected]}
              >
                <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{count}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>{botCount + 1} players · 7 cards each</Text>

        <Animatable.View animation="pulse" iterationCount="infinite" delay={1500} useNativeDriver>
          <GameButton title="Play" onPress={() => onPlay(botCount)} />
        </Animatable.View>
      </Animatable.View>
    </View>
  );
}

// Spread the showcase cards in a fan: rotate each one a little more.
function fanPosition(index, total) {
  const middle = (total - 1) / 2;
  const offset = index - middle;
  return {
    transform: [{ translateX: offset * 34 }, { translateY: Math.abs(offset) * 8 }, { rotate: `${offset * 12}deg` }],
    zIndex: index,
  };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'space-around',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  titleBlock: {
    alignItems: 'center',
  },
  titleSmall: {
    color: colors.primary,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    letterSpacing: 8,
  },
  title: {
    color: colors.accent,
    fontSize: 96,
    fontWeight: '900',
    lineHeight: 104,
  },
  tagline: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  fan: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fanCard: {
    position: 'absolute',
  },
  setup: {
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  choices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  choice: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  choiceSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  choiceText: {
    color: colors.primary,
    fontSize: fontSize.lg,
    fontWeight: 'bold',
  },
  choiceTextSelected: {
    color: colors.textOnAccent,
  },
  hint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
});
