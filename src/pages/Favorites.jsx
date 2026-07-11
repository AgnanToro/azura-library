import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { getBooks } from '../api/books';
import { getFavorites, setFavorite } from '../api/favorites';
import { EmptyState } from '../components/EmptyState.jsx';
import { Icon } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync';
import { formatDate, getItemId } from '../utils/data';

export default function Favorites() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { data: books, loading, refetch } = useAsync(async () => {
    const [allBooks, favoriteIds] = await Promise.all([getBooks(), getFavorites(user.id)]);
    return allBooks.filter((book) => favoriteIds.includes(getItemId(book)));
  }, [user.id]);

  async function remove(book) {
    try { await setFavorite(user.id, getItemId(book), false); await refetch(); showToast({ title: 'Dihapus dari favorit', message: book.title }); }
    catch (error) { showToast({ title: 'Gagal memperbarui favorit', message: error.message, type: 'error' }); }
  }

  function openBookContent(book) {
    if (!book.contentData) { showToast({ title: 'Isi buku belum tersedia', message: 'Admin belum menambahkan file bacaan untuk buku ini.', type: 'info' }); return; }
    navigate(`/books/${getItemId(book)}/view`);
  }

  if (loading) return <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"><div className="skeleton h-[460px]" /><div className="skeleton h-[460px]" /></div>;
  if (!books.length) return <EmptyState icon="heart" title="Belum ada buku favorit" description="Tandai buku dari katalog dengan ikon hati untuk melihatnya di sini." action={<Link to="/books" className="btn-primary">Jelajahi Buku</Link>} />;

  return <><div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{books.map((book) => <article key={getItemId(book)} className="card card-hover group flex h-full flex-col p-5"><div className="relative mb-4 flex aspect-[3/4] items-center justify-center overflow-hidden rounded-2xl border border-soft bg-gradient-to-br from-slate-200 to-white dark:from-slate-800 dark:to-slate-950">{book.coverUrl ? <img src={book.coverUrl} alt={book.title} className="h-full w-full object-cover" /> : <Icon name="books" className="h-12 w-12 text-muted" />}<span className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-danger shadow-sm dark:bg-slate-900/90"><Icon name="heart" className="h-4 w-4" /></span></div><div className="flex-1"><span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{book.category?.name || 'Koleksi'}</span><h2 className="mt-3 line-clamp-2 text-lg font-extrabold text-main">{book.title}</h2><p className="mt-1 text-sm text-muted">{book.author}</p><p className="mt-3 text-sm text-muted">{book.publisher || 'Penerbit belum tersedia'}</p><div className="mt-4 flex gap-3 text-xs text-muted"><span>{book.numberOfPages || '-'} halaman</span><span>{formatDate(book.publicationDate)}</span></div></div><div className="mt-5 flex gap-2 border-t border-soft pt-4"><button type="button" className="btn-primary flex-1 py-2 text-xs" onClick={() => openBookContent(book)}><Icon name="eye" className="h-4 w-4" />Lihat</button><button type="button" className="rounded-xl border border-danger/20 bg-danger/5 p-2 text-danger transition hover:bg-danger/10" title="Hapus dari favorit" onClick={() => remove(book)}><Icon name="heart" className="h-4 w-4" /></button></div></article>)}</div></>;
}