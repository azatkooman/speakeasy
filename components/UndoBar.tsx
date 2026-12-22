import React, { useEffect } from 'react';
import { Undo2 } from 'lucide-react';
import { TranslationKey } from '../services/translations';

/** Long enough to notice, read, and reach the button. */
export const UNDO_MS = 8000;

interface UndoBarProps {
  /** What just happened, e.g. "Potato → Food". */
  text: string;
  onUndo: () => void;
  onDismiss: () => void;
  t: (key: TranslationKey) => string;
}

/** A short message with a way back. Give it a new `key` for each new action. */
const UndoBar: React.FC<UndoBarProps> = ({ text, onUndo, onDismiss, t }) => {
  const dismiss = React.useRef(onDismiss);
  useEffect(() => { dismiss.current = onDismiss; });
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss.current(), UNDO_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    // Sits above parent mode's bottom bar and its raised + button.
    <div className="fixed inset-x-0 z-[60] flex justify-center px-4 pointer-events-none"
      style={{ bottom: 'calc(var(--sa-bottom) + 9rem)' }}>
      <div data-undo-bar role="status"
        className="pointer-events-auto max-w-full flex items-center gap-3 bg-slate-900 text-white rounded-2xl shadow-xl pl-4 pr-2 py-2">
        <span className="font-semibold min-w-0 break-words">{text}</span>
        <button type="button" onClick={onUndo}
          className="shrink-0 min-h-[44px] px-4 rounded-xl bg-white/15 font-bold flex items-center gap-2 active:scale-95 transition-transform">
          <Undo2 size={18} />
          {t('common.undo')}
        </button>
      </div>
    </div>
  );
};

export default UndoBar;
