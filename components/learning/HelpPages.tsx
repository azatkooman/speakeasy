import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import type { TranslationKey } from '../../services/translations';
import Dialog from '../Dialog';
import { HELP_TOPICS, HelpTopic, helpKey } from '../../utils/learningContent';

interface HelpPagesProps {
  isOpen: boolean;
  onClose: () => void;
  t: (k: TranslationKey) => string;
}

/** Short tips for the words every child needs: help, break, no, wait. One at a time, so nothing scrolls. */
const HelpPages: React.FC<HelpPagesProps> = ({ isOpen, onClose, t }) => {
  const [topic, setTopic] = useState<HelpTopic | null>(null);
  if (!isOpen) return null;
  const close = () => { setTopic(null); onClose(); };

  return (
    <Dialog isOpen={isOpen} onClose={close} label={t('learning.more_help')}
      panelClassName="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
      <div className="p-5 flex flex-col gap-3 overflow-y-auto">
        {topic ? (
          <>
            <button type="button" onClick={() => setTopic(null)} className="self-start flex items-center gap-1 text-slate-500 font-bold text-sm">
              <ChevronLeft size={18} /> {t('learning.back')}
            </button>
            <h2 className="text-2xl font-extrabold text-slate-800">{t(helpKey(topic, 'title'))}</h2>
            <p className="text-slate-700 font-medium leading-relaxed">{t(helpKey(topic, 'body'))}</p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-extrabold text-slate-800 mb-1">{t('learning.more_help')}</h2>
            {HELP_TOPICS.map(h => (
              <button key={h} type="button" onClick={() => setTopic(h)}
                className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-slate-300 font-bold text-slate-800">
                {t(helpKey(h, 'title'))}
              </button>
            ))}
          </>
        )}
      </div>
      <div className="p-4 border-t border-slate-100">
        <button type="button" onClick={close} className="w-full py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold">{t('common.close')}</button>
      </div>
    </Dialog>
  );
};

export default HelpPages;
