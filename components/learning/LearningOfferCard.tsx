import React from 'react';
import { Sparkles } from 'lucide-react';
import type { TranslationKey } from '../../services/translations';

interface LearningOfferCardProps {
  onOpen: () => void;
  onLater: () => void;
  t: (k: TranslationKey) => string;
}

/**
 * Shown once per child to families who had the app before learning steps
 * existed. It offers; it never changes anything by itself.
 */
const LearningOfferCard: React.FC<LearningOfferCardProps> = ({ onOpen, onLater, t }) => (
  <div role="region" aria-label={t('learning.offer_title')}
    className="fixed left-1/2 -translate-x-1/2 z-[55] w-[min(92vw,26rem)] bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 flex flex-col gap-3"
    style={{ bottom: 'calc(var(--sa-bottom) + 7.5rem)' }}>
    <div className="flex items-start gap-3">
      <span className="shrink-0 p-2 rounded-2xl bg-primary/10 text-primary"><Sparkles size={22} /></span>
      <div>
        <p className="font-extrabold text-slate-800">{t('learning.offer_title')}</p>
        <p className="text-sm text-slate-600 font-medium">{t('learning.offer_body')}</p>
      </div>
    </div>
    <div className="flex gap-2">
      <button type="button" onClick={onOpen} className="flex-[2] py-3 rounded-2xl bg-primary text-white font-bold">{t('learning.offer_open')}</button>
      <button type="button" onClick={onLater} className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold">{t('learning.offer_later')}</button>
    </div>
  </div>
);

export default LearningOfferCard;
