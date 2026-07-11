import { useState } from 'react';
import { updateUser } from '../api/users';
import { Icon } from '../components/Icons.jsx';
import { useToast } from '../components/Toast.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Settings() {
  const { user, updateSessionUser } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState({ name: user.name || '', email: user.email || '', password: '' });
  const [saving, setSaving] = useState(false);
  function change(field, value) { setProfile((current) => ({ ...current, [field]: value })); }
  async function submit(event) { event.preventDefault(); setSaving(true); try { const updated = await updateUser(user.id, { name: profile.name, email: profile.email, role: user.role, status: user.status || 'active', password: profile.password }); updateSessionUser(updated); setProfile((current) => ({ ...current, password: '' })); showToast({ title: 'Profil diperbarui', message: 'Data akun Anda telah disimpan.' }); } catch (error) { showToast({ title: 'Gagal memperbarui profil', message: error.message, type: 'error' }); } finally { setSaving(false); } }
  return <div className="mx-auto max-w-3xl"><form onSubmit={submit} className="card p-6 sm:p-8"><div className="flex items-center gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon name="profile" className="h-6 w-6" /></div><div><h2 className="text-xl font-extrabold text-main">Profil akun</h2><p className="mt-1 text-sm text-muted">Kelola informasi akun dan keamanan Anda.</p></div></div><div className="mt-8 grid gap-5 sm:grid-cols-2"><div><label className="label">Nama</label><input className="input" value={profile.name} onChange={(event) => change('name', event.target.value)} required /></div><div><label className="label">Email</label><input type="email" className="input" value={profile.email} onChange={(event) => change('email', event.target.value)} required /></div><div className="sm:col-span-2"><label className="label">Password baru</label><input type="password" minLength="6" className="input" value={profile.password} onChange={(event) => change('password', event.target.value)} placeholder="Kosongkan jika tidak ingin mengubah password" /></div></div><div className="mt-7 flex justify-end"><button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</button></div></form></div>;
}