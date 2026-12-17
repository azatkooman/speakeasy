
export type ColorTheme = 'yellow' | 'green' | 'blue' | 'pink' | 'orange' | 'purple' | 'red' | 'teal' | 'slate';

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  colorTheme: ColorTheme;
  createdAt: number;
  settings?: AppSettings;
}

export interface Board {
  id: string;
  profileId: string; // Associated Profile
  label: string;
  createdAt: number;
  /**
   * Fixed grid dimensions. NOT responsive: the column count used to come from
   * Tailwind breakpoints, so every word changed position when the tablet was
   * rotated or the window resized, destroying the motor memory a child builds
   * up. Cells scale; the grid does not reflow.
   */
  gridRows: number;
  gridCols: number;
  /**
   * Show the side column (core-word rail) on this board. Missing means shown,
   * so boards saved before the setting existed look the same. Hiding it only
   * hides it: the side cards keep their isCore flag and slot, so turning it
   * back on puts every word where it was.
   */
  showRail?: boolean;
}

export interface Category {
  id: string;
  profileId: string; // Associated Profile
  boardId: string; // Associated Board
  label: string;
  labelKey?: string; // For localization of default folders
  colorTheme: ColorTheme;
  parentId?: string; // If undefined or 'root', it's a top-level folder
  icon?: string; // Key from ICON_MAP
  /**
   * Absolute cell index within the parent folder's grid. Cards and folders
   * share one slot space, so each occupies a specific cell and nothing ever
   * reflows. Replaces `order`, which was compacted — hiding the third of
   * twelve items shifted the other nine.
   */
  slot?: number;
  order?: number; // legacy, read only by the v6 -> v7 migration
}

export interface AACItem {
  id: string;
  profileId: string; // Associated Profile
  boardId: string; // Associated Board
  label: string;
  labelKey?: string; // For localization of default cards
  imageUrl: string; // Base64 or Blob URL
  imageFit?: 'cover' | 'contain'; // 'cover' for photos (no strips), 'contain' for symbols (no crop)
  audioUrl?: string; // Base64 or Blob URL
  textToSpeak?: string; // Custom TTS text (optional)
  category: string; // References Category.id (Folder ID)
  colorTheme?: ColorTheme; // Optional override for Fitzgerald key color
  isVisible?: boolean; // If false, hidden in Child Mode
  linkedBoardId?: string; // If present, clicking this item switches to this board
  createdAt: number;
  /** Absolute cell index. See Category.slot. */
  slot?: number;
  order?: number; // legacy, read only by the v6 -> v7 migration
  /**
   * Pinned to the persistent core-word rail. Core items are board-scoped and
   * ignore `category`, so they stay on screen in every folder. Around 80% of
   * what anyone says is core vocabulary, and it used to disappear the moment a
   * child opened a folder.
   */
  isCore?: boolean;
  /**
   * Alternative wordings for this card — "wants", "wanted", "wanting" for a
   * card labelled "want". Tapping the grammar badge on the card offers them,
   * and the chosen one goes into the sentence in place of the base label.
   *
   * A plain list of strings rather than named grammatical slots (3rd person,
   * past, progressive...) on purpose. Those slots are English-shaped, and this
   * app ships in four languages: Russian verb aspect, French agreement and
   * Spanish person endings do not map onto the same handful of boxes. A list
   * the parent fills in makes no claim about anyone's grammar.
   *
   * Nothing is auto-generated for the same reason. "want" to "wanted" is a
   * rule; "go" to "went" is not, and neither is anything in the other three
   * languages.
   */
  forms?: string[];
}

export interface SavedSentence {
  id: string;
  items: AACItem[];
  createdAt: number;
}

export type AppLanguage = 'en' | 'ru' | 'fr' | 'es' | 'de';

export type GridSize = 'small' | 'medium' | 'large';

export type Shell = 'youngLearner' | 'neutral';

export interface AppSettings {
  voicePitch: number;
  voiceRate: number;
  /**
   * Remembered grid-density preference. The authoritative dimensions live on
   * the Board (gridRows/gridCols) — this is what the Settings control shows as
   * selected, and changing it writes the mapped dimensions to the board.
   */
  gridColumns: GridSize;
  language: AppLanguage;
  /**
   * BCP 47 tag for speech, when the voice should not follow the interface
   * language. Undefined means "follow the interface", which is what almost
   * everyone wants; a German or Kazakh family needs the two to come apart.
   */
  speechVoiceLang?: string;
  maxSentenceLength: number; // 0 = unlimited, 1-5 = limit
  autoClearSentence: boolean;
  /**
   * Return to the home board after a fringe word is chosen, so the child
   * always re-orients from the same place. Off by default: it is genuinely
   * helpful for some children and disorienting for others.
   */
  returnHomeAfterSelect?: boolean;
  /**
   * Visual shell. AAC users keep a system for years — a child who starts at
   * five is using it at fifteen — so the playful look is a choice, not a
   * given. Same grid, same positions, same colours either way.
   */
  shell?: Shell;

  /**
   * How a press turns into a selection.
   * - 'release' (default): activates on lift, and only if the finger is still
   *   on the cell, so sliding off cancels. This is native click behaviour.
   * - 'press': activates the instant contact is made. Fastest, but a brushed
   *   hand selects.
   * - 'dwell': the cell must be held for dwellMs before it activates, which
   *   filters out tremor and involuntary contact.
   */
  selectionMode?: SelectionMode;
  /** Hold duration for selectionMode 'dwell'. */
  dwellMs?: number;
  /**
   * Two-stage selection. The first activation speaks the word without adding
   * it to the sentence; a second activation on the same cell commits it.
   * Essential for auditory scanning and for users who cannot see the symbol.
   */
  auditoryPreview?: boolean;
  /**
   * Switch scanning. A highlight walks the board and a switch selects what it
   * lands on. External AAC switches present as HID keyboards, so the switch
   * arrives as a keypress.
   */
  scan?: ScanSettings;

  /**
   * Whether tapping a card speaks it. Missing means on, so every child who
   * had the app before this setting sounds the same. Off is for children
   * learning to bring a picture to a person: if the tablet answers, there is
   * no reason to go to anyone. Auditory preview and scanning still speak,
   * because those users need sound to choose. The play button always speaks.
   */
  speakOnTap?: boolean;
  /** Guided learning steps for this child. Missing means off. */
  learning?: LearningState;
  /**
   * The parent has answered the learning steps question or offer card for
   * this child, so it is not shown again.
   */
  learningOffered?: boolean;
}

export type LearningStep = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Where a child is in the six learning steps. It sits on top of the child's
 * normal board and never changes it: turning it off leaves the board exactly
 * as it was, and keeps the step and favorites for when it is turned back on.
 */
export interface LearningState {
  enabled: boolean;
  step: LearningStep;
  /** The child's favorite things: up to 5 card ids from their library. */
  favoriteIds: string[];
  /** The favorite shown in steps 1 and 2. Missing means the first one. */
  shownId?: string;
  /** How many cards step 3 offers. */
  choiceCount: 2 | 3 | 4 | 5;
  /** Step 3 moves the cards around after each choice. */
  shuffle: boolean;
}

export type SelectionMode = 'release' | 'press' | 'dwell';

export type ScanMode = 'off' | 'linear' | 'rowColumn';

export interface ScanSettings {
  mode: ScanMode;
  /** Milliseconds each step is highlighted before advancing. */
  rateMs: number;
  /**
   * Automatic scanning advances on a timer and the switch selects.
   * Step scanning does not advance on its own: one switch moves, the other
   * selects. Users who cannot time a press against a moving highlight need
   * step mode.
   */
  auto: boolean;
}

/**
 * One search match, with the location a parent needs in order to act on it.
 * `path` is the folder chain from the root (empty means the root itself, or a
 * core card, which lives on the rail in every folder and so has no one home).
 * `openFolderId` is the folder to navigate to when the hit is chosen.
 */
export interface SearchHit {
  id: string;
  type: 'card' | 'folder';
  label: string;
  imageUrl?: string;
  isCore: boolean;
  /** A side-column card on a board whose side column is hidden. */
  railHidden?: boolean;
  path: string[];
  openFolderId: string;
}
