// Every store picture size, in one place: the browser window a screen is
// captured in, the finished picture around it, and which shots go in it.
//
// `raw` is the folder for the captures, `out` the folder for finished pictures.
// `className` picks the layout in frame.html. `platform` is the device the app
// believes it runs on: on iPhone and iPad it is called Sparrow (utils/appName.ts).
const PLAY = ['01-board', '02-sentence', '03-rail', '04-own-photo', '05-own-voice', '06-drag', '07-languages'];
// Apple shows the first three in search results, so the core idea goes first.
// Play takes at most 8 pictures, Apple 10.
const APPLE = ['01-board', '02-sentence', '09-learning', '04-own-photo', '05-own-voice', '08-keyboard', '03-rail', '06-drag', '07-languages'];

export const DEVICES = {
  phone: { platform: 'android', shots: PLAY, raw: 'raw', out: [], className: '', window: { width: 412, height: 732, scale: 3 }, picture: { width: 1080, height: 1920 } },
  tablet: { platform: 'android', shots: PLAY, raw: 'raw-tablet', out: ['tablet'], className: 'tablet', window: { width: 1280, height: 720, scale: 1.5, mobile: false }, picture: { width: 1920, height: 1080 } },
  // App Store 6.9 inch iPhone and 13 inch iPad. Apple scales these down for
  // every smaller screen.
  iphone: { platform: 'ios', shots: APPLE, raw: 'raw-iphone', out: ['iphone'], className: 'iphone', window: { width: 440, height: 956, scale: 3 }, picture: { width: 1320, height: 2868 } },
  ipad: { platform: 'ios', shots: APPLE, raw: 'raw-ipad', out: ['ipad'], className: 'ipad', window: { width: 1376, height: 1032, scale: 2, mobile: false }, picture: { width: 2752, height: 2064 } },
};

/** Finished pictures are numbered in the order they go in the store. */
export const pictureName = (device, shot) =>
  DEVICES[device].shots === PLAY ? shot : `${String(APPLE.indexOf(shot) + 1).padStart(2, '0')}-${shot.slice(3)}`;
