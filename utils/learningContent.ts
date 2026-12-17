import type { LearningStep } from '../types';
import type { TranslationKey } from '../services/translations';

/**
 * Where every piece of learning-steps text lives. The app screens and the
 * printable web guide both read from these keys, so the two never drift apart.
 * The words are our own, written from the ideas in our research notes
 * (docs/research/picture-exchange-principles.md); nothing is copied from the book.
 */

export const STEPS: LearningStep[] = [1, 2, 3, 4, 5, 6];

export type StepPart = 'name' | 'goal' | 'do' | 'dont' | 'move_on' | 'check';
const STEP_PARTS: StepPart[] = ['name', 'goal', 'do', 'dont', 'move_on', 'check'];
export const stepKey = (step: LearningStep, part: StepPart): TranslationKey =>
  `learning.step${step}.${part}` as TranslationKey;

export const INTRO_PAGES = [1, 2, 3, 4, 5] as const;
export type IntroPage = typeof INTRO_PAGES[number];
export const introKey = (page: IntroPage, part: 'title' | 'body'): TranslationKey =>
  `learning.intro${page}.${part}` as TranslationKey;

export const HELP_TOPICS = ['help', 'break', 'no', 'wait', 'backup'] as const;
export type HelpTopic = typeof HELP_TOPICS[number];
export const helpKey = (topic: HelpTopic, part: 'title' | 'body'): TranslationKey =>
  `learning.help_${topic}.${part}` as TranslationKey;

const OTHER_KEYS: TranslationKey[] = [
  'modal.settings.speak_on_tap',
  'modal.settings.speak_on_tap_desc',
  'modal.settings.speak_on_tap_note',
  'learning.question',
  'learning.question_yes',
  'learning.question_no',
  'learning.offer_title',
  'learning.offer_body',
  'learning.offer_open',
  'learning.offer_later',
  'learning.badge',
  'learning.step_label',
  'learning.map_title',
  'learning.go_to_step',
  'learning.next_step',
  'learning.check_yes',
  'learning.check_no',
  'learning.not_yet',
  'learning.start',
  'learning.see_all',
  'learning.more_help',
  'learning.share_guide',
  'learning.turn_off',
  'learning.turn_on',
  'learning.skip',
  'learning.next',
  'learning.back',
  'learning.finish',
  'learning.pick_title',
  'learning.picked',
  'learning.search',
  'learning.make_card',
  'learning.pick_favorites',
  'learning.edit_favorites',
  'learning.need_more',
  'learning.save',
  'learning.need_favorites',
  'learning.do_label',
  'learning.dont_label',
  'learning.move_on_label',
  'learning.choices_label',
  'learning.shuffle_label',
  'learning.settings_row',
  'learning.settings_row_desc',
  'guide.title',
  'guide.intro',
  'guide.child',
  'guide.footer_credit',
  'guide.footer_disclaimer',
  'guide.get_app',
];

export const LEARNING_KEYS: TranslationKey[] = [
  ...STEPS.flatMap(s => STEP_PARTS.map(p => stepKey(s, p))),
  ...INTRO_PAGES.flatMap(n => [introKey(n, 'title'), introKey(n, 'body')]),
  ...HELP_TOPICS.flatMap(h => [helpKey(h, 'title'), helpKey(h, 'body')]),
  ...OTHER_KEYS,
];
