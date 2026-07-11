import { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { Icon } from './Icons.jsx';

function toBlobUrl(dataUrl) {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] || 'application/pdf';
  const bytes = atob(base64 || '');
  const buffer = new Uint8Array(bytes.length);
  for (let index = 0; index < bytes.length; index += 1) buffer[index] = bytes.charCodeAt(index);
  return URL.createObjectURL(new Blob([buffer], { type: mime }));
}

export function BookReaderModal({ book, isOpen, onClose }) {
  const [fileUrl, setFileUrl] = useState('');
  const [error, setError] = useState('');
  const [pdfLoaded, setPdfLoaded] = useState(false);

  useEffect(() => {
    if (!isOpen || !book?.contentData) return undefined;
    try {
      const url = toBlobUrl(book.contentData);
      setFileUrl(url); setError(''); setPdfLoaded(false);
      return () => URL.revokeObjectURL(url);
    } catch {
      setFileUrl(''); setError('File buku tidak dapat dibuka. Unggah ulang file PDF tersebut.');
      return undefined;
    }
  }, [book, isOpen]);

  if (!book) return null;
  const isPdf = book.contentType === 'application/pdf';
  return <Modal isOpen={isOpen} onClose={onClose} title={book.title} size="sm:max-w-[min(96vw,1440px)]" className="flex h-[100dvh] max-h-none flex-col rounded-none border-0 p-4 shadow-none sm:h-[90vh] sm:max-h-[90vh] sm:rounded-3xl sm:border sm:p-5 sm:shadow-2xl" headerClassName="mb-4 shrink-0"><div className="flex min-h-0 flex-1 flex-col">{error ? <div className="rounded-2xl border border-danger/20 bg-danger/5 p-4 text-sm font-semibold text-danger">{error}</div> : isPdf && fileUrl ? <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-soft bg-slate-100 dark:bg-slate-950">{!pdfLoaded ? <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-100/90 text-muted dark:bg-slate-950/90"><Icon name="loader" className="h-8 w-8 animate-spin text-primary" /><p className="text-sm font-semibold">Memuat PDF...</p></div> : null}<iframe title={`Baca ${book.title}`} src={fileUrl} onLoad={() => setPdfLoaded(true)} className="h-full min-h-[60vh] w-full bg-white dark:bg-slate-950" /></div> : fileUrl ? <div className="flex flex-1 items-center justify-center"><a href={fileUrl} download={`${book.title}.epub`} className="btn-primary"><Icon name="file" className="h-5 w-5" />Unduh EPUB</a></div> : <div className="flex flex-1 items-center justify-center"><Icon name="loader" className="h-8 w-8 animate-spin text-primary" /></div>}<div className="mt-4 flex justify-end">{fileUrl ? <a href={fileUrl} target="_blank" rel="noreferrer" className="btn-secondary" title="Buka dalam tab baru"><Icon name="external" className="h-4 w-4" /><span className="hidden sm:inline">Buka Tab Baru</span></a> : null}</div></div></Modal>;
}