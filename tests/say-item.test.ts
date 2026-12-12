import { describe, it, expect, vi } from 'vitest';
import { sayItem } from '../services/sayItem';

/**
 * What a card says when it is picked.
 *
 * A recording is preferred, but a recording that cannot play must not leave
 * the card silent: the voice says the word instead. A recording that was
 * stopped on purpose is not a failure and must stay silent.
 */

const ok = () => vi.fn((_: string) => Promise.resolve());
const broken = () => vi.fn((_: string) => Promise.reject(new Error('NotSupportedError')));

describe('sayItem', () => {
  it('plays the recording when it works', async () => {
    const play = ok(); const speak = ok();
    expect(await sayItem({ audioUrl: 'data:a', label: 'go' }, 'go', { play, speak })).toBe('recording');
    expect(play).toHaveBeenCalledWith('data:a');
    expect(speak).not.toHaveBeenCalled();
  });

  it('speaks the word when the recording fails', async () => {
    const play = broken(); const speak = ok();
    expect(await sayItem({ audioUrl: 'data:a', label: 'Keks' }, 'Keks', { play, speak })).toBe('voice');
    expect(speak).toHaveBeenCalledWith('Keks');
  });

  it('falls back to the label when there is no spoken text', async () => {
    const speak = ok();
    await sayItem({ audioUrl: 'data:a', label: 'Keks' }, '', { play: broken(), speak });
    expect(speak).toHaveBeenCalledWith('Keks');
  });

  it('speaks the word when the card has no recording', async () => {
    const play = ok(); const speak = ok();
    expect(await sayItem({ label: 'go' }, 'go', { play, speak })).toBe('voice');
    expect(play).not.toHaveBeenCalled();
  });

  it('returns none and does not throw when both fail', async () => {
    const speak = broken();
    expect(await sayItem({ audioUrl: 'data:a', label: 'go' }, 'go', { play: broken(), speak })).toBe('none');
  });

  it('returns none when there is nothing to say', async () => {
    const speak = ok();
    expect(await sayItem({ label: '' }, '', { play: ok(), speak })).toBe('none');
    expect(speak).not.toHaveBeenCalled();
  });

  it('a recording that fails after Stop was pressed stays silent', async () => {
    const speak = ok();
    let stopped = false;
    const play = vi.fn(async () => { stopped = true; throw new Error('timeout'); });
    expect(await sayItem({ audioUrl: 'data:a', label: 'go' }, 'go', { play, speak, cancelled: () => stopped })).toBe('none');
    expect(speak).not.toHaveBeenCalled();
  });

  it('a recording ended by stop() does not fall back', async () => {
    // The player resolves on a deliberate stop; resolution means "done".
    const speak = ok();
    await sayItem({ audioUrl: 'data:a', label: 'go' }, 'go', { play: ok(), speak });
    expect(speak).not.toHaveBeenCalled();
  });
});
