import { Link } from 'react-router-dom';
import { getBooks } from '../api/books';
import { getCategories } from '../api/categories';
import { Icon } from '../components/Icons.jsx';
import { useAsync } from '../hooks/useAsync';

function BookPreview({ book }) {
  return (
    <div className="flex min-w-0 items-center gap-4 rounded-3xl border border-soft bg-white/75 p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/95 dark:bg-white/5 dark:hover:bg-white/10">
      <div className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-soft bg-gradient-to-br from-slate-200 to-white text-slate-500 dark:from-slate-800 dark:to-slate-950 dark:text-slate-300">
        {book.coverUrl ? <img src={book.coverUrl} alt={book.title} className="h-full w-full object-cover" /> : <Icon name="books" className="h-6 w-6" />}
      </div>
      <div className="min-w-0">
        <p className="truncate font-extrabold text-main">{book.title}</p>
        <p className="mt-1 text-sm text-muted">{book.category?.name || 'Tanpa kategori'}</p>
        <p className="mt-1 truncate text-sm font-semibold text-primary">{book.author}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { data: books, loading: booksLoading } = useAsync(() => getBooks(), []);
  const { data: categories, loading: categoriesLoading } = useAsync(() => getCategories(), []);
  const previewBooks = books.slice(0, 3);
  const loading = booksLoading || categoriesLoading;

  return (
    <div className="app-shell min-h-screen overflow-hidden page-bg text-main">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-6 sm:px-8">
        <nav className="relative z-10 flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow"><Icon name="books" className="h-6 w-6" /></div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-main">Azura Library</p>
              <p className="text-sm text-muted">Katalog perpustakaan digital</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="btn-secondary px-3 sm:px-4">Masuk</Link>
            <Link to="/register" className="btn-primary px-3 sm:px-4">Daftar</Link>
          </div>
        </nav>

        <main className="relative z-10 flex flex-1 items-center py-12 lg:py-16">
          <div className="grid w-full items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <section className="max-w-2xl space-y-8 animate-fadeIn">
              <div className="card-surface inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold text-muted backdrop-blur-xl"><Icon name="sparkles" className="h-4 w-4 text-primary" />Temukan Buku Favorit Anda</div>
              <div className="space-y-5">
                <h1 className="text-5xl font-extrabold leading-tight text-main sm:text-6xl">Setiap buku punya <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">tempat istimewa</span>.</h1>
                <p className="max-w-xl text-lg leading-8 text-muted">Di balik setiap halaman, selalu ada pengetahuan yang layak untuk ditemukan.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className="btn-primary px-8 py-4 text-base">Mulai Menjelajah</Link>
                <Link to="/books" className="btn-secondary px-8 py-4 text-base">Lihat Koleksi</Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="glass-panel rounded-3xl p-5"><p className="text-3xl font-extrabold text-main">{loading ? '...' : books.length}</p><p className="mt-1 text-sm text-muted">Koleksi Buku</p></div>
                <div className="glass-panel rounded-3xl p-5"><p className="text-3xl font-extrabold text-main">{loading ? '...' : categories.length}</p><p className="mt-1 text-sm text-muted">Kategori Aktif</p></div>
              </div>
            </section>

            <section className="relative animate-fadeIn">
              <div className="absolute -left-8 top-8 h-40 w-40 rounded-full bg-primary/25 blur-3xl" />
              <div className="absolute -bottom-6 right-6 h-40 w-40 rounded-full bg-accent/25 blur-3xl" />
              <div className="glass-panel relative rounded-[32px] p-5 shadow-2xl sm:p-6">
                <div className="surface-strong mb-5 flex items-center justify-between rounded-2xl border px-5 py-4 backdrop-blur-xl">
                  <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Pilihan Azura</p><h2 className="mt-1 text-xl font-extrabold text-main">Koleksi Terbaru</h2></div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-glow"><Icon name="books" className="h-6 w-6" /></div>
                </div>
                <div className="space-y-4 pr-1 sm:pr-3">
                  {loading ? <div className="skeleton h-56 rounded-3xl" /> : previewBooks.length > 0 ? previewBooks.map((book) => <BookPreview key={book.id} book={book} />) : <div className="rounded-3xl border border-dashed border-soft p-8 text-center text-sm text-muted">Belum ada buku pada katalog.</div>}
                </div>
                <Link to="/books" className="btn-secondary mt-5 w-full">Jelajahi Koleksi</Link>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}