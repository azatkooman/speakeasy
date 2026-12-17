import React, { useEffect, useState } from 'react';
import type { LearningStep } from '../../types';
import type { TranslationKey } from '../../services/translations';
import Dialog from '../Dialog';
import { stepKey } from '../../utils/learningContent';

interface StepStartScreenProps {
  isOpen: boolean;
  /** The step this screen describes. */
  step: LearningStep;
  /** The child's current step. */
  current: LearningStep;
  childName: string;
  speakOnTap: boolean;
  /** Preview or scanning is on, so cards speak anyway. */
  speakNote: boolean;
  onToggleSpeak: (on: boolean) => void;
  onStart: () => void;
  onGoToStep: () => void;
  onNextStep: () => void;
  onSeeAllSteps: () => void;
  onClose: () => void;
  t: (k: TranslationKey) => string;
}

/**
 * One step's guide for the parent: the goal, what to do, what not to do, and
 * when to move on. Short enough to read at a glance and never scroll on a
 * phone. Moving forward asks one honest question; going back never asks.
 */
const StepStartScreen: React.FC<StepStartScreenProps> = ({
  isOpen, step, current, childName, speakOnTap, speakNote, onToggleSpeak,
  onStart, onGoToStep, onNextStep, onSeeAllSteps, onClose, t,
}) => {
  const [phase, setPhase] = useState<'guide' | 'check' | 'notYet'>('guide');
  useEffect(() => { setPhase('guide'); }, [step, isOpen]);

  if (!isOpen) return null;

  const isCurrent = step === current;
  const withName = (k: TranslationKey) => t(k).replace('{name}', childName);

  return (
    <Dialog isOpen={isOpen} onClose={onClose} label={t(stepKey(step, 'name'))}
      panelClassName="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
      <div className="p-5 sm:p-6 flex flex-col gap-3 overflow-y-auto">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">{t('learning.step_label').replace('{n}', String(step))}</p>
        <h2 className="text-2xl font-extrabold text-slate-800 leading-tight">{t(stepKey(step, 'name'))}</h2>
        <p className="text-slate-600 font-medium">{t(stepKey(step, 'goal'))}</p>

        <dl className="flex flex-col gap-2 text-sm">
          <div className="rounded-2xl bg-green-50 border border-green-200 p-3">
            <dt className="font-bold text-green-800">{t('learning.do_label')}</dt>
            <dd className="text-green-900">{t(stepKey(step, 'do'))}</dd>
          </div>
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3">
            <dt className="font-bold text-red-800">{t('learning.dont_label')}</dt>
            <dd className="text-red-900">{t(stepKey(step, 'dont'))}</dd>
          </div>
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3">
            <dt className="font-bold text-sky-800">{t('learning.move_on_label')}</dt>
            <dd className="text-sky-900">{t(stepKey(step, 'move_on'))}</dd>
          </div>
        </dl>

        {step <= 4 && (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-700 text-sm">{t('modal.settings.speak_on_tap')}</p>
              {speakNote && <p className="text-xs text-amber-600 font-medium">{t('modal.settings.speak_on_tap_note')}</p>}
            </div>
            <button type="button" role="switch" aria-checked={speakOnTap} aria-label={t('modal.settings.speak_on_tap')}
              onClick={() => onToggleSpeak(!speakOnTap)}
              className={`relative shrink-0 inline-flex h-9 w-16 items-center rounded-full border-2 border-transparent transition-colors ${speakOnTap ? 'bg-indigo-600' : 'bg-slate-300'}`}>
              <span className={`inline-block h-7 w-7 rounded-full bg-white shadow transition ${speakOnTap ? 'translate-x-7' : 'translate-x-0'}`} />
            </button>
          </div>
        )}

      </div>

      {/* The bottom bar always shows, so the check question and its answers do too. */}
      <div className="p-4 border-t border-slate-100 flex flex-col gap-2">
        {phase === 'check' ? (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex flex-col gap-3">
            <p className="font-bold text-amber-900">{withName(stepKey(step, 'check'))}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setPhase('guide'); onNextStep(); }}
                className="flex-1 py-3 rounded-xl bg-primary text-white font-bold">{t('learning.check_yes')}</button>
              <button type="button" onClick={() => setPhase('notYet')}
                className="flex-1 py-3 rounded-xl bg-white border-2 border-slate-200 text-slate-700 font-bold">{t('learning.check_no')}</button>
            </div>
          </div>
        ) : isCurrent ? (
          <div className="flex gap-2">
            <button type="button" onClick={onStart}
              className="flex-1 py-3 rounded-2xl bg-primary text-white font-bold shadow-md active:scale-95 transition-transform">{t('learning.start')}</button>
            {step < 6 && (
              <button type="button" onClick={() => setPhase('check')}
                className="flex-1 py-3 rounded-2xl bg-white border-2 border-slate-200 text-slate-700 font-bold active:scale-95 transition-transform">{t('learning.next_step')}</button>
            )}
          </div>
        ) : (
          <button type="button" onClick={onGoToStep}
            className="w-full py-3 rounded-2xl bg-primary text-white font-bold shadow-md active:scale-95 transition-transform">{t('learning.go_to_step')}</button>
        )}
        {phase === 'notYet' && <p className="text-slate-600 font-medium text-center text-sm">{t('learning.not_yet')}</p>}
        {phase !== 'check' && <button type="button" onClick={onSeeAllSteps} className="py-2 text-slate-500 font-bold text-sm">{t('learning.see_all')}</button>}
      </div>
    </Dialog>
  );
};

export default StepStartScreen;
