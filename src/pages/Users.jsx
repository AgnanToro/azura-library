import { useState } from 'react';
import { createUser, deleteUser, getUsers, updateUser } from '../api/users';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { Icon } from '../components/Icons.jsx';
import { CardSkeletonGrid } from '../components/LoadingSkeleton.jsx';
import { Modal } from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { UserForm } from '../components/UserForm.jsx';
import { useAsync } from '../hooks/useAsync';
import { useDisclosure } from '../hooks/useDisclosure';
import { getItemId } from '../utils/data';

export default function Users() {
  const { showToast } = useToast();
  const { data: users, loading, error, refetch } = useAsync(() => getUsers(), []);
  const formModal = useDisclosure(false);
  const confirmModal = useDisclosure(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function openCreateModal() {
    setSelectedUser(null);
    formModal.open();
  }

  function openEditModal(user) {
    setSelectedUser(user);
    formModal.open();
  }

  function openDeleteModal(user) {
    setSelectedUser(user);
    confirmModal.open();
  }

  async function handleSubmit(payload) {
    setSaving(true);
    try {
      if (selectedUser) {
        await updateUser(getItemId(selectedUser), payload);
        showToast({ title: 'Pengguna diperbarui', message: `${payload.name} telah disimpan.` });
      } else {
        await createUser(payload);
        showToast({ title: 'Pengguna ditambahkan', message: `${payload.name} siap menggunakan sistem.` });
      }
      formModal.close();
      setSelectedUser(null);
      await refetch();
    } catch (requestError) {
      showToast({ title: 'Gagal menyimpan', message: requestError.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedUser) {
      return;
    }

    setDeleting(true);
    try {
      await deleteUser(getItemId(selectedUser));
      showToast({ title: 'Pengguna dihapus', message: `${selectedUser.name} telah dihapus.` });
      confirmModal.close();
      setSelectedUser(null);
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
          <h2 className="text-xl font-extrabold text-main">Daftar Pengguna</h2>
          <p className="mt-1 text-sm text-muted">Pantau akun yang memiliki akses ke Azura Library.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreateModal}>
          <Icon name="plus" className="h-5 w-5" />
          Tambah Pengguna
        </button>
      </div>

      {loading ? (
        <CardSkeletonGrid count={4} />
      ) : users.length === 0 ? (
        <EmptyState
          icon="users"
          title="Belum ada pengguna"
          description="Tambahkan akun admin atau user untuk mulai mengelola akses sistem."
          action={
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <Icon name="plus" className="h-5 w-5" />
              Tambah Pengguna
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {users.map((user) => {
            const isAdmin = user.role === 'admin';
            const isActive = user.status === 'active';
            const isProtected = user.email === 'admin@azuralibrary.com';

            return (
              <div key={user.id} className="card card-hover p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-white font-bold shadow-glow">{user.name.charAt(0)}</div>
                    <div>
                      <h3 className="text-base font-bold text-main">{user.name}</h3>
                      <p className="text-sm text-muted">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${isAdmin ? 'border-primary/20 bg-primary/10 text-primary' : 'border-soft bg-white/70 text-muted dark:bg-white/5'}`}>{isAdmin ? 'Admin' : 'User'}</span>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openEditModal(user)} className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-primary/40 hover:bg-primary/10 hover:text-primary dark:bg-white/5 dark:text-slate-100" title="Edit pengguna">
                        <Icon name="edit" className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => openDeleteModal(user)} className="rounded-xl border border-soft bg-white/70 p-2 text-slate-800 transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/5 dark:text-slate-100" title={isProtected ? 'Admin utama tidak bisa dihapus' : 'Hapus pengguna'} disabled={isProtected}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="card-surface rounded-2xl border p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Status</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className={`h-2.5 w-2.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                      <span className="text-sm font-semibold capitalize text-main">{user.status}</span>
                    </div>
                  </div>
                  <div className="card-surface rounded-2xl border p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Login Terakhir</p>
                    <p className="mt-2 text-sm font-semibold text-main">{user.lastLogin}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={formModal.isOpen} title={selectedUser ? 'Edit Pengguna' : 'Tambah Pengguna'} description="Atur peran dan status akun yang dapat mengakses Azura Library." onClose={saving ? undefined : formModal.close}>
        <UserForm initialData={selectedUser} saving={saving} onCancel={formModal.close} onSubmit={handleSubmit} />
      </Modal>

      <ConfirmModal isOpen={confirmModal.isOpen} title="Hapus Pengguna?" message={`Anda akan menghapus "${selectedUser?.name || ''}" dari daftar akses.`} loading={deleting} onCancel={confirmModal.close} onConfirm={handleDelete} />
    </div>
  );
}
