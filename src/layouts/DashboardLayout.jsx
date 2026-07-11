import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getBooks } from '../api/books';
import { getCategories } from '../api/categories';
import { Icon } from '../components/Icons.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const getNavigation = (role) => {
  const base = [
    { label: 'Dashboard', href: '/dashboard', icon: 'dashboard', end: true },
    { label: 'Buku', href: '/books', icon: 'books' },
    { label: 'Kategori', href: '/categories', icon: 'categories' },
    { label: 'Favorit', href: '/favorites', icon: 'heart' },
    { label: 'Pengaturan', href: '/settings', icon: 'settings' },
  ];

  if (role === 'admin') {
    base.push({ label: 'Pengguna', href: '/users', icon: 'users' });
  }

  return base;
};

const pageMeta = {
  '/dashboard': {
    eyebrow: 'Overview',
    title: 'Dashboard',
    description: 'Ringkasan aktivitas dan status katalog perpustakaan saat ini.',
  },
  '/categories': {
    eyebrow: 'Taksonomi',
    title: 'Kategori',
    description: 'Kelola dan temukan struktur kategori untuk katalog buku Anda.',
  },
  '/books': {
    eyebrow: 'Katalog',
    title: 'Buku',
    description: 'Jelajahi, cari, dan kelola semua koleksi buku perpustakaan.',
  },
  '/users': {
    eyebrow: 'Akses',
    title: 'Pengguna',
    description: 'Kelola pengguna yang memiliki akses ke sistem perpustakaan.',
  },
  '/settings': {
    eyebrow: 'Preferensi',
    title: 'Pengaturan',
    description: 'Sesuaikan pengalaman Azura untuk akun Anda.',
  },
  '/favorites': {
    eyebrow: 'Pilihan Anda',
    title: 'Buku Favorit',
    description: 'Koleksi buku yang Anda tandai untuk dibaca kembali.',
  },
};

function getPageMeta(pathname) {
  if (pageMeta[pathname]) {
    return pageMeta[pathname];
  }

  if (pathname.startsWith('/books/') && pathname !== '/books') {
    return {
      eyebrow: 'Detail Buku',
      title: 'Detail Buku',
      description: 'Informasi lengkap mengenai buku yang dipilih.',
    };
  }

  return pageMeta['/dashboard'];
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-glow">
        <Icon name="books" className="h-6 w-6" />
      </div>
      <div>
        <p className="text-base font-extrabold tracking-tight text-main">Azura Library</p>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Digital</p>
      </div>
    </div>
  );
}

function Navigation({ role, onNavigate }) {
  const navigation = getNavigation(role);

  return (
    <nav className="space-y-2">
      {navigation.map((item) => (
        <NavLink
          key={item.href}
          to={item.href}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition duration-300 ${
              isActive
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-primary/20'
                : 'text-muted hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-main dark:hover:text-white'
            }`
          }
        >
          <Icon name={item.icon} className="h-5 w-5 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="card-surface mt-auto rounded-[24px] border p-4 shadow-lg backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-sm font-bold text-white shadow-glow">
            {user?.avatar}
          </div>
          <div>
            <p className="text-sm font-bold text-main">{user?.name}</p>
            <p className="text-xs capitalize text-muted">{user?.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-xl p-2 text-muted transition hover:bg-danger/10 hover:text-danger"
          title="Logout"
        >
          <Icon name="logout" className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

function Sidebar({ role, mobile = false, onClose }) {
  return (
    <aside
      className={mobile ? 'flex h-full w-[280px] flex-col border-r border-soft card-surface p-5 shadow-2xl' : 'fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-soft card-surface p-5 lg:flex'}
    >
      <Brand />
      <div className="mt-10 flex-1">
        <p className="mb-3 px-3 text-xs font-bold uppercase tracking-[0.2em] text-muted">Menu</p>
        <Navigation role={role} onNavigate={onClose} />
      </div>
      <SidebarProfile />
    </aside>
  );
}

function createBookFileUrl(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] || 'application/pdf';
  const raw = atob(base64 || '');
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}
function Topbar({ onOpenSidebar }) {
  const { user } = useAuth();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    Promise.all([getBooks(), getCategories()]).then(([books, categories]) => {
      const items = [];
      if (books[0]) items.push({ title: 'Koleksi terbaru', message: books[0].title });
      if (categories.length) items.push({ title: 'Kategori tersedia', message: `${categories.length} kategori untuk dijelajahi` });
      setNotifications(items);
    }).catch(() => setNotifications([]));
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-soft card-surface px-4 py-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 lg:gap-4">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex rounded-xl border border-soft bg-white/70 p-2.5 text-main shadow-sm transition hover:border-primary/40 hover:text-primary dark:bg-white/5 lg:hidden"
          aria-label="Buka menu"
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>

        <div className="relative flex-1 max-w-xl">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            className="input h-12 rounded-2xl border-soft bg-white/80 pl-11 pr-4 dark:bg-black/20"
            placeholder="Cari buku, penulis, penerbit..."
          />
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle className="rounded-xl border border-soft bg-white/70 p-2.5 text-main shadow-sm dark:bg-white/5" />
          <div className="relative">
            <button type="button" onClick={() => setNotificationOpen((current) => !current)} className="relative rounded-xl border border-soft bg-white/70 p-2.5 text-main shadow-sm transition hover:border-primary/40 hover:text-primary dark:bg-white/5" aria-label="Notifikasi">
              <Icon name="bell" className="h-5 w-5" />
              {notifications.length ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-primary" /> : null}
            </button>
            {notificationOpen ? <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-80 rounded-2xl border border-soft bg-white p-3 shadow-2xl dark:bg-slate-900"><div className="mb-2 flex items-center justify-between px-2"><p className="font-bold text-main">Notifikasi</p><button type="button" className="text-xs font-bold text-primary" onClick={() => setNotificationOpen(false)}>Tutup</button></div>{notifications.length ? notifications.map((item) => <div key={item.title} className="rounded-xl p-3 hover:bg-slate-900/5 dark:hover:bg-white/5"><p className="text-sm font-bold text-main">{item.title}</p><p className="mt-1 text-xs text-muted">{item.message}</p></div>) : <p className="p-3 text-sm text-muted">Belum ada pembaruan baru.</p>}</div> : null}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-soft bg-white/70 px-3 py-2 shadow-sm dark:bg-white/5">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold text-main">{user?.name}</p>
              <p className="text-xs capitalize text-muted">{user?.role}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-sm font-bold text-white shadow-glow">
              {user?.avatar}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function DashboardLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [readerBook, setReaderBook] = useState(null);
  const [readerFileUrl, setReaderFileUrl] = useState('');
  const meta = getPageMeta(location.pathname);
  const readerMatch = location.pathname.match(/^\/books\/([^/]+)\/view$/);

  useEffect(() => {
    if (!readerMatch) { setReaderBook(null); setReaderFileUrl(''); return undefined; }
    let active = true;
    let objectUrl = '';
    getBooks().then((books) => {
      const book = books.find((item) => item.id === readerMatch[1]) || null;
      if (!active) return;
      setReaderBook(book);
      if (book?.contentData) { objectUrl = createBookFileUrl(book.contentData); setReaderFileUrl(objectUrl); }
    }).catch(() => { if (active) { setReaderBook(null); setReaderFileUrl(''); } });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [location.pathname]);

  return (
    <div className="app-shell min-h-screen text-main">
      <Sidebar role={user?.role} />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            aria-label="Tutup menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-fit">
            <Sidebar role={user?.role} mobile onClose={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="min-h-screen lg:ml-[260px]">
        <Topbar onOpenSidebar={() => setMobileOpen(true)} />

        <main className="px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
          <section className="animate-fadeIn space-y-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.24em] text-primary">{meta.eyebrow}</p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-main sm:text-4xl xl:text-5xl">{readerBook?.title || meta.title}</h1>
                  <p className="mt-3 max-w-3xl text-sm leading-6 text-muted sm:text-base">{readerBook ? `${readerBook.author} · ${readerBook.publisher || 'Koleksi Azura'}` : meta.description}</p>
                </div>
                {readerBook && readerFileUrl ? <div className="flex shrink-0 flex-wrap gap-2"><a href={readerFileUrl} download={readerBook.contentName || `${readerBook.title}.pdf`} className="btn-secondary"><Icon name="file" className="h-4 w-4" />Unduh</a><a href={readerFileUrl} target="_blank" rel="noreferrer" className="btn-primary"><Icon name="external" className="h-4 w-4" />Buka Tab Baru</a></div> : null}
              </div>
            </div>
            <div className="relative z-10 animate-fadeIn">
              <Outlet />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
