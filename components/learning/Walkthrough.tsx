import React, { useEffect, useState } from 'react';
import type { AACItem } from '../../types';
import type { TranslationKey } from '../../services/translations';
import Dialog from '../Dialog';
import FavoritesPicker from './FavoritesPicker';
import { INTRO_PAGES, IntroPage, introKey, STEPS, stepKey } from '../../utils/learningContent';

interface WalkthroughProps {
  isOpen: boolean;
  childName: string;
  /** Cards the parent can pick favorites from. */
  cards: AACItem[];
  initialFavoriteIds: string[];
  /** Open on the favorites page, skipping the intro. */
  startOnFavorites?: boolean;
  /** Changing favorites for a child already in the steps: the button saves, it does not restart. */
  isRepick?: boolean;
  onMakeCard: (picks: string[]) => void;
  onFinish: (favoriteIds: string[]) => void;
  onClose: () => void;
  t: (k: TranslationKey) => string;
}

/** One simple picture per page, from the bundled pictograms. */
const PICTURE: Record<IntroPage, string> = {
  1: '/pictograms/5441.png',
  2: '/pictograms/36914.png',
  3: '/pictograms/5584.png',
  4: '/pictograms/37163.png',
  5: '/pictograms/37826.png',
};

/**
 * The first-time guide: how it works, the parent's part, two promises, the six
 * steps, then picking favorites. A few lines per page, no scrolling, and a way
 * to skip straight to favorites for a parent who already knows this.
 */
const Walkthrough: React.FC<WalkthroughProps> = ({
  isOpen, childName, cards, initialFavoriteIds, startOnFavorites, isRepick, onMakeCard, onFinish, onClose, t,
}) => {
  const last = INTRO_PAGES[INTRO_PAGES.length - 1];
  const [page, setPage] = useState<IntroPage>(startOnFavorites ? last : 1);
  const [picks, setPicks] = useState<string[]>(initialFavoriteIds);

  useEffect(() => {
    if (!isOpen) return;
    setPage(startOnFavorites ? last : 1);
    setPicks(initialFavoriteIds);
    // Reset only when the walkthrough opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;
  const onFavorites = page === last;

  return (
    // Not closed by a tap outside or Escape: a parent dismissed it by accident
    // and had no obvious way back. Close is an explicit link below.
    <Dialog isOpen={isOpen} onClose={onClose} dismissible={false} label={t(introKey(page, 'title'))}
      panelClassName="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
      <div className="p-5 sm:p-6 flex flex-col gap-3 min-h-0 overflow-y-auto">
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {INTRO_PAGES.map(n => <span key={n} className={`h-1.5 rounded-full transition-all ${n === page ? 'w-6 bg-primary' : 'w-1.5 bg-slate-300'}`} />)}
        </div>
        {!onFavorites && <img src={PICTURE[page]} alt="" className="w-20 h-20 mx-auto object-contain" />}
        <h2 className="text-2xl font-extrabold text-slate-800 text-center">{t(introKey(page, 'title'))}</h2>
        {onFavorites ? (
          <>
            <p className="text-slate-700 font-bold text-center">{t('learning.pick_title').replace('{name}', childName)}</p>
            <FavoritesPicker cards={cards} selectedIds={picks} onChange={setPicks} onMakeCard={() => onMakeCard(picks)} t={t} />
          </>
        ) : (
          <p className="text-slate-600 font-medium text-center leading-relaxed">{t(introKey(page, 'body'))}</p>
        )}
        {page === 4 && (
          <ol className="flex flex-col gap-1">
            {STEPS.map(s => (
              <li key={s} className="flex items-center gap-2 text-sm">
                <span className="w-6 h-6 shrink-0 rounded-full bg-primary/10 text-primary font-extrabold flex items-center justify-center">{s}</span>
                <span className="font-bold text-slate-700">{t(stepKey(s, 'name'))}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
        <div className="flex gap-2">
          {page > 1 && (
            <button type="button" onClick={() => setPage((page - 1) as IntroPage)}
              className="flex-1 py-3 rounded-2xl bg-white border-2 border-slate-200 text-slate-700 font-bold">{t('learning.back')}</button>
          )}
          {onFavorites ? (
            <button type="button" disabled={picks.length === 0} onClick={() => onFinish(picks)}
              className="flex-[2] py-3 rounded-2xl bg-primary text-white font-bold shadow-md disabled:opacity-40">{t(isRepick ? 'learning.save' : 'learning.finish')}</button>
          ) : (
            <button type="button" onClick={() => setPage((page + 1) as IntroPage)}
              className="flex-[2] py-3 rounded-2xl bg-primary text-white font-bold shadow-md">{t('learning.next')}</button>
          )}
        </div>
        <div className="flex justify-center gap-6">
          {!onFavorites && (
            <button type="button" onClick={() => setPage(last)} className="py-2 text-slate-500 font-bold text-sm">{t('learning.skip')}</button>
          )}
          <button type="button" onClick={onClose} className="py-2 text-slate-400 font-bold text-sm">{t('common.close')}</button>
        </div>
      </div>
    </Dialog>
  );
};

export default Walkthrough;
