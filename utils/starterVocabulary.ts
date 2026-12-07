import { AppLanguage } from '../types';

/**
 * The starter vocabulary a new board is seeded with.
 *
 * ── Why this file exists, and what it is not ──────────────────────────────────
 *
 * This is clinical content sitting in a code file. It is a defensible starting
 * point, not a finished vocabulary, and it is deliberately kept in one place so
 * a speech and language therapist can revise every word without touching any
 * code around it.
 *
 * The word set is not invented. It is drawn from the published consensus on
 * core vocabulary — the small, mostly non-noun set that accounts for the large
 * majority of what anyone says, and which converges strongly across the usual
 * sources (Banajee, DiCarlo & Stricklin 2003 on toddler core; the ~36-word
 * universal core used by Project Core; Fried-Oken & More). Where those lists
 * agree, that agreement is what is seeded here. The fringe words per folder are
 * ordinary high-frequency items for a young child's day and carry no such
 * pedigree; they are the part most worth an SLP replacing first.
 *
 * ── The property that must not be broken ──────────────────────────────────────
 *
 * `id` is the stable identity and `vocab.<id>` is the translation key. Position
 * comes from the order in these arrays, and neither depends on language. That
 * is what lets a board switch between English, Russian, French, Spanish and
 * German and re-label every cell *in place* — the same word stays under the same finger.
 * A bilingual child, or one moving between home and school languages, keeps
 * their motor plan. Reorder these arrays and you move cards for existing users;
 * add to the end instead.
 *
 * ── Translations ──────────────────────────────────────────────────────────────
 *
 * Single words, in the register a child would use, not literal dictionary
 * glosses. Three known compromises a native-speaking SLP should settle:
 *
 *  - Verbs are infinitives in ru/fr/es/de, which is the common AAC convention but
 *    reads less naturally than a first-person or imperative form would.
 *  - Adjectives are masculine singular in ru/fr/es. A girl's board says
 *    `счастливый`, not `счастливая`. The word-forms feature on each card is
 *    where that gets fixed per child.
 *  - `mañana` is both "tomorrow" and "morning" in Spanish, so morning is
 *    `por la mañana` to keep the two cells distinct. German has the same
 *    clash (`morgen` / `Morgen`), so morning is `morgens`.
 */

export interface VocabEntry {
  /** Stable identity. Also the translation key suffix. Never change or reuse. */
  id: string;
  /** ARASAAC pictogram id. Bundled at build time by scripts/fetch-pictograms.mjs. */
  arasaac: number;
  /** Fitzgerald colour. Omitted inside a folder, where the folder's colour applies. */
  color?: string;
  labels: Record<AppLanguage, string>;
}

const e = (
  id: string,
  arasaac: number,
  en: string, ru: string, fr: string, es: string, de: string,
  color?: string,
): VocabEntry => ({ id, arasaac, color, labels: { en, ru, fr, es, de } });

/**
 * The core rail: on screen in every folder. These are the words a child needs
 * most often and should never have to navigate to. Around 80% of what anyone
 * says comes from a set this size, which is the whole argument for the rail.
 */
export const CORE_RAIL: VocabEntry[] = [
  e('i_want', 5441, 'I want',      'Я хочу',      'Je veux',      'Quiero', 'Ich möchte',       'green'),
  e('more', 5508, 'more',        'ещё',         'encore',       'más', 'mehr',          'blue'),
  e('help', 32648, 'help',        'помоги',      'aide',         'ayuda', 'Hilfe',        'green'),
  e('like', 37826, 'I like',      'нравится',    "J'aime",       'Me gusta', 'Ich mag',     'green'),
  e('dont_like', 37825, "I don't like",'не нравится', "J'aime pas",   'No me gusta', 'Ich mag nicht',  'red'),
  e('finished', 28429, 'finished',    'всё',         'fini',         'terminado', 'fertig',    'blue'),
  e('again', 37163, 'again',       'ещё раз',     'encore une fois',     'otra vez', 'nochmal',     'blue'),
  e('yes', 5584, 'Yes',         'Да',          'Oui',          'Sí', 'Ja',           'green'),
  e('no', 5526, 'No',          'Нет',         'Non',          'No', 'Nein',           'red'),
  e('stop', 7196, 'Stop',        'Стоп',        'Arrête',       'Para', 'Stopp',         'red'),
];

/** Folder contents, keyed by the folder ids in DEFAULT_CATEGORIES_TEMPLATE. */
export const FOLDER_VOCAB: Record<string, VocabEntry[]> = {
  PEOPLE: [
    e('i', 6632, 'I',        'я',        'je',          'yo', 'ich'),
    e('you', 6625, 'you',      'ты',       'tu',          'tú', 'du'),
    e('we', 7185, 'we',       'мы',       'nous',        'nosotros', 'wir'),
    e('mum', 2458, 'mum',      'мама',     'maman',       'mamá', 'Mama'),
    e('dad', 2497, 'dad',      'папа',     'papa',        'papá', 'Papa'),
    e('baby', 6060, 'baby',     'малыш',    'bébé',        'bebé', 'Baby'),
    e('friend', 25790, 'friend',   'друг',     'ami',         'amigo', 'Freund'),
    e('teacher', 6556, 'teacher',  'учитель',  'enseignant',  'profesor', 'Lehrer'),
    e('boy', 7176, 'boy',      'мальчик',  'garçon',      'niño', 'Junge'),
    e('girl', 27509, 'girl',     'девочка',  'fille',       'niña', 'Mädchen'),
  ],
  VERB: [
    e('go', 8142, 'go',       'идти',     'aller',       'ir', 'gehen'),
    e('come', 32669, 'come',     'прийти',   'venir',       'venir', 'kommen'),
    e('eat', 6456, 'eat',      'есть',     'manger',      'comer', 'essen'),
    e('drink', 6061, 'drink',    'пить',     'boire',       'beber', 'trinken'),
    e('play', 23392, 'play',     'играть',   'jouer',       'jugar', 'spielen'),
    e('look', 6564, 'look',     'смотреть', 'regarder',    'mirar', 'schauen'),
    e('open', 24825, 'open',     'открыть',  'ouvrir',      'abrir', 'aufmachen'),
    e('give', 28431, 'give',     'дать',     'donner',      'dar', 'geben'),
    e('make', 32751, 'make',     'делать',   'faire',       'hacer', 'machen'),
    e('sleep', 6479, 'sleep',    'спать',    'dormir',      'dormir', 'schlafen'),
  ],
  NOUN: [
    e('toy', 9813, 'toy',      'игрушка',  'jouet',       'juguete', 'Spielzeug'),
    e('ball', 3241, 'ball',     'мяч',      'ballon',      'pelota', 'Ball'),
    e('book', 25191, 'book',     'книга',    'livre',       'libro', 'Buch'),
    e('car', 2339, 'car',      'машина',   'voiture',     'coche', 'Auto'),
    e('phone', 26479, 'phone',    'телефон',  'téléphone',   'teléfono', 'Telefon'),
    e('shoes', 2775, 'shoes',    'обувь',    'chaussures',  'zapatos', 'Schuhe'),
    e('bed', 25900, 'bed',      'кровать',  'lit',         'cama', 'Bett'),
    e('chair', 3155, 'chair',    'стул',     'chaise',      'silla', 'Stuhl'),
    e('tv', 25498, 'TV',       'телевизор','télé',        'televisión', 'Fernseher'),
    e('bag', 23849, 'bag',      'сумка',    'sac',         'bolsa', 'Tasche'),
  ],
  ADJECTIVE: [
    e('big', 4658, 'big',      'большой',  'grand',       'grande', 'groß'),
    e('little', 4716, 'little',   'маленький','petit',       'pequeño', 'klein'),
    e('hot', 2300, 'hot',      'горячий',  'chaud',       'caliente', 'heiß'),
    e('cold', 4652, 'cold',     'холодный', 'froid',       'frío', 'kalt'),
    e('good', 4581, 'good',     'хороший',  'bon',         'bueno', 'gut'),
    e('bad', 5504, 'bad',      'плохой',   'mauvais',     'malo', 'schlecht'),
    e('happy', 35533, 'happy',    'счастливый','content',    'contento', 'froh'),
    e('sad', 35545, 'sad',      'грустный', 'triste',      'triste', 'traurig'),
    e('tired', 35537, 'tired',    'усталый',  'fatigué',     'cansado', 'müde'),
    e('hurt', 30620, 'it hurts', 'больно',   'mal',         'duele', 'tut weh'),
  ],
  SOCIAL: [
    e('hello', 6522, 'hello',      'привет',        'bonjour',        'hola', 'hallo'),
    e('goodbye', 6028, 'goodbye',    'пока',          'au revoir',      'adiós', 'tschüss'),
    e('please', 8195, 'please',     'пожалуйста',    "s'il te plaît",  'por favor', 'bitte'),
    e('thanks', 8129, 'thank you',  'спасибо',       'merci',          'gracias', 'danke'),
    e('sorry', 11625, 'sorry',      'извини',        'pardon',         'perdón', 'Entschuldigung'),
    e('my_turn', 7158, 'my turn',    'моя очередь',   'à moi',          'me toca', 'ich bin dran'),
    e('your_turn', 6006, 'your turn',  'твоя очередь',  'à toi',          'te toca', 'du bist dran'),
    e('love_you', 11519, 'I love you', 'я тебя люблю',  "je t'aime",      'te quiero', 'ich hab dich lieb'),
    e('funny', 24733, 'funny',      'смешно',        'drôle',          'divertido', 'lustig'),
    e('what', 22620, 'what?',      'что?',          'quoi ?',         '¿qué?', 'was?'),
  ],
  PLACES: [
    e('home', 6964, 'home',     'дом',      'maison',      'casa', 'Zuhause'),
    e('school', 32446, 'school',   'школа',    'école',       'escuela', 'Schule'),
    e('outside', 5475, 'outside',  'на улице', 'dehors',      'fuera', 'draußen'),
    e('inside', 5439, 'inside',   'внутри',   'dedans',      'dentro', 'drinnen'),
    e('toilet', 5921, 'toilet',   'туалет',   'toilettes',   'baño', 'Toilette'),
    e('park', 2859, 'park',     'парк',     'parc',        'parque', 'Park'),
    e('shop', 35695, 'shop',     'магазин',  'magasin',     'tienda', 'Laden'),
    e('bedroom', 5988, 'bedroom',  'спальня',  'chambre',     'dormitorio', 'Schlafzimmer'),
    e('kitchen', 33070, 'kitchen',  'кухня',    'cuisine',     'cocina', 'Küche'),
    e('garden', 2974, 'garden',   'сад',      'jardin',      'jardín', 'Garten'),
  ],
  FOOD: [
    e('water', 32464, 'water',     'вода',      'eau',        'agua', 'Wasser'),
    e('milk', 2445, 'milk',      'молоко',    'lait',       'leche', 'Milch'),
    e('juice', 11461, 'juice',     'сок',       'jus',        'zumo', 'Saft'),
    e('apple', 2462, 'apple',     'яблоко',    'pomme',      'manzana', 'Apfel'),
    e('banana', 2530, 'banana',    'банан',     'banane',     'plátano', 'Banane'),
    e('bread', 2494, 'bread',     'хлеб',      'pain',       'pan', 'Brot'),
    e('biscuit', 8312, 'biscuit',   'печенье',   'biscuit',    'galleta', 'Keks'),
    e('cheese', 2541, 'cheese',    'сыр',       'fromage',    'queso', 'Käse'),
    e('pasta', 8652, 'pasta',     'макароны',  'pâtes',      'pasta', 'Nudeln'),
    e('ice_cream', 3348, 'ice cream', 'мороженое', 'glace',      'helado', 'Eis'),
  ],
  TIME: [
    e('now', 32747, 'now',      'сейчас',   'maintenant',  'ahora', 'jetzt'),
    e('later', 13080, 'later',    'потом',    'plus tard',   'luego', 'später'),
    e('today', 7131, 'today',    'сегодня',  "aujourd'hui", 'hoy', 'heute'),
    e('tomorrow', 38278, 'tomorrow', 'завтра',   'demain',      'mañana', 'morgen'),
    e('morning', 25704, 'morning',  'утро',     'matin',       'por la mañana', 'morgens'),
    e('night', 26997, 'night',    'ночь',     'nuit',        'noche', 'Nacht'),
    e('wait', 36914, 'wait',     'ждать',    'attendre',    'esperar', 'warten'),
    e('soon', 22633, 'soon',     'скоро',    'bientôt',     'pronto', 'bald'),
    e('before', 32745, 'before',   'до',       'avant',       'antes', 'vorher'),
    e('after', 7818, 'after',    'после',    'après',       'después', 'nachher'),
  ],
};

/** Every entry, rail and folders alike. */
export const ALL_VOCAB: VocabEntry[] = [
  ...CORE_RAIL,
  ...Object.values(FOLDER_VOCAB).flat(),
];

/** `vocab.<id>` → label, for the language asked for. Used by getTranslation. */
export const vocabLabel = (key: string, lang: AppLanguage): string | undefined => {
  const id = key.startsWith('vocab.') ? key.slice('vocab.'.length) : undefined;
  if (!id) return undefined;
  const entry = ALL_VOCAB.find(v => v.id === id);
  return entry?.labels[lang] ?? entry?.labels.en;
};

/**
 * How the voice should read a starter word, where the written word misleads it.
 *
 * The card keeps the correct spelling; only what is handed to the voice
 * changes. This is the same trick a parent uses in a card's pronunciation
 * field, built in so a new board sounds right without anyone finding it.
 *
 * Keyed by the board's language, because the label is in that language. Each
 * entry was checked by ear by a native speaker on a real phone; do not add one
 * on a guess, since a respelling that fixes one voice can break another.
 */
const SPOKEN_FORM: Partial<Record<AppLanguage, Record<string, string>>> = {
  de: {
    // Android's German voice says "Papa" with a long first a. A native speaker
    // found that the double p gives the short a everyday speech uses.
    dad: 'Pappa',
  },
};

/** The text to hand the voice for a starter word, or undefined to read the label. */
export const vocabSpokenForm = (key: string, lang: AppLanguage): string | undefined => {
  const id = key.startsWith('vocab.') ? key.slice('vocab.'.length) : undefined;
  if (!id) return undefined;
  return SPOKEN_FORM[lang]?.[id];
};
