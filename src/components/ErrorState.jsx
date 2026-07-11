import { Icon } from './Icons.jsx';

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-danger/15 bg-danger/5 p-4 text-danger">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Gagal memuat data</p>
            <p className="text-sm text-danger/80">{message}</p>
          </div>
        </div>
        {onRetry ? (
          <button type="button" className="btn-secondary border-danger/20 text-danger hover:text-danger" onClick={onRetry}>
            Coba Lagi
          </button>
        ) : null}
      </div>
    </div>
  );
}
