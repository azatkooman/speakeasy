import { Capacitor } from '@capacitor/core';

/**
 * The app is being renamed, one store at a time: Sparrow on iPhone and iPad,
 * still SpeakEasy on Android and the web until those change too. This is the
 * one place that decides, so changing Android is one line here.
 *
 * Only what people read goes through this. The database name, the app id and
 * the backup mark still say "speakeasy" and always will: a device finds a
 * family's boards by them (see tests/app-name.test.tsx).
 */
export const isSparrow = (): boolean => Capacitor.getPlatform?.() === 'ios';

export const appName = (): string => (isSparrow() ? 'Sparrow' : 'SpeakEasy');
