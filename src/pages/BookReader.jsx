import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getBooks } from '../api/books';
import { EmptyState } from '../components/EmptyState.jsx';
import { Icon } from '../components/Icons.jsx';
import { useAsync } from '../hooks/useAsync';

GlobalWorkerOptions.workerSrc = workerUrl;

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

function PdfPage({ documentProxy, pageNumber }) {
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function renderPage() {
      const page = await documentProxy.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      const context = canvas.getContext('2d', { alpha: false });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, viewport }).promise;
      if (!cancelled) setRendered(true);
    }
    renderPage().catch(() => undefined);
    return () => { cancelled = true; };
  }, [documentProxy, pageNumber]);

  return <div className="relative mx-auto max-w-4xl overflow-hidden bg-white shadow-xl"><canvas ref={canvasRef} className="block h-auto w-full" aria-label={`Halaman ${pageNumber}`} />{!rendered ? <div className="absolute inset-0 flex items-center justify-center bg-white"><Icon name="loader" className="h-6 w-6 animate-spin text-primary" /></div> : null}</div>;
}

function PdfReader({ data }) {
  const [documentProxy, setDocumentProxy] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const task = getDocument({ data: dataUrlToBytes(data) });
    task.promise.then((pdf) => { if (active) { setDocumentProxy(pdf); setPageCount(pdf.numPages); } }).catch(() => { if (active) setError('PDF tidak dapat dimuat. Unggah ulang file PDF yang valid.'); });
    return () => { active = false; task.destroy(); };
  }, [data]);

  if (error) return <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm font-semibold text-danger">{error}</div>;
  if (!documentProxy) return <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted"><Icon name="loader" className="h-9 w-9 animate-spin text-primary" /><p className="text-sm font-semibold">Memuat PDF...</p></div>;
  return <div className="space-y-5 bg-slate-200/80 p-3 dark:bg-slate-950 sm:p-8">{Array.from({ length: pageCount }, (_, index) => <PdfPage key={index + 1} documentProxy={documentProxy} pageNumber={index + 1} />)}</div>;
}

export default function BookReader() {
  const { id } = useParams();
  const { data: books, loading, error } = useAsync(() => getBooks(), []);
  const book = books.find((item) => item.id === id);

  if (loading) return <div className="card flex min-h-[65vh] items-center justify-center"><Icon name="loader" className="h-8 w-8 animate-spin text-primary" /></div>;
  if (error || !book) return <EmptyState icon="books" title="Buku tidak ditemukan" description="Buku ini tidak tersedia pada katalog." />;
  if (!book.contentData) return <EmptyState icon="file" title="Isi buku belum tersedia" description="Admin belum menambahkan file bacaan untuk buku ini." />;
  if (book.contentType !== 'application/pdf') return <EmptyState icon="file" title="File EPUB tersedia" description="EPUB dapat diunduh dari katalog buku." />;
  return <div className="overflow-hidden rounded-3xl border border-soft bg-white shadow-soft dark:bg-slate-900"><PdfReader data={book.contentData} /></div>;
}