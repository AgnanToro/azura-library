export async function cacheCover(coverUrl, timeout = 12_000) {
  if (!coverUrl || coverUrl.startsWith('data:image/')) {
    return coverUrl;
  }

  if (!/^https?:\/\//i.test(coverUrl)) {
    return coverUrl;
  }

  try {
    const response = await fetch(coverUrl, {
      signal: AbortSignal.timeout(timeout),
      headers: { 'User-Agent': 'AzuraLibrary/1.0 (book cover cache)' },
    });
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok || !contentType.startsWith('image/')) {
      return coverUrl;
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    if (buffer.length > 2 * 1024 * 1024) {
      return coverUrl;
    }

    return `data:${contentType};base64,${buffer.toString('base64')}`;
  } catch {
    return coverUrl;
  }
}
