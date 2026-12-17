import React, { useMemo, useState } from 'react';
import { Plus, Check } from 'lucide-react';
import type { AACItem } from '../../types';
import type { TranslationKey } from '../../services/translations';
import { MAX_FAVORITES } from '../../utils/learning';

interface FavoritesPickerProps {
  cards: AACItem[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  onMakeCard: () => void;
  t: (k: TranslationKey) => string;
}

/** Pick the child's 1 to 5 favorite things from cards they already have. */
const FavoritesPicker: React.FC<FavoritesPickerProps> = ({ cards, selectedIds, onChange, onMakeCard, t }) => {
  const [query, setQuery] = useState('');
  const labelOf = (c: AACItem) => (c.labelKey ? t(c.labelKey as TranslationKey) : c.label);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? cards.filter(c => labelOf(c).toLowerCase().includes(q)) : cards;
    // labelOf only depends on t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, query, t]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter(x => x !== id));
    else if (selectedIds.length < MAX_FAVORITES) onChange([...selectedIds, id]);
  };

  return (
    <div className="flex flex-col gap-3 min-h-0">
      <div className="flex gap-2">
        <input type="search" aria-label={t('learning.search')} placeholder={t('learning.search')} value={query}
          onChange={e => setQuery(e.target.value)}
          className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border-2 border-slate-200 font-bold text-slate-700 focus:border-primary focus:outline-none" />
        <button type="button" onClick={onMakeCard} aria-label={t('learning.make_card')}
          className="shrink-0 min-h-[44px] px-3 rounded-xl bg-slate-100 text-slate-700 font-bold flex items-center gap-1">
          <Plus size={18} /><span className="hidden sm:inline">{t('learning.make_card')}</span>
        </button>
      </div>
      <p className="text-sm font-bold text-slate-500">{t('learning.picked').replace('{n}', String(selectedIds.length))}</p>
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 overflow-y-auto max-h-[40vh] p-1">
        {shown.map(c => {
          const picked = selectedIds.includes(c.id);
          return (
            <button key={c.id} type="button" aria-label={labelOf(c)} aria-pressed={picked} onClick={() => toggle(c.id)}
              className={`relative aspect-square rounded-2xl bg-white border-2 p-1 flex flex-col items-center ${picked ? 'border-primary ring-4 ring-primary/30' : 'border-slate-200'}`}>
              <img src={c.imageUrl} alt="" className="w-full flex-1 min-h-0 object-contain pointer-events-none" />
              <span className="text-[10px] sm:text-xs font-bold text-slate-700 line-clamp-1">{labelOf(c)}</span>
              {picked && <span className="absolute top-1 right-1 bg-primary text-white rounded-full p-0.5"><Check size={12} strokeWidth={3} /></span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FavoritesPicker;
