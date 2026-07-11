import { createPortal } from 'react-dom';
import { Icon } from './Icons.jsx';

export function Modal({ isOpen, title, description, children, onClose, size = 'max-w-xl', className = '', headerClassName = '' }) {
  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 max-sm:p-0">
      <button type="button" className="absolute inset-0 cursor-default bg-slate-950/50 backdrop-blur-sm dark:bg-black/60" onClick={onClose} aria-label="Close modal" />
      <div className={`relative z-10 max-h-[calc(100vh-2rem)] w-full overflow-y-auto ${size} animate-modalEntrance rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-900 ${className}`}>
        <div className={`mb-6 flex items-start justify-between gap-4 ${headerClassName}`}>
          <div><h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h2>{description ? <p className="mt-1 text-sm text-slate-500 dark:text-muted">{description}</p> : null}</div>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-primary/30 hover:text-primary dark:border-white/10 dark:text-muted" aria-label="Tutup modal"><Icon name="close" className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>, document.body,
  );
}