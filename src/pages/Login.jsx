import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const features = [
  { icon: 'books', title: 'Kelola Koleksi', description: 'Atur buku dan kategori.' },
  { icon: 'search', title: 'Pencarian Cepat', description: 'Temukan buku lebih mudah.' },
  { icon: 'dashboard', title: 'Dashboard Modern', description: 'Pantau katalog dalam satu tempat.' },
];

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);

    try {
      await login({ email, password });
      navigate('/dashboard');
    } catch (error) {
      showToast({ title: 'Login gagal', message: error.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell min-h-screen px-5 py-8 text-main sm:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
        <section className="hidden min-h-[560px] rounded-[36px] border border-soft bg-gradient-to-br from-primary/15 via-transparent to-secondary/15 p-10 shadow-soft lg:block">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow"><Icon name="books" className="h-6 w-6" /></div>
            <p className="text-lg font-extrabold tracking-tight text-main">Azura Library</p>
          </Link>
          <div className="mt-16">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Perpustakaan Digital</p>
            <h2 className="mt-4 max-w-lg text-4xl font-extrabold leading-tight tracking-tight text-main">Satu tempat untuk koleksi favorit Anda.</h2>
          </div>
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

        <section className="w-full max-w-md justify-self-center animate-fadeIn">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow"><Icon name="books" className="h-8 w-8" /></div>
            <h1 className="text-3xl font-extrabold text-main">Selamat Datang</h1>
            <p className="mt-2 text-muted">Masuk untuk melanjutkan pengelolaan koleksi buku Anda.</p>
          </div>
          <div className="glass-panel rounded-[30px] p-7 shadow-2xl sm:p-8">
            <form onSubmit={handleLogin} className="space-y-5">
              <div><label htmlFor="login-email" className="label">Email</label><input id="login-email" type="email" className="input" value={email} placeholder="nama@azuralibrary.com" disabled={loading} onChange={(event) => setEmail(event.target.value)} required /></div>
              <div><label htmlFor="login-password" className="label">Password</label><input id="login-password" type="password" className="input" value={password} placeholder="Masukkan password" disabled={loading} onChange={(event) => setPassword(event.target.value)} required /></div>
              <button type="submit" className="btn-primary w-full py-3.5 text-base" disabled={loading}>{loading ? 'Memeriksa akun...' : 'Masuk'}</button>
            </form>
            <p className="mt-6 text-center text-sm text-muted">Belum punya akun? <Link to="/register" className="font-bold text-primary transition hover:text-blue-500">Daftar sekarang</Link></p>
          </div>
        </section>
      </div>
    </div>
  );
}