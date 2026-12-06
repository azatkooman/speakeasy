// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const profiles = () => readdirSync(tmpdir()).filter((d) => d.startsWith('speakeasy-shots-chrome-'));

describe('launch', () => {
  it('cleans up its temp profile when Chrome fails to start', async () => {
    const before = profiles().length;
    process.env.CHROME_PATH = '/usr/bin/false';
    try {
      const { launch } = await import('../store/screenshots/cdp.mjs');
      await expect(launch()).rejects.toThrow(/Chrome/);
    } finally {
      delete process.env.CHROME_PATH;
    }
    expect(profiles().length).toBe(before);
  });
});
