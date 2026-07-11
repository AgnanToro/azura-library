import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const features = [
  { icon: 'books', title: 'Kelola Koleksi', description: 'Buku dan kategori rapi.' },
  { icon: 'search', title: 'Pencarian Cepat', description: 'Cari koleksi kapan saja.' },
  { icon: 'dashboard', title: 'Dashboard Modern', description: 'Pantau semuanya dengan nyaman.' },
];

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', passwordConfirmation: '' });

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.password !== form.passwordConfirmation) {
      showToast({ title: 'Registrasi gagal', message: 'Konfirmasi password tidak sama.', type: 'error' });
      return;
    }

    setLoading(true);

    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/dashboard');
    } catch (error) {
      showToast({ title: 'Registrasi gagal', message: error.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell min-h-screen px-5 py-8 text-main sm:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-[0.9fr_1fr]">
        <section className="hidden min-h-[560px] rounded-[36px] border border-soft bg-gradient-to-br from-secondary/15 via-transparent to-primary/15 p-10 shadow-soft lg:block">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow"><Icon name="books" className="h-6 w-6" /></div>
            <p className="text-lg font-extrabold tracking-tight text-main">Azura Library</p>
          </Link>
          <div className="mt-16"><p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Ruang Koleksi Anda</p><h2 className="mt-4 max-w-lg text-4xl font-extrabold leading-tight tracking-tight text-main">Mulai membangun perpustakaan digital yang lebih rapi.</h2></div>
          <div className="mt-12 grid gap-3 sm:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="surface-strong rounded-3xl border p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon name={feature.icon} className="h-5 w-5" /></div>
                <p className="mt-5 text-sm font-extrabold text-main">{feature.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="w-full max-w-xl justify-self-center animate-fadeIn">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow"><Icon name="books" className="h-8 w-8" /></div>
            <h1 className="text-3xl font-extrabold text-main">Mulai Sekarang</h1>
            <p className="mt-2 text-muted">Buat akun untuk mulai mengelola koleksi buku Anda.</p>
          </div>
          <div className="glass-panel rounded-[30px] p-7 shadow-2xl sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div><label htmlFor="register-name" className="label">Nama</label><input id="register-name" className="input" type="text" value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Masukkan nama lengkap" required disabled={loading} /></div>
              <div><label htmlFor="register-email" className="label">Email</label><input id="register-email" className="input" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="nama@azuralibrary.com" required disabled={loading} /></div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label htmlFor="register-password" className="label">Password</label><input id="register-password" className="input" type="password" value={form.password} onChange={(event) => updateField('password', event.target.value)} placeholder="Minimal 6 karakter" minLength="6" required disabled={loading} /></div>
                <div><label htmlFor="register-password-confirmation" className="label">Konfirmasi Password</label><input id="register-password-confirmation" className="input" type="password" value={form.passwordConfirmation} onChange={(event) => updateField('passwordConfirmation', event.target.value)} placeholder="Ulangi password" minLength="6" required disabled={loading} /></div>
              </div>
              <button type="submit" className="btn-primary w-full py-3.5 text-base" disabled={loading}>{loading ? 'Mendaftarkan akun...' : 'Buat Akun'}</button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">Sudah punya akun? <Link to="/login" className="font-bold text-primary transition hover:text-blue-500">Masuk sekarang</Link></p>
          </div>
        </section>
      </div>
    </div>
  );
}