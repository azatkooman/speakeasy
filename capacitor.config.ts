import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.azatkooman.speakeasy',
  appName: 'SpeakEasy AAC',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      // App.tsx hides the start screen as soon as the boards are loaded. This is
      // only the limit for when that never happens, so a start-up error is not
      // hidden behind it for ever. The default, half a second, ran out before the
      // app was ready and left a white screen.
      launchShowDuration: 10000,
    },
  },
};

export default config;
