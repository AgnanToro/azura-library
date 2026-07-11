import { useMemo, useState } from 'react';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../api/categories';
import { getBooks } from '../api/books';
import { CategoryForm } from '../components/CategoryForm.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { Icon } from '../components/Icons.jsx';
import { CardSkeletonGrid } from '../components/LoadingSkeleton.jsx';
import { Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync';
import { useDisclosure } from '../hooks/useDisclosure';
import { getItemId } from '../utils/data';

export default function Categories() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const { showToast } = useToast();
  const { data: categories, loading, error, refetch } = useAsync(() => getCategories(), []);
  const { data: books } = useAsync(() => getBooks(), []);
  const formModal = useDisclosure(false);
  const confirmModal = useDisclosure(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const bookCountMap = useMemo(() => {
    const map = new Map();
    books.forEach((book) => {
      const categoryId = String(book.categoryId ?? book.category?.id ?? book.category?._id ?? '');
      map.set(categoryId, (map.get(categoryId) || 0) + 1);
    });
    return map;
  }, [books]);

  function openCreateModal() {
    setSelectedCategory(null);
    formModal.open();
  }

  function openEditModal(category) {
    setSelectedCategory(category);
    formModal.open();
  }

  function openDeleteModal(category) {
    setSelectedCategory(category);
    confirmModal.open();
  }

  async function handleSubmit(payload) {
    setSaving(true);
    try {
      if (selectedCategory) {
        await updateCategory(getItemId(selectedCategory), payload);
        showToast({ title: 'Kategori diperbarui', message: `${payload.name} telah disimpan.` });
      } else {
        await createCategory(payload);
        showToast({ title: 'Kategori dibuat', message: `${payload.name} siap digunakan.` });
      }
      formModal.close();
      await refetch();
    } catch (requestError) {
      showToast({ title: 'Gagal menyimpan', message: requestError.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedCategory) {
      return;
    }

    setDeleting(true);
    try {
      await deleteCategory(getItemId(selectedCategory));
      showToast({ title: 'Kategori dihapus', message: `${selectedCategory.name} telah dihapus.` });
      confirmModal.close();
      setSelectedCategory(null);
      await refetch();
    } catch (requestError) {
      showToast({ title: 'Gagal menghapus', message: requestError.message, type: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  if (error) {
    return <ErrorState message={error.message ?? error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-main">Kategori Buku</h2>
          <p className="mt-1 text-sm text-muted">Kelola klasifikasi buku perpustakaan Anda.</p>
        </div>
        {isAdmin ? (
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            <Icon name="plus" className="h-5 w-5" />
            Tambah Kategori
          </button>
        ) : null}
      </div>

      {loading ? (
        <CardSkeletonGrid count={8} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="categories"
          title="Belum ada kategori"
          description={isAdmin ? 'Buat kategori pertama Anda agar buku dapat dikelompokkan.' : 'Belum ada kategori tersedia.'}
          action={
            isAdmin ? (
              <button type="button" className="btn-primary" onClick={openCreateModal}>
                <Icon name="plus" className="h-5 w-5" />
                Buat Kategori
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-4 xl:grid-cols-3">
          {categories.map((category) => {
            const categoryId = String(getItemId(category));
            const bookCount = bookCountMap.get(categoryId) || 0;

            return (
              <div key={categoryId} className="card card-hover group p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-soft bg-gradient-to-br from-primary/20 to-secondary/20 text-slate-700 shadow-glow dark:text-white">
                    <Icon name="categories" className="h-6 w-6" />
                  </div>
                  {isAdmin ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openEditModal(category)} className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-primary/40 hover:bg-primary/10 hover:text-primary dark:bg-white/5 dark:text-slate-100">
                        <Icon name="edit" className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => openDeleteModal(category)} className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger dark:bg-white/5 dark:text-slate-100">
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="mt-6 space-y-3">
                  <h3 className="text-lg font-bold text-main transition-colors group-hover:text-primary">{category.name}</h3>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-muted">Jumlah buku</p>
                    <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{bookCount}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${Math.min(100, Math.max(14, bookCount * 12))}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isAdmin ? (
        <>
          <Modal isOpen={formModal.isOpen} title={selectedCategory ? 'Edit Kategori' : 'Buat Kategori'} description="Gunakan nama kategori yang jelas agar pencarian lebih rapi." onClose={saving ? undefined : formModal.close}>
            <CategoryForm initialData={selectedCategory} saving={saving} onCancel={formModal.close} onSubmit={handleSubmit} />
          </Modal>

          <ConfirmModal isOpen={confirmModal.isOpen} title="Hapus Kategori?" message={`Anda akan menghapus "${selectedCategory?.name || ''}".`} loading={deleting} onCancel={confirmModal.close} onConfirm={handleDelete} />
        </>
      ) : null}
    </div>
  );
}
