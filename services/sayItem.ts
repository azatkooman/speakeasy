import type { AACItem } from '../types.ts';

export type SaidWith = 'recording' | 'voice' | 'none';

/**
 * Make a picked card heard.
 *
 * Plays the card's recording if it has one. If the recording fails (the
 * player rejects), the voice says the word instead, so a broken or empty
 * recording never leaves a card silent. A recording the player resolved,
 * which includes one stopped on purpose, counts as done: no fallback.
 *
 * Never throws. Returns which path made the sound, or 'none' when there was
 * nothing to say or the voice failed too.
 */
export async function sayItem(
  item: Pick<AACItem, 'audioUrl' | 'label'>,
  text: string,
  deps: {
    play: (url: string) => Promise<void>;
    speak: (text: string) => Promise<void>;
    /** True once the sound was stopped on purpose (Stop, Clear, profile switch). */
    cancelled?: () => boolean;
  },
): Promise<SaidWith> {
  if (item.audioUrl) {
    try {
      await deps.play(item.audioUrl);
      return 'recording';
    } catch (e) {
      // Stopped while the recording was failing: silence was asked for.
      if (deps.cancelled?.()) return 'none';
      console.warn('Recording could not be played, using the voice instead', e);
    }
  }
  const words = (text || item.label || '').trim();
  if (!words) return 'none';
  try {
    await deps.speak(words);
    return 'voice';
  } catch (e) {
    console.error('Voice could not speak', e);
    return 'none';
  }
}
