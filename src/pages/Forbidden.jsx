import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';

export default function Forbidden() {
  return (
    <div className="app-shell min-h-screen px-6 py-10 text-main">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-3xl items-center justify-center">
        <div className="glass-panel w-full rounded-[32px] p-10 text-center shadow-2xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-danger/10 text-danger shadow-lg shadow-danger/10"><Icon name="lock" className="h-10 w-10" /></div>
          <p className="mt-8 text-sm font-bold uppercase tracking-[0.24em] text-danger">403 Forbidden</p>
          <h1 className="mt-4 text-4xl font-extrabold text-main">Akses Ditolak</h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-muted">Anda tidak memiliki izin untuk membuka halaman ini. Silakan kembali ke dashboard atau login dengan akun yang sesuai.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/dashboard" className="btn-primary px-8 py-4 text-base">Kembali ke Dashboard</Link>
            <Link to="/login" className="btn-secondary px-8 py-4 text-base">Login Ulang</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
