import { Link } from 'react-router-dom';
import { getBooks } from '../api/books';
import { getCategories } from '../api/categories';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { Icon } from '../components/Icons.jsx';
import { StatSkeleton } from '../components/LoadingSkeleton.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync';
import { formatDate, getItemId } from '../utils/data';

function StatCard({ icon, label, value, description, accent }) {
  return (
    <div className="card card-hover relative overflow-hidden p-6">
      <div className={`absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gradient-to-br opacity-20 blur-3xl ${accent}`} />
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-glow ${accent}`}>
          <Icon name={icon} className="h-6 w-6" />
        </div>
        <span className="rounded-full border border-soft bg-white/70 px-3 py-1 text-xs font-bold text-main backdrop-blur-sm dark:bg-white/10 dark:text-white">Live</span>
      </div>
      <p className="relative z-10 mt-8 text-4xl font-extrabold tracking-tight text-main">{value}</p>
      <p className="relative z-10 mt-2 font-bold text-main">{label}</p>
      <p className="relative z-10 mt-1 text-sm leading-6 text-muted">{description}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const {
    data: books,
    loading: booksLoading,
    error: booksError,
    refetch: refetchBooks,
  } = useAsync(() => getBooks(), []);
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useAsync(() => getCategories(), []);

  const loading = booksLoading || categoriesLoading;
  const error = booksError || categoriesError;
  const recentBooks = books.slice(0, 4);
  const latestBook = books[0]?.title ?? '-';

  if (loading) {
    return (
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <StatSkeleton />
        <StatSkeleton />
        <StatSkeleton />
        <StatSkeleton />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message ?? error} onRetry={() => Promise.all([refetchBooks(), refetchCategories()])} />;
  }

  return (
    <div className="space-y-8">
      <div className="rounded-[28px] border border-soft bg-gradient-to-br from-primary/15 via-secondary/10 to-accent/10 p-6 shadow-soft backdrop-blur-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-main">Selamat datang kembali, {user?.name}</h2>
            <p className="mt-2 text-muted">
              {isAdmin
                ? 'Pantau koleksi, kategori, dan aktivitas pengguna dari satu dashboard.'
                : 'Lanjutkan pencarian buku dan telusuri katalog terbaru yang tersedia.'}
            </p>
          </div>
          <div className="card-surface flex items-center gap-3 rounded-2xl border px-4 py-3 backdrop-blur-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-white font-bold shadow-glow">
              {user?.avatar}
            </div>
            <div>
              <p className="font-bold text-main">{user?.name}</p>
              <p className="text-sm capitalize text-muted">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="books" label="Total Buku" value={books.length} description="Koleksi aktif di katalog digital." accent="from-primary to-secondary" />
        <StatCard icon="categories" label="Total Kategori" value={categories.length} description="Kategori untuk navigasi dan filter." accent="from-secondary to-accent" />
        <StatCard icon="users" label="Total Pengguna" value={isAdmin ? '4' : '-'} description={isAdmin ? 'Akun yang terdaftar pada sistem.' : 'Statistik pengguna hanya untuk admin.'} accent="from-sky-500 to-cyan-500" />
        <StatCard icon="sparkles" label="Buku Terbaru" value={latestBook === '-' ? '-' : '1'} description={latestBook === '-' ? 'Belum ada buku terbaru.' : latestBook} accent="from-accent to-secondary" />
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="card-surface flex flex-col gap-3 border-b p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-main">
                <Icon name="books" className="h-5 w-5 text-primary" />
                Buku Terbaru
              </h3>
              <p className="mt-1 text-sm text-muted">Daftar buku yang paling baru tampil di katalog.</p>
            </div>
            <Link to="/books" className="btn-secondary">
              Lihat Semua
            </Link>
          </div>

          {recentBooks.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon="books"
                title="Belum ada buku"
                description={isAdmin ? 'Mulai dengan menambahkan buku pertama ke katalog Anda.' : 'Belum ada buku yang tersedia saat ini.'}
                action={
                  isAdmin ? (
                    <Link to="/books" className="btn-primary">
                      <Icon name="plus" className="h-5 w-5" />
                      Tambah Buku
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/5">
              {recentBooks.map((book) => (
                <div key={getItemId(book)} className="flex flex-col gap-4 p-6 transition hover:bg-slate-900/5 dark:hover:bg-white/10 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-11 items-center justify-center rounded-2xl border border-soft bg-gradient-to-br from-slate-200 to-slate-50 text-slate-500 dark:from-slate-700 dark:to-slate-900 dark:text-slate-300">
                      <Icon name="books" className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-main">{book.title}</p>
                      <p className="mt-1 text-sm text-muted">{book.author} � {book.publisher || 'Penerbit belum tersedia'}</p>
                    </div>
                  </div>
                  <span className="inline-flex w-fit rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {formatDate(book.publicationDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-6">
          <div className="card p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-main">Distribusi Kategori</h3>
                <p className="mt-1 text-sm text-muted">Ringkasan proporsi buku pada kategori utama.</p>
              </div>
              <Link to="/categories" className="rounded-xl border border-soft bg-white/70 p-2 text-muted transition hover:border-primary/50 hover:text-primary dark:bg-white/5">
                <Icon name="categories" className="h-5 w-5" />
              </Link>
            </div>

            {categories.length === 0 ? (
              <EmptyState icon="categories" title="Belum ada kategori" description={isAdmin ? 'Buat kategori untuk mempermudah penyaringan buku.' : 'Belum ada kategori tersedia saat ini.'} />
            ) : (
              <div className="space-y-4">
                {categories.slice(0, 6).map((category) => {
                  const categoryId = String(getItemId(category));
                  const count = books.filter((book) => String(book.categoryId ?? book.category?.id ?? book.category?._id) === categoryId).length;
                  const percentage = books.length ? Math.max((count / books.length) * 100, 8) : 8;

                  return (
                    <div key={categoryId} className="rounded-2xl border border-soft bg-white/60 p-4 transition hover:bg-slate-900/5 dark:bg-white/5 dark:hover:bg-white/10">
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-bold text-main">{category.name}</p>
                        <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{count} buku</span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card border-indigo-500/20 bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-main">
              <Icon name="sparkles" className="h-5 w-5 text-accent" />
              Aktivitas Terbaru
            </h3>
            <div className="space-y-4">
              {recentBooks.length > 0 ? recentBooks.slice(0, 2).map((book, index) => (
                <div key={getItemId(book)} className="flex items-start gap-3">
                  <div className={`mt-2 h-2 w-2 rounded-full shadow-glow ${index === 0 ? 'bg-primary' : 'bg-secondary'}`} />
                  <div>
                    <p className="text-sm font-semibold text-main">{book.title} ada di katalog</p>
                    <p className="text-xs text-muted">{book.author} · {getItemId(book.category) ? book.category.name : 'Koleksi Azura'}</p>
                  </div>
                </div>
              )) : <p className="text-sm text-muted">Belum ada aktivitas koleksi untuk ditampilkan.</p>}
              {categories.length > 0 ? <div className="flex items-start gap-3"><div className="mt-2 h-2 w-2 rounded-full bg-accent shadow-glow" /><div><p className="text-sm font-semibold text-main">{categories.length} kategori tersedia</p><p className="text-xs text-muted">Jelajahi koleksi berdasarkan minat Anda.</p></div></div> : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
