// HomeScreen.js
// The first screen: the game title, how many people are playing on this
// phone (1 to 6), how many computer players join them, and the Play button.
// Animations: the title drops in, the cards rise into a fan one by one,
// and the Play button gently pulses.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Animatable from 'react-native-animatable';

import GameButton from '../components/GameButton';
import PlayingCard from '../components/PlayingCard';
import { colors, fontSize, radius, spacing } from '../theme';

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;
const PEOPLE_CHOICES = [1, 2, 3, 4, 5, 6];
const BOT_CHOICES = [0, 1, 2, 3, 4, 5];
const SHOWCASE_CARDS = ['JD', 'AS', '7H', '2C', '8S'].map((id) => ({ id }));

export default function HomeScreen({ initialSetup, onPlay }) {
  const [humans, setHumans] = useState(initialSetup.humans);
  const [bots, setBots] = useState(initialSetup.bots);
  const total = humans + bots;

  // Keep the table between 2 and 6 seats when the number of people changes.
  function choosePeople(count) {
    setHumans(count);
    setBots((current) => Math.min(Math.max(current, MIN_PLAYERS - count), MAX_PLAYERS - count));
  }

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
        <NumberChoice label="People on this phone" options={PEOPLE_CHOICES} value={humans} onChange={choosePeople} />
        <NumberChoice
          label="Computer players"
          options={BOT_CHOICES}
          value={bots}
          onChange={setBots}
          isAllowed={(count) => humans + count >= MIN_PLAYERS && humans + count <= MAX_PLAYERS}
        />
        <Text style={styles.hint}>
          {total} players · 7 cards each{humans > 1 ? ' · pass the phone on your turn' : ''}
        </Text>

        <Animatable.View animation="pulse" iterationCount="infinite" delay={1500} useNativeDriver>
          <GameButton title="Play" onPress={() => onPlay({ humans, bots })} />
        </Animatable.View>
      </Animatable.View>
    </View>
  );
}

// A row of round number buttons. Numbers that isAllowed rejects are greyed out.
function NumberChoice({ label, options, value, onChange, isAllowed = () => true }) {
  return (
    <View style={styles.choiceGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {options.map((count) => {
          const selected = count === value;
          const allowed = isAllowed(count);
          return (
            <Pressable
              key={count}
              onPress={() => onChange(count)}
              disabled={!allowed}
              style={[styles.choice, selected && styles.choiceSelected, !allowed && styles.choiceDisabled]}
            >
              <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{count}</Text>
            </Pressable>
          );
        })}
      </View>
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
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  choiceGroup: {
    gap: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  choices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  choice: {
    width: 40,
    height: 40,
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
  choiceDisabled: {
    opacity: 0.25,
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
