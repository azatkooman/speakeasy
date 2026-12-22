import React from 'react';
import type { LearningStep } from '../../types';
import type { TranslationKey } from '../../services/translations';
import Dialog from '../Dialog';
import { STEPS, stepKey } from '../../utils/learningContent';

interface StepMapProps {
  isOpen: boolean;
  current: LearningStep;
  enabled: boolean;
  onOpenStep: (step: LearningStep) => void;
  onMoreHelp: () => void;
  onShare: () => void;
  onToggleEnabled: () => void;
  onEditFavorites: () => void;
  /** Opens the first-time guide again, to reread how it works. */
  onHowItWorks: () => void;
  onClose: () => void;
  t: (k: TranslationKey) => string;
}

/** All six steps at a glance. Any step can be opened; the way out is always here. */
const StepMap: React.FC<StepMapProps> = ({
  isOpen, current, enabled, onOpenStep, onMoreHelp, onShare, onToggleEnabled, onEditFavorites, onHowItWorks, onClose, t,
}) => {
  if (!isOpen) return null;
  return (
    <Dialog isOpen={isOpen} onClose={onClose} label={t('learning.map_title')}
      panelClassName="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
      <div className="p-5 flex flex-col gap-2 overflow-y-auto">
        <h2 className="text-2xl font-extrabold text-slate-800 mb-1">{t('learning.map_title')}</h2>
        <ol className="flex flex-col gap-2">
          {STEPS.map(s => {
            const isCurrent = enabled && s === current;
            return (
              <li key={s}>
                <button type="button" data-step={s} aria-current={isCurrent ? 'step' : undefined} onClick={() => onOpenStep(s)}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-2xl border-2 transition-colors ${isCurrent ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-extrabold ${isCurrent ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'}`}>{s}</span>
                  <span className="flex flex-col">
                    <span className="font-bold text-slate-800">{t(stepKey(s, 'name'))}</span>
                    <span className="text-xs text-slate-500 font-medium line-clamp-1">{t(stepKey(s, 'goal'))}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={onHowItWorks} className="flex-1 min-w-0 px-3 py-3 rounded-2xl leading-snug bg-primary/10 text-primary font-bold">{t('learning.intro1.title')}</button>
          <button type="button" onClick={onEditFavorites} className="flex-1 min-w-0 px-3 py-3 rounded-2xl leading-snug bg-primary/10 text-primary font-bold">{t('learning.edit_favorites')}</button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onMoreHelp} className="flex-1 min-w-0 px-3 py-3 rounded-2xl leading-snug bg-slate-100 text-slate-700 font-bold">{t('learning.more_help')}</button>
          <button type="button" onClick={onShare} className="flex-1 min-w-0 px-3 py-3 rounded-2xl leading-snug bg-slate-100 text-slate-700 font-bold">{t('learning.share_guide')}</button>
        </div>
        <button type="button" onClick={onToggleEnabled} className={`py-2 font-bold text-sm ${enabled ? 'text-red-600' : 'text-primary'}`}>
          {t(enabled ? 'learning.turn_off' : 'learning.turn_on')}
        </button>
      </div>
    </Dialog>
  );
};

export default StepMap;
