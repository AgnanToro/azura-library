import { Icon } from './Icons.jsx';
import { Modal } from './Modal.jsx';

export function ConfirmModal({ isOpen, title, message, confirmLabel = 'Hapus', loading, onCancel, onConfirm }) {
  return (
    <Modal isOpen={isOpen} title={title} description={message} onClose={loading ? undefined : onCancel} size="max-w-md">
      <div className="rounded-2xl border border-danger/15 bg-danger/5 p-4 text-danger">
        <div className="flex gap-3">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">Aksi ini tidak dapat dibatalkan. Harap konfirmasi sebelum melanjutkan.</p>
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>
          Batal
        </button>
        <button type="button" className="btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Menghapus...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
