function normalizePublishedDate(year) {
  return year ? `${year}-01-01` : '';
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function getDescriptionValue(description) {
  if (typeof description === 'string') return description;
  if (description && typeof description.value === 'string') return description.value;
  return '';
}

function getEditionMetadata(payload = {}) {
  return {
    publisher: normalizeArray(payload.publishers)[0] || '',
    numberOfPages: Number(payload.number_of_pages) || '',
    isbn: normalizeArray(payload.isbn_13)[0] || normalizeArray(payload.isbn_10)[0] || '',
    publicationDate: payload.publish_date || '',
  };
}

function metadataScore(metadata) {
  return Number(Boolean(metadata.publisher)) + Number(Boolean(metadata.numberOfPages)) + Number(Boolean(metadata.isbn));
}

export async function searchOpenLibrary(keyword) {
  const query = String(keyword || '').trim();
  if (!query) return [];
  const response = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12`);
  if (!response.ok) throw new Error('Gagal mengambil data dari Open Library.');
  const payload = await response.json();
  return normalizeArray(payload.docs).map((doc) => ({
    id: doc.key || `${doc.title}-${doc.cover_i || 'book'}`,
    title: doc.title || '',
    author: normalizeArray(doc.author_name).join(', '),
    publisher: normalizeArray(doc.publisher)[0] || '',
    publicationDate: normalizePublishedDate(doc.first_publish_year),
    publicationDateLabel: doc.first_publish_year ? String(doc.first_publish_year) : '-',
    numberOfPages: doc.number_of_pages_median || '',
    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : '',
    openLibraryKey: doc.key || '',
    editionKey: normalizeArray(doc.edition_key)[0] || '',
    subjects: normalizeArray(doc.subject).slice(0, 5),
  }));
}

async function getEdition(editionKey) {
  if (!editionKey) return {};
  const response = await fetch(`https://openlibrary.org/books/${editionKey}.json`);
  if (!response.ok) return {};
  return getEditionMetadata(await response.json());
}

async function getBestWorkEdition(workKey) {
  if (!workKey) return {};
  const response = await fetch(`https://openlibrary.org${workKey}/editions.json?limit=50`);
  if (!response.ok) return {};
  const editions = normalizeArray((await response.json()).entries);
  return editions.map(getEditionMetadata).sort((left, right) => metadataScore(right) - metadataScore(left))[0] || {};
}

export async function getOpenLibraryBookDetail(workKey) {
  if (!workKey) return { description: '', subjects: [] };
  const response = await fetch(`https://openlibrary.org${workKey}.json`);
  if (!response.ok) throw new Error('Gagal mengambil detail buku dari Open Library.');
  const payload = await response.json();
  return { description: getDescriptionValue(payload.description), subjects: normalizeArray(payload.subjects).slice(0, 8) };
}

export async function getOpenLibraryBookBundle({ workKey, editionKey }) {
  const [workDetail, selectedEdition, bestEdition] = await Promise.all([getOpenLibraryBookDetail(workKey), getEdition(editionKey), getBestWorkEdition(workKey)]);
  const edition = metadataScore(bestEdition) >= metadataScore(selectedEdition) ? bestEdition : selectedEdition;
  return { ...workDetail, ...edition };
}
export async function enrichOpenLibrarySearchResults(results) {
  return Promise.all(normalizeArray(results).map(async (book) => {
    if (book.publisher && book.numberOfPages && book.isbn) return book;
    try {
      const edition = await getBestWorkEdition(book.openLibraryKey);
      return {
        ...book,
        publisher: book.publisher || edition.publisher || '',
        numberOfPages: book.numberOfPages || edition.numberOfPages || '',
        publicationDate: book.publicationDate || normalizePublishedDate(edition.publicationDate?.match(/^\d{4}/)?.[0]),
        publicationDateLabel: book.publicationDateLabel !== '-' ? book.publicationDateLabel : edition.publicationDate || '-',
        isbn: edition.isbn || '',
      };
    } catch {
      return book;
    }
  }));
}