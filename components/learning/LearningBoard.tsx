import React from 'react';
import type { AACItem, LearningState, SelectionMode } from '../../types';
import type { TranslationKey } from '../../services/translations';
import type { ScanStop } from '../../utils/useScanner';
import GridCellButton from '../GridCellButton';

interface LearningBoardProps {
  step: 1 | 2 | 3 | 4;
  /** The cards in display order (see useLearningCards). */
  cards: AACItem[];
  /** Step 4 only: shown first. */
  iWant?: AACItem;
  glowId: string | null;
  /** The scanner's focused stop id. */
  litId: string | null;
  onTap: (card: AACItem) => void;
  isEditMode: boolean;
  learning: LearningState;
  /** Every live favorite, for the parent's picker strip in steps 1 and 2. */
  favorites?: AACItem[];
  onUpdate: (patch: Partial<LearningState>) => void;
  onPickFavorites: () => void;
  selectionMode: SelectionMode;
  dwellMs: number;
  t: (k: TranslationKey) => string;
}

interface ScanHandlers {
  onTap: (card: AACItem) => void;
  onSpeak: () => void;
  onBackspace: () => void;
  onClear: () => void;
}

/**
 * What a switch user can reach on the learning screen: the strip controls in
 * step 4 (when there is a sentence), then the cards, as one row.
 */
export const learningScanStops = (
  step: number, cards: AACItem[], iWant: AACItem | undefined, sentenceLength: number, h: ScanHandlers,
): ScanStop[] => {
  const out: ScanStop[] = [];
  let row = 0;
  if (step === 4 && sentenceLength > 0) {
    out.push({ id: 'ctl:speak', row, onSelect: h.onSpeak });
    out.push({ id: 'ctl:backspace', row, onSelect: h.onBackspace });
    out.push({ id: 'ctl:clear', row, onSelect: h.onClear });
    row += 1;
  }
  const all = iWant ? [iWant, ...cards] : cards;
  all.forEach(c => out.push({ id: `learn:${c.id}`, row, onSelect: () => h.onTap(c) }));
  return out;
};

const labelOf = (c: AACItem, t: (k: TranslationKey) => string) =>
  c.labelKey ? t(c.labelKey as TranslationKey) : c.label;

/** Card width by how many share the row: one card is as big as the screen allows. */
const sizeFor = (count: number) =>
  count <= 1 ? 'w-[min(70vw,48vh)]'
  : count === 2 ? 'w-[min(40vw,40vh)]'
  : count <= 4 ? 'w-[min(28vw,30vh)]'
  : 'w-[min(22vw,26vh)]';

/**
 * The child's screen in learning steps 1 to 4. Only the cards: no folders,
 * no side column, no search. It replaces the board area but never touches the
 * board itself.
 */
const LearningBoard: React.FC<LearningBoardProps> = ({
  step, cards, iWant, glowId, litId, onTap, isEditMode, learning, favorites = [],
  onUpdate, onPickFavorites, selectionMode, dwellMs, t,
}) => {
  const shown = iWant ? [iWant, ...cards] : cards;
  const size = sizeFor(shown.length);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center gap-6 p-4"
      style={{ paddingBottom: isEditMode ? 'calc(10rem + var(--sa-bottom))' : 'calc(1rem + var(--sa-bottom))' }}>
      {cards.length === 0 ? (
        isEditMode && (
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <p className="text-slate-600 font-bold text-lg">{t('learning.need_favorites')}</p>
            <button type="button" onClick={onPickFavorites}
              className="px-5 py-3 rounded-2xl bg-primary text-white font-bold shadow-md active:scale-95 transition-transform">
              {t('learning.pick_favorites')}
            </button>
          </div>
        )
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          {shown.map(c => {
            const label = labelOf(c, t);
            const glowing = glowId === c.id;
            // Grows upward from its bottom edge, so on any screen size it can
            // never cover the parent's controls just below it.
            return (
              <div key={c.id} data-part="cell" data-theme-color={c.colorTheme || 'slate'}
                className={`relative aspect-[4/5] ${size} origin-bottom transition-transform duration-300 ${glowing ? 'scale-105 z-10' : ''}`}>
                <GridCellButton
                  onActivate={() => onTap(c)}
                  selectionMode={selectionMode}
                  dwellMs={dwellMs}
                  isScanFocused={litId === `learn:${c.id}`}
                  ariaLabel={label}
                  dataPart="card-surface"
                  className={`absolute inset-0 rounded-3xl bg-white flex flex-col items-center overflow-hidden border-2 border-slate-300 shadow-[0_4px_0_0] shadow-slate-400 transition-all duration-300 ${glowing ? 'ring-8 ring-amber-300/80' : ''}`}
                >
                  <div data-part="card-art" className="w-full flex-1 p-3 flex items-center justify-center bg-white min-h-0">
                    <img src={c.imageUrl} alt="" className={`w-full h-full pointer-events-none ${c.imageFit === 'contain' ? 'object-contain' : 'object-cover rounded-xl'}`} />
                  </div>
                  <div data-part="card-label" className="w-full py-2 sm:py-3 flex items-center justify-center border-t-2 border-slate-300 bg-slate-50 px-1 shrink-0">
                    <span className="font-bold text-center text-base sm:text-2xl text-slate-900 line-clamp-2">{label}</span>
                  </div>
                </GridCellButton>
              </div>
            );
          })}
        </div>
      )}

      {/* Parent-only controls. The child never changes what is shown. */}
      {isEditMode && step <= 2 && favorites.length > 1 && (
        <div className="flex flex-wrap justify-center gap-2">
          {favorites.map(f => {
            const pressed = (learning.shownId ?? favorites[0]?.id) === f.id;
            return (
              <button key={f.id} type="button" aria-label={labelOf(f, t)} aria-pressed={pressed}
                onClick={() => onUpdate({ shownId: f.id })}
                className={`w-16 h-16 rounded-2xl bg-white border-2 p-1 ${pressed ? 'border-primary ring-4 ring-primary/30' : 'border-slate-200'}`}>
                <img src={f.imageUrl} alt="" className="w-full h-full object-contain pointer-events-none" />
              </button>
            );
          })}
        </div>
      )}

      {isEditMode && step === 3 && cards.length > 0 && cards.length < learning.choiceCount && (
        <div className="flex flex-col items-center gap-2 text-center max-w-sm">
          <p className="text-slate-600 font-bold">{t('learning.need_more').replace(/\{n\}/g, String(learning.choiceCount))}</p>
          <button type="button" onClick={onPickFavorites}
            className="px-4 py-2 rounded-2xl bg-primary text-white font-bold shadow-md active:scale-95 transition-transform">
            {t('learning.pick_favorites')}
          </button>
        </div>
      )}

      {isEditMode && step === 3 && (
        <div className="flex flex-col items-center gap-3 bg-white/80 rounded-2xl p-3 border border-slate-200">
          <div role="group" aria-label={t('learning.choices_label')} className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-500 mr-1">{t('learning.choices_label')}</span>
            {([2, 3, 4, 5] as const).map(n => (
              <button key={n} type="button" aria-pressed={learning.choiceCount === n}
                onClick={() => onUpdate({ choiceCount: n })}
                className={`w-11 h-11 rounded-xl font-bold border-2 ${learning.choiceCount === n ? 'bg-primary text-white border-primary' : 'bg-white text-slate-700 border-slate-200'}`}>
                {n}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-slate-500">{t('learning.shuffle_label')}</span>
            <button type="button" role="switch" aria-checked={learning.shuffle} aria-label={t('learning.shuffle_label')}
              onClick={() => onUpdate({ shuffle: !learning.shuffle })}
              className={`relative inline-flex h-9 w-16 items-center rounded-full border-2 border-transparent transition-colors ${learning.shuffle ? 'bg-indigo-600' : 'bg-slate-300'}`}>
              <span className={`inline-block h-7 w-7 rounded-full bg-white shadow transition ${learning.shuffle ? 'translate-x-7' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningBoard;
