import { useEffect, useState } from 'react';

const initialForm = {
  name: '',
  email: '',
  role: 'user',
  status: 'active',
  password: '',
};

export function UserForm({ initialData, saving, onCancel, onSubmit }) {
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name ?? '',
        email: initialData.email ?? '',
        role: initialData.role ?? 'user',
        status: initialData.status ?? 'active',
        password: '',
      });
      return;
    }

    setForm(initialForm);
  }, [initialData]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="label">Nama</label>
        <input className="input" type="text" value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Nama lengkap pengguna" required />
      </div>

      <div>
        <label className="label">Email</label>
        <input className="input" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} placeholder="pengguna@azuralibrary.com" required />
      </div>

      <div>
        <label className="label">Password {initialData ? '(kosongkan jika tidak diubah)' : ''}</label>
        <input className="input" type="password" value={form.password} onChange={(event) => updateField('password', event.target.value)} placeholder="Minimal 6 karakter" required={initialData ? false : true} minLength="6" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label">Peran</label>
          <select className="input" value={form.role} onChange={(event) => updateField('role', event.target.value)}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div>
          <label className="label">Status</label>
          <select className="input" value={form.status} onChange={(event) => updateField('status', event.target.value)}>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
          Batal
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Menyimpan...' : initialData ? 'Simpan Perubahan' : 'Tambah Pengguna'}
        </button>
      </div>
    </form>
  );
}
