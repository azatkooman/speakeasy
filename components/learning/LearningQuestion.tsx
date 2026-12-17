import React from 'react';
import type { TranslationKey } from '../../services/translations';
import Dialog from '../Dialog';

interface LearningQuestionProps {
  isOpen: boolean;
  childName: string;
  onYes: () => void;
  onNo: () => void;
  t: (k: TranslationKey) => string;
}

/** Asked once, right after a child's profile is made. "No" leaves the app exactly as it was. */
const LearningQuestion: React.FC<LearningQuestionProps> = ({ isOpen, childName, onYes, onNo, t }) => {
  if (!isOpen) return null;
  const question = t('learning.question').replace('{name}', childName);
  return (
    <Dialog isOpen={isOpen} onClose={onNo} label={question}>
      <div className="p-6 flex flex-col gap-5">
        <img src="/pictograms/5441.png" alt="" className="w-24 h-24 mx-auto object-contain" />
        <h2 className="text-2xl font-extrabold text-slate-800 text-center leading-tight">{question}</h2>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={onYes}
            className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-lg shadow-md active:scale-95 transition-transform">{t('learning.question_yes')}</button>
          <button type="button" onClick={onNo}
            className="w-full py-3 rounded-2xl bg-white border-2 border-slate-200 text-slate-700 font-bold active:scale-95 transition-transform">{t('learning.question_no')}</button>
        </div>
      </div>
    </Dialog>
  );
};

export default LearningQuestion;
