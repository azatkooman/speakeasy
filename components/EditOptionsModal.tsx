
import React from 'react';
import { X, Pencil, FolderInput, Trash2, Image as ImageIcon, Folder, ArrowLeft, ArrowRight, ArrowUp, ArrowDown } from 'lucide-react';
import { AACItem, Category } from '../types.ts';
import { TranslationKey } from '../services/translations.ts';
import Dialog from './Dialog.tsx';

interface EditOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: AACItem | Category | null;
  type: 'card' | 'folder';
  onEdit: () => void;
  onMove: () => void;
  onDelete: () => void;
  /**
   * Moving within the same folder. Lives here as well as on the cell because a
   * phone hides the inline arrows (they do not fit beside the edit gear on a
   * narrow card), and without this a phone had no way to reorder at all.
   * `axis` follows how the items run: a row in the grid, a column on the rail.
   */
  reorder?: {
    axis: 'row' | 'column';
    canBack: boolean;
    canForward: boolean;
    onBack: () => void;
    onForward: () => void;
  };
  t: (key: TranslationKey) => string;
}

const EditOptionsModal: React.FC<EditOptionsModalProps> = ({ 
  isOpen, 
  onClose, 
  item, 
  type,
  onEdit, 
  onMove, 
  onDelete,
  reorder,
  t 
}) => {

  const displayLabel = !item ? '' : ((item as any).labelKey ? t((item as any).labelKey) : item.label);

  // Children of <Dialog> are evaluated before they are passed to it, so a

  // closed dialog must not render at all — its body reads state that only

  // exists while it is open.
  if (!(isOpen && !!item)) return null;


  return (
    <Dialog
      isOpen={isOpen && !!item}
      onClose={onClose}
      label={type === 'card' ? t('modal.create.title_edit') : t('folder.edit')}
      scrimClassName="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200"
      panelClassName="bg-white w-full max-w-sm sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-10 duration-200 border-t-4 sm:border-4 border-white"
      panelStyle={{ paddingBottom: 'calc(var(--sa-bottom) + 1.5rem)' }}
    >
        
        {/* Header with Preview */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center gap-4">
             <div className="w-12 h-12 rounded-xl bg-white border-2 border-slate-200 shadow-sm overflow-hidden flex-shrink-0 flex items-center justify-center">
                 {type === 'card' ? (
                     <img src={(item as AACItem).imageUrl} className="w-full h-full object-cover" alt="" />
                 ) : (
                     <Folder size={24} className="text-slate-400" />
                 )}
             </div>
             <div className="flex-1 min-w-0">
                 <h2 className="text-lg font-black text-slate-800 truncate">{displayLabel}</h2>
                 <p className="text-xs text-slate-500 font-bold uppercase">{type === 'card' ? t('modal.create.title_edit') : t('folder.edit')}</p>
             </div>
             <button aria-label={t('common.close')} onClick={onClose} className="p-2.5 rounded-full hover:bg-slate-200 text-slate-400">
                <X size={24} />
             </button>
        </div>

        {/* Actions Grid */}
        <div className="p-4 grid gap-3">
            <button 
                onClick={() => { onEdit(); onClose(); }}
                className="flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-blue-200 hover:bg-blue-50 transition-all group text-left"
            >
                <div className="p-3 bg-blue-100 text-blue-600 rounded-xl group-hover:scale-110 transition-transform">
                    <Pencil size={20} />
                </div>
                <div>
                    <span className="block font-bold text-slate-700">{type === 'card' ? t('modal.create.title_edit') : t('folder.edit')}</span>
                    <span className="text-xs text-slate-400">{type === 'card' ? t('edit_options.card_desc') : t('edit_options.folder_desc')}</span>
                </div>
            </button>

            {/* The sheet stays open while these are pressed, so a card can be
                walked several places without reopening it each time. */}
            {reorder && (
                <div className="grid grid-cols-2 gap-3">
                    {([
                        { dir: 'back', can: reorder.canBack, run: reorder.onBack,
                          Icon: reorder.axis === 'row' ? ArrowLeft : ArrowUp,
                          label: t(reorder.axis === 'row' ? 'move.left' : 'move.up') },
                        { dir: 'forward', can: reorder.canForward, run: reorder.onForward,
                          Icon: reorder.axis === 'row' ? ArrowRight : ArrowDown,
                          label: t(reorder.axis === 'row' ? 'move.right' : 'move.down') },
                    ] as const).map(({ dir, can, run, Icon, label }) => (
                        <button
                            key={dir}
                            type="button"
                            onClick={run}
                            disabled={!can}
                            className={`flex items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all font-bold ${can ? 'border-slate-100 text-slate-700 hover:border-violet-200 hover:bg-violet-50 active:scale-95' : 'border-slate-100 text-slate-300 cursor-not-allowed'}`}
                        >
                            <Icon size={20} strokeWidth={2.5} className={can ? 'text-violet-600' : ''} />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>
            )}

            <button 
                onClick={() => { onMove(); onClose(); }}
                className="flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-amber-200 hover:bg-amber-50 transition-all group text-left"
            >
                <div className="p-3 bg-amber-100 text-amber-600 rounded-xl group-hover:scale-110 transition-transform">
                    <FolderInput size={20} />
                </div>
                <div>
                    <span className="block font-bold text-slate-700">{t('move.title')}</span>
                    <span className="text-xs text-slate-400">{t('edit_options.move_desc')}</span>
                </div>
            </button>

            <button 
                onClick={() => { onDelete(); onClose(); }}
                className="flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-red-200 hover:bg-red-50 transition-all group text-left"
            >
                <div className="p-3 bg-red-100 text-red-600 rounded-xl group-hover:scale-110 transition-transform">
                    <Trash2 size={20} />
                </div>
                <div>
                    <span className="block font-bold text-slate-700">{t('modal.confirm.delete_title')}</span>
                    <span className="text-xs text-slate-400">{t('edit_options.delete_desc')}</span>
                </div>
            </button>
        </div>
    </Dialog>
  );
};

export default EditOptionsModal;
