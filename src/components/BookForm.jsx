import { useEffect, useState } from 'react';
import { enrichOpenLibrarySearchResults, getOpenLibraryBookBundle, searchOpenLibrary } from '../api/openLibrary';
import { Icon } from './Icons.jsx';
import { getItemId } from '../utils/data';

const initialValues = {
  title: '',
  author: '',
  publicationDate: '',
  publisher: '',
  numberOfPages: '',
  categoryId: '',
  coverUrl: '',
  description: '',
  isbn: '',
  contentData: '',
  contentName: '',
  contentType: '',
};

function normalizeDate(value) {
  if (!value) {
    return '';
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function BookForm({ categories, initialData, saving, onCancel, onSubmit, onCreateCategory }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [subjectSuggestions, setSubjectSuggestions] = useState([]);
  const [applyingBookId, setApplyingBookId] = useState('');
  const [contentError, setContentError] = useState('');

  useEffect(() => {
    setValues({
      title: initialData?.title ?? '',
      author: initialData?.author ?? '',
      publicationDate: normalizeDate(initialData?.publicationDate),
      publisher: initialData?.publisher ?? '',
      numberOfPages: initialData?.numberOfPages ?? '',
      categoryId: initialData?.categoryId ?? initialData?.category?.id ?? initialData?.category?._id ?? '',
      coverUrl: initialData?.coverUrl ?? '',
      description: initialData?.description ?? '',
      isbn: initialData?.isbn ?? '',
      contentData: initialData?.contentData ?? '',
      contentName: initialData?.contentName ?? '',
      contentType: initialData?.contentType ?? '',
    });
    setErrors({});
    setSearchResults([]);
    setSearchError('');
    setHasSearched(false);
    setSearchKeyword(initialData?.title ?? '');
    setSubjectSuggestions([]);
    setApplyingBookId('');
    setContentError('');
  }, [initialData]);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleCoverFile(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setSearchError('Pilih file gambar untuk cover buku.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setSearchError('Ukuran cover maksimal 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => updateField('coverUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  function handleContentFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['application/pdf', 'application/epub+zip'].includes(file.type)) {
      setContentError('Format tidak didukung. Pilih file PDF atau EPUB.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setContentError(`Ukuran file ${Math.ceil(file.size / 1024 / 1024)} MB melebihi batas maksimal 10 MB.`);
      return;
    }
    setContentError('');
    const reader = new FileReader();
    reader.onload = () => setValues((current) => ({ ...current, contentData: String(reader.result || ''), contentName: file.name, contentType: file.type }));
    reader.readAsDataURL(file);
  }
  function findCategoryFromSubjects(subjects) {
    const normalizedSubjects = subjects.map((subject) => subject.trim().toLowerCase());

    return categories.find((category) => {
      const normalizedName = category.name.trim().toLowerCase();
      return normalizedSubjects.some((subject) => subject.includes(normalizedName) || normalizedName.includes(subject));
    })?.id || '';
  }

  async function handleSearch(event) {
    event.preventDefault();

    if (!searchKeyword.trim()) {
      setSearchError('Masukkan judul buku terlebih dahulu.');
      setSearchResults([]);
      setHasSearched(true);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSearchError('Koneksi internet diperlukan untuk mencari dari Open Library. Nyalakan data atau Wi-Fi lalu coba lagi.');
      setSearchResults([]);
      setHasSearched(true);
      return;
    }

    setSearchLoading(true);
    setSearchError('');
    setHasSearched(true);

    try {
      const results = await searchOpenLibrary(searchKeyword);
      const enrichedResults = await enrichOpenLibrarySearchResults(results);
      setSearchResults(enrichedResults);
    } catch (requestError) {
      setSearchError('Tidak dapat terhubung ke Open Library. Periksa koneksi internet lalu coba lagi.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }

  async function applyOpenLibraryBook(book) {
    setSearchError('');
    setApplyingBookId(book.id);

    setValues((current) => ({
      ...current,
      title: book.title || current.title,
      author: book.author || current.author,
      publicationDate: normalizeDate(book.publicationDate) || current.publicationDate,
      publisher: book.publisher || current.publisher,
      numberOfPages: book.numberOfPages || current.numberOfPages,
      coverUrl: book.coverUrl || current.coverUrl,
    }));
    setErrors((current) => ({
      ...current,
      title: undefined,
      author: undefined,
      publicationDate: undefined,
      publisher: undefined,
      numberOfPages: undefined,
    }));

    try {
      const detail = await getOpenLibraryBookBundle({
        workKey: book.openLibraryKey,
        editionKey: book.editionKey,
      });
      const subjects = detail.subjects?.length ? detail.subjects : book.subjects || [];
      let suggestedCategoryId = findCategoryFromSubjects(subjects);

      if (!suggestedCategoryId && subjects[0] && onCreateCategory) {
        const createdCategory = await onCreateCategory(subjects[0]);
        suggestedCategoryId = getItemId(createdCategory) || '';
      }

      setValues((current) => ({
        ...current,
        publisher: detail.publisher || current.publisher,
        numberOfPages: detail.numberOfPages || current.numberOfPages,
        publicationDate: normalizeDate(detail.publicationDate) || current.publicationDate,
        description: detail.description || current.description,
        isbn: detail.isbn || current.isbn,
        categoryId: current.categoryId || suggestedCategoryId,
      }));
      setSubjectSuggestions(subjects);
    } catch (requestError) {
      setSearchError(`${requestError.message} Data utama buku tetap sudah terisi.`);
    } finally {
      setApplyingBookId('');
    setContentError('');
    }
  }

  function validate() {
    const nextErrors = {};

    if (!values.title.trim()) {
      nextErrors.title = 'Title is required.';
    }

    if (!values.author.trim()) {
      nextErrors.author = 'Author is required.';
    }

    if (!values.publicationDate) {
      nextErrors.publicationDate = 'Publication date is required.';
    }

    if (!values.publisher.trim()) {
      nextErrors.publisher = 'Publisher is required.';
    }

    if (!values.numberOfPages) {
      nextErrors.numberOfPages = 'Number of pages is required.';
    } else if (Number(values.numberOfPages) < 1) {
      nextErrors.numberOfPages = 'Number of pages must be at least 1.';
    }

    if (!values.categoryId) {
      nextErrors.categoryId = 'Category is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    onSubmit({
      title: values.title.trim(),
      author: values.author.trim(),
      publicationDate: values.publicationDate,
      publisher: values.publisher.trim(),
      numberOfPages: Number(values.numberOfPages),
      categoryId: values.categoryId,
      coverUrl: values.coverUrl.trim(),
      description: values.description.trim(),
      isbn: values.isbn.trim(),
      contentData: values.contentData,
      contentName: values.contentName,
      contentType: values.contentType,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-[28px] border border-soft bg-gradient-to-br from-primary/10 via-secondary/5 to-transparent p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-main">Cari dari Open Library</h3>
            <p className="mt-1 text-sm text-muted">Cari judul buku lalu gunakan datanya untuk mengisi form secara otomatis.</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              className="input pl-11"
              value={searchKeyword}
              placeholder="Contoh: Atomic Habits"
              disabled={saving || searchLoading}
              onChange={(event) => setSearchKeyword(event.target.value)}
            />
          </div>
          <button type="button" className="btn-primary min-w-[140px]" disabled={saving || searchLoading} onClick={handleSearch}>
            <Icon name="search" className="h-4 w-4" />
            {searchLoading ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {searchError ? (
          <div className="mt-4 rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm font-semibold text-danger">
            {searchError}
          </div>
        ) : null}

        {searchLoading ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="card-surface skeleton h-40 rounded-3xl border" />
            ))}
          </div>
        ) : null}

        {!searchLoading && searchResults.length > 0 ? (
          <div className="mt-4 max-h-[28rem] overflow-y-auto pr-1">
            <div className="grid gap-4 md:grid-cols-2">
            {searchResults.map((book) => (
              <article key={book.id} className="card-surface flex gap-4 rounded-3xl border p-4">
                <div className="flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-soft bg-gradient-to-br from-slate-200 to-white dark:from-slate-800 dark:to-slate-950">
                  {book.coverUrl ? (
                    <img src={book.coverUrl} alt={book.title} className="h-full w-full object-cover" />
                  ) : (
                    <Icon name="books" className="h-8 w-8 text-slate-400 dark:text-slate-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 text-base font-extrabold text-main">{book.title}</h4>
                  <p className="mt-1 text-sm text-muted">{book.author || 'Penulis tidak tersedia'}</p>
                  <div className="mt-3 space-y-1 text-xs text-muted">
                    <p className="truncate">Publisher: {book.publisher || '-'}</p>
                    <p>Published: {book.publicationDateLabel}</p>
                    <p>Pages: {book.numberOfPages || '-'}</p>
                  </div>
                  <button type="button" className="btn-primary mt-4 w-full" disabled={searchLoading || applyingBookId === book.id} onClick={() => applyOpenLibraryBook(book)}>
                    {applyingBookId === book.id ? 'Mengisi Form...' : 'Gunakan Data Ini'}
                  </button>
                </div>
              </article>
            ))}
            </div>
          </div>
        ) : null}

        {!searchLoading && hasSearched && !searchError && searchResults.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-soft p-6 text-center">
            <p className="text-sm font-semibold text-main">Buku tidak ditemukan.</p>
            <p className="mt-1 text-sm text-muted">Coba kata kunci lain atau ketik judul yang lebih spesifik.</p>
          </div>
        ) : null}
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="book-title" className="label">
            Title
          </label>
          <input
            id="book-title"
            className="input"
            value={values.title}
            placeholder="The Psychology of Money"
            disabled={saving}
            onChange={(event) => updateField('title', event.target.value)}
          />
          {errors.title ? <p className="error-text">{errors.title}</p> : null}
        </div>
        <div>
          <label htmlFor="book-author" className="label">
            Author
          </label>
          <input
            id="book-author"
            className="input"
            value={values.author}
            placeholder="Morgan Housel"
            disabled={saving}
            onChange={(event) => updateField('author', event.target.value)}
          />
          {errors.author ? <p className="error-text">{errors.author}</p> : null}
        </div>
        <div>
          <label htmlFor="book-publisher" className="label">
            Publisher
          </label>
          <input
            id="book-publisher"
            className="input"
            value={values.publisher}
            placeholder="Harriman House"
            disabled={saving}
            onChange={(event) => updateField('publisher', event.target.value)}
          />
          {errors.publisher ? <p className="error-text">{errors.publisher}</p> : null}
        </div>
        <div>
          <label htmlFor="book-pages" className="label">
            Number of pages
          </label>
          <input
            id="book-pages"
            type="number"
            min="1"
            className="input"
            value={values.numberOfPages}
            placeholder="256"
            disabled={saving}
            onChange={(event) => updateField('numberOfPages', event.target.value)}
          />
          {errors.numberOfPages ? <p className="error-text">{errors.numberOfPages}</p> : null}
        </div>
        <div>
          <label htmlFor="book-date" className="label">
            Publication date
          </label>
          <input
            id="book-date"
            type="date"
            className="input"
            value={values.publicationDate}
            disabled={saving}
            onChange={(event) => updateField('publicationDate', event.target.value)}
          />
          {errors.publicationDate ? <p className="error-text">{errors.publicationDate}</p> : null}
        </div>
        <div>
          <label htmlFor="book-category" className="label">
            Category
          </label>
          <select
            id="book-category"
            className="input"
            value={values.categoryId}
            disabled={saving}
            onChange={(event) => updateField('categoryId', event.target.value)}
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={getItemId(category)} value={getItemId(category)}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId ? <p className="error-text">{errors.categoryId}</p> : null}
          {subjectSuggestions.length > 0 ? <p className="mt-2 text-xs text-muted">Kategori akan dipilih dari subject Open Library. Jika belum ada, kategori pertama akan dibuat otomatis.</p> : null}
        </div>
        <div>
          <label htmlFor="book-isbn" className="label">
            ISBN
          </label>
          <input
            id="book-isbn"
            className="input"
            value={values.isbn}
            placeholder="9780735211292"
            disabled={saving}
            onChange={(event) => updateField('isbn', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="book-cover" className="label">
            Upload Cover
          </label>
          <input id="book-cover" type="file" accept="image/*" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-primary" disabled={saving} onChange={handleCoverFile} />
          <p className="mt-2 text-xs text-muted">PNG, JPG, atau WebP maksimal 2 MB. Cover dari Open Library juga akan disimpan saat buku dibuat.</p>
        </div>
      </div>

      <div className="rounded-3xl border border-soft bg-white/60 p-4 dark:bg-white/5">
        <label htmlFor="book-content" className="label">Isi Buku</label>
        <input id="book-content" type="file" accept="application/pdf,application/epub+zip,.pdf,.epub" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-primary" disabled={saving} onChange={handleContentFile} />
        <p className="mt-2 text-xs text-muted">Opsional. PDF dapat dibaca dari katalog, EPUB tersedia untuk diunduh. Maksimal 10 MB.</p>
        {contentError ? <p className="mt-3 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm font-semibold text-danger">{contentError}</p> : null}
        {values.contentName && !contentError ? <p className="mt-3 flex items-center gap-2 text-sm font-bold text-primary"><Icon name="file" className="h-4 w-4" />{values.contentName}</p> : null}
      </div>
      {values.coverUrl ? (
        <div className="flex items-center gap-4 rounded-3xl border border-soft bg-white/60 p-4 dark:bg-white/5">
          <img src={values.coverUrl} alt="Preview cover buku" className="h-24 w-16 rounded-xl border border-soft object-cover" />
          <div>
            <p className="font-bold text-main">Preview Cover</p>
            <p className="mt-1 text-sm text-muted">Cover ini akan disimpan bersama data buku agar tetap tersedia di katalog.</p>
          </div>
        </div>
      ) : null}

      <div>
        <label htmlFor="book-description" className="label">
          Description
        </label>
        <textarea
          id="book-description"
          className="input min-h-[132px] resize-y py-3"
          value={values.description}
          placeholder="Deskripsi buku akan muncul di sini jika tersedia dari Open Library."
          disabled={saving}
          onChange={(event) => updateField('description', event.target.value)}
        />
      </div>

      {subjectSuggestions.length > 0 ? (
        <div className="rounded-3xl border border-soft bg-white/60 p-4 dark:bg-white/5">
          <p className="text-sm font-bold text-main">Saran subject dari Open Library</p>
          <p className="mt-1 text-sm text-muted">Subject ini dipakai untuk memilih kategori atau membuat kategori baru bila belum tersedia.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {subjectSuggestions.map((subject) => (
              <span key={subject} className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                {subject}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : initialData ? 'Save changes' : 'Create book'}
        </button>
      </div>
    </form>
  );
}
