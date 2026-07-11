import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBook, deleteBook, getBooks, updateBook } from '../api/books';
import { getFavorites, setFavorite } from '../api/favorites';
import { createCategory, getCategories } from '../api/categories';
import { BookForm } from '../components/BookForm.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { Icon } from '../components/Icons.jsx';
import { CardSkeletonGrid, TableSkeleton } from '../components/LoadingSkeleton.jsx';
import { Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDisclosure } from '../hooks/useDisclosure';
import { formatDate, getItemId, pluralize } from '../utils/data';

const initialFilters = {
  categoryId: '',
  search: '',
  publicationDate: '',
};

function getBookCategoryId(book) {
  return book.categoryId ?? book.category?.id ?? book.category?._id;
}

function getBookCover(book) {
  return book.coverUrl || '';
}

export default function Books() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(initialFilters);
  const [selectedBook, setSelectedBook] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoriteLoadingId, setFavoriteLoadingId] = useState('');
  const formModal = useDisclosure(false);
  const confirmModal = useDisclosure(false);
  const debouncedSearch = useDebouncedValue(filters.search.trim(), 300);

  const requestFilters = useMemo(
    () => ({
      categoryId: filters.categoryId,
      search: debouncedSearch,
      publicationDate: filters.publicationDate,
    }),
    [debouncedSearch, filters.categoryId, filters.publicationDate],
  );

  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useAsync(() => getCategories(), []);

  const {
    data: books,
    loading: booksLoading,
    error: booksError,
    refetch: refetchBooks,
  } = useAsync(
    () => getBooks(requestFilters),
    [requestFilters.categoryId, requestFilters.search, requestFilters.publicationDate],
  );

  useEffect(() => {
    if (!user?.id) return;
    getFavorites(user.id).then(setFavoriteIds).catch(() => setFavoriteIds([]));
  }, [user?.id]);

  const categoryMap = useMemo(() => new Map(categories.map((category) => [String(getItemId(category)), category.name])), [categories]);
  const hasActiveFilters = Boolean(filters.categoryId || filters.search || filters.publicationDate);
  const loading = booksLoading || categoriesLoading;
  const error = booksError || categoriesError;

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function resetFilters() {
    setFilters(initialFilters);
  }

  function getCategoryName(book) {
    if (book.category?.name) {
      return book.category.name;
    }
    return categoryMap.get(String(getBookCategoryId(book))) || 'Tidak Terkategori';
  }

  function openCreateModal() {
    setSelectedBook(null);
    formModal.open();
  }

  function openEditModal(book) {
    setSelectedBook(book);
    formModal.open();
  }

  function openDeleteModal(book) {
    setSelectedBook(book);
    confirmModal.open();
  }

  async function toggleFavorite(book) {
    const bookId = getItemId(book);
    const isFavorite = favoriteIds.includes(bookId);
    setFavoriteLoadingId(bookId);
    try {
      await setFavorite(user.id, bookId, !isFavorite);
      setFavoriteIds((current) => isFavorite ? current.filter((id) => id !== bookId) : [...current, bookId]);
      showToast({ title: isFavorite ? 'Dihapus dari favorit' : 'Ditambahkan ke favorit', message: book.title });
    } catch (error) {
      showToast({ title: 'Favorit tidak diperbarui', message: error.message, type: 'error' });
    } finally { setFavoriteLoadingId(''); }
  }

  function openBookContent(book) {
    if (!book.contentData) {
      showToast({ title: 'Isi buku belum tersedia', message: 'Admin belum menambahkan file bacaan untuk buku ini.', type: 'info' });
      return;
    }
    navigate(`/books/${getItemId(book)}/view`);
  }

  async function createCategoryFromSubject(subject) {
    const normalizedName = String(subject || '').trim();
    const existing = categories.find((category) => category.name.trim().toLowerCase() === normalizedName.toLowerCase());
    if (existing) return existing;
    const category = await createCategory({ name: normalizedName });
    await refetchCategories();
    showToast({ title: 'Kategori ditambahkan', message: `${category.name} dibuat dari subject Open Library.` });
    return category;
  }
  async function handleSubmit(payload) {
    setSaving(true);
    try {
      const savedBook = selectedBook
        ? await updateBook(getItemId(selectedBook), payload)
        : await createBook(payload);
      const actionLabel = selectedBook ? 'Buku diperbarui' : 'Buku ditambahkan';
      showToast({ title: actionLabel, message: `${payload.title} telah disimpan.` });
      if (payload.contentData && !savedBook.contentData) {
        showToast({ title: 'File belum tersimpan', message: 'Backend belum menerima isi buku. Restart server lalu unggah kembali file tersebut.', type: 'error' });
      }
      formModal.close();
      await refetchBooks();
    } catch (requestError) {
      showToast({ title: 'Gagal menyimpan', message: requestError.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedBook) {
      return;
    }

    setDeleting(true);
    try {
      await deleteBook(getItemId(selectedBook));
      showToast({ title: 'Buku dihapus', message: `${selectedBook.title} telah dihapus dari sistem.` });
      confirmModal.close();
      setSelectedBook(null);
      await refetchBooks();
    } catch (requestError) {
      showToast({ title: 'Gagal menghapus', message: requestError.message, type: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  if (error) {
    return <ErrorState message={error.message ?? error} onRetry={() => Promise.all([refetchBooks(), refetchCategories()])} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-main">Katalog Buku</h2>
          <p className="mt-1 text-sm text-muted">{pluralize(books.length, 'buku', 'buku')} ditampilkan.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="card-surface flex rounded-2xl border p-1">
            <button
              type="button"
              className={`rounded-xl p-2 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-muted hover:text-main dark:hover:text-white'}`}
              onClick={() => setViewMode('grid')}
              title="Mode kartu"
            >
              <Icon name="grid" className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={`rounded-xl p-2 transition-colors ${viewMode === 'table' ? 'bg-primary text-white' : 'text-muted hover:text-main dark:hover:text-white'}`}
              onClick={() => setViewMode('table')}
              title="Mode tabel"
            >
              <Icon name="list" className="h-4 w-4" />
            </button>
          </div>
          {isAdmin ? (
            <button type="button" className="btn-primary" onClick={openCreateModal} disabled={categories.length === 0}>
              <Icon name="plus" className="h-5 w-5" />
              <span className="hidden sm:inline">Tambah Buku</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="card p-5">
        <div className="grid gap-4 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <Icon name="search" className="absolute left-3.5 top-3 h-5 w-5 text-muted" />
            <input type="text" placeholder="Cari judul, penulis, atau penerbit..." className="input pl-10" value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} />
          </div>
          <div className="relative">
            <Icon name="filter" className="absolute left-3.5 top-3 h-5 w-5 text-muted" />
            <select className="input appearance-none pl-10" value={filters.categoryId} onChange={(event) => updateFilter('categoryId', event.target.value)}>
              <option value="">Semua Kategori</option>
              {categories.map((category) => (
                <option key={getItemId(category)} value={getItemId(category)}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="relative">
            <Icon name="calendar" className="absolute left-3.5 top-3 h-5 w-5 text-muted" />
            <input type="date" className="input pl-10 dark:[color-scheme:dark]" value={filters.publicationDate} onChange={(event) => updateFilter('publicationDate', event.target.value)} />
          </div>
        </div>

        {hasActiveFilters ? (
          <div className="mt-4 flex items-center justify-between border-t border-soft pt-4">
            <p className="text-sm text-muted">Menampilkan hasil dengan filter aktif</p>
            <button type="button" className="text-sm font-bold text-danger transition hover:text-red-400" onClick={resetFilters}>
              Reset Filter
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        viewMode === 'grid' ? <CardSkeletonGrid count={8} /> : <TableSkeleton rows={6} columns={6} />
      ) : books.length === 0 ? (
        <EmptyState
          icon="books"
          title="Tidak ada buku ditemukan"
          description={hasActiveFilters ? 'Coba sesuaikan filter Anda untuk melihat lebih banyak hasil.' : 'Belum ada buku di katalog ini.'}
          action={
            hasActiveFilters ? (
              <button type="button" className="btn-secondary" onClick={resetFilters}>
                Reset Filter
              </button>
            ) : isAdmin ? (
              <button type="button" className="btn-primary" onClick={openCreateModal} disabled={categories.length === 0}>
                <Icon name="plus" className="h-5 w-5" />
                Tambah Buku
              </button>
            ) : null
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-4 xl:grid-cols-3">
          {books.map((book) => (
            <div key={getItemId(book)} className="card card-hover group flex h-full flex-col p-5">
              <div className="relative mb-4 flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-2xl border border-soft bg-gradient-to-br from-slate-200 to-white shadow-lg dark:from-slate-800 dark:to-slate-950">
                {getBookCover(book) ? (
                  <img src={getBookCover(book)} alt={book.title} className="h-full w-full object-cover" />
                ) : (
                  <>
                    <div className="absolute inset-0 bg-primary/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <Icon name="books" className="h-12 w-12 text-slate-400 transition-colors duration-300 group-hover:text-primary/60 dark:text-slate-600" />
                  </>
                )}
              </div>

              <div className="flex-1">
                <span className="mb-3 inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{getCategoryName(book)}</span>
                <h3 className="line-clamp-2 text-lg font-bold leading-tight text-main transition-colors group-hover:text-primary">{book.title}</h3>
                <p className="mt-1 text-sm text-muted">{book.author}</p>
                <p className="mt-3 text-sm text-muted">{book.publisher || 'Penerbit belum tersedia'}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>{book.numberOfPages || '-'} halaman</span>
                  <span className="h-1 w-1 rounded-full bg-slate-400 dark:bg-slate-600" />
                  <span>{formatDate(book.publicationDate)}</span>
                </div>
              </div>

              <div className="mt-5 flex gap-2 border-t border-soft pt-4">
                <button type="button" className={`rounded-xl border p-2.5 transition ${favoriteIds.includes(getItemId(book)) ? 'border-danger/20 bg-danger/10 text-danger' : 'border-soft bg-white/70 text-slate-800 hover:text-danger dark:bg-white/5 dark:text-slate-100'}`} onClick={() => toggleFavorite(book)} disabled={favoriteLoadingId === getItemId(book)} title="Favorit"><Icon name="heart" className="h-4 w-4" /></button>
                <button type="button" className="btn-secondary flex-1 py-2 text-xs" onClick={() => openBookContent(book)}>
                  <Icon name="eye" className="h-4 w-4" />
                  Lihat
                </button>
                {isAdmin ? (
                  <>
                    <button type="button" className="btn-secondary flex-1 py-2 text-xs" onClick={() => openEditModal(book)}>
                      <Icon name="edit" className="h-4 w-4" />
                      Edit
                    </button>
                    <button type="button" className="btn-danger flex-1 py-2 text-xs" onClick={() => openDeleteModal(book)}>
                      <Icon name="trash" className="h-4 w-4" />
                      Hapus
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] divide-y divide-slate-200 dark:divide-white/10">
              <thead className="bg-slate-100/80 dark:bg-white/5">
                <tr>
                  <th className="px-5 py-4 text-left text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Buku</th>
                  <th className="px-5 py-4 text-left text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Kategori</th>
                  <th className="px-5 py-4 text-left text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Penerbit</th>
                  <th className="px-5 py-4 text-left text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Rilis</th>
                  <th className="px-5 py-4 text-left text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Halaman</th>
                  <th className="px-5 py-4 text-right text-xs font-extrabold uppercase tracking-[0.16em] text-muted">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                {books.map((book) => (
                  <tr key={getItemId(book)} className="transition hover:bg-slate-900/5 dark:hover:bg-white/5">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded bg-gradient-to-br from-slate-200 to-white text-slate-500 shadow-sm dark:from-slate-700 dark:to-slate-800 dark:text-slate-400">
                          {getBookCover(book) ? <img src={getBookCover(book)} alt={book.title} className="h-full w-full rounded object-cover" /> : <Icon name="books" className="h-5 w-5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-xs truncate font-bold text-main">{book.title}</p>
                          <p className="mt-1 text-sm text-muted">{book.author}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4"><span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{getCategoryName(book)}</span></td>
                    <td className="px-5 py-4 text-sm font-medium text-muted">{book.publisher || '-'}</td>
                    <td className="px-5 py-4 text-sm font-medium text-muted">{formatDate(book.publicationDate)}</td>
                    <td className="px-5 py-4 text-sm font-medium text-muted">{book.numberOfPages || '-'}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button type="button" onClick={() => openBookContent(book)} className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary dark:bg-white/5 dark:text-slate-100" title="Baca isi buku"><Icon name="eye" className="h-5 w-5" /></button>
                        {isAdmin ? (
                          <>
                            <button type="button" className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary dark:bg-white/5 dark:text-slate-100" onClick={() => openEditModal(book)}><Icon name="edit" className="h-5 w-5" /></button>
                            <button type="button" className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-danger/50 hover:bg-danger/10 hover:text-danger dark:bg-white/5 dark:text-slate-100" onClick={() => openDeleteModal(book)}><Icon name="trash" className="h-5 w-5" /></button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}



      {isAdmin ? (
        <>
          <button type="button" className="btn-primary fixed bottom-6 right-6 z-20 h-14 w-14 rounded-full p-0 shadow-glow sm:hidden" onClick={openCreateModal}>
            <Icon name="plus" className="h-6 w-6" />
          </button>

          <Modal isOpen={formModal.isOpen} title={selectedBook ? 'Edit Buku' : 'Tambah Buku'} description="Lengkapi detail katalog buku. Semua field diperlukan." onClose={saving ? undefined : formModal.close} size="max-w-3xl">
            <BookForm categories={categories} initialData={selectedBook} saving={saving} onCancel={formModal.close} onSubmit={handleSubmit} onCreateCategory={createCategoryFromSubject} />
          </Modal>

          <ConfirmModal isOpen={confirmModal.isOpen} title="Hapus Buku?" message={`Anda akan menghapus "${selectedBook?.title || ''}". Tindakan ini tidak dapat dibatalkan.`} loading={deleting} onCancel={confirmModal.close} onConfirm={handleDelete} />
        </>
      ) : null}
    </div>
  );
}
