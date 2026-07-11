import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { getFavoriteBookIds, getUserSettings, readDatabase, setFavoriteBook, updateUserSettings, writeDatabase } from './database.js';
import { cacheCover } from './cover.js';
import { hashPassword, verifyPassword } from './password.js';

const PORT = Number(process.env.PORT || 5000);

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  response.end(JSON.stringify(payload));
}

function sendNoContent(response) {
  response.writeHead(204, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  response.end();
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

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

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function withCategory(book, categories) {
  const category = categories.find((item) => item.id === book.categoryId) || null;
  return { ...book, category };
}

function validateCategory(payload) {
  const name = String(payload?.name || '').trim();

  if (!name) {
    return { error: 'Category name is required.' };
  }

  return { value: { name } };
}

function validateBook(payload, categories) {
  const title = String(payload?.title || '').trim();
  const author = String(payload?.author || '').trim();
  const publicationDate = normalizeDate(payload?.publicationDate);
  const publisher = String(payload?.publisher || '').trim();
  const numberOfPages = Number(payload?.numberOfPages);
  const categoryId = String(payload?.categoryId || '').trim();
  const coverUrl = String(payload?.coverUrl || '').trim();
  const description = String(payload?.description || '').trim();
  const isbn = String(payload?.isbn || '').trim();
  const contentData = String(payload?.contentData || '').trim();
  const contentName = String(payload?.contentName || '').trim();
  const contentType = String(payload?.contentType || '').trim();

  if (contentData && !['application/pdf', 'application/epub+zip'].includes(contentType)) {
    return { error: 'Isi buku harus berupa file PDF atau EPUB.' };
  }

  if (!title) {
    return { error: 'Title is required.' };
  }

  if (!author) {
    return { error: 'Author is required.' };
  }

  if (!publicationDate) {
    return { error: 'Publication date is required.' };
  }

  if (!publisher) {
    return { error: 'Publisher is required.' };
  }

  if (!Number.isInteger(numberOfPages) || numberOfPages < 1) {
    return { error: 'Number of pages must be a positive integer.' };
  }

  if (!categoryId || !categories.some((category) => category.id === categoryId)) {
    return { error: 'A valid category is required.' };
  }

  return {
    value: {
      title,
      author,
      publicationDate,
      publisher,
      numberOfPages,
      categoryId,
      coverUrl,
      description,
      isbn,
      contentData,
      contentName,
      contentType,
    },
  };
}

function validateUser(payload) {
  const name = String(payload?.name || '').trim();
  const email = String(payload?.email || '').trim().toLowerCase();
  const role = String(payload?.role || '').trim();
  const status = String(payload?.status || 'active').trim();
  const password = String(payload?.password || '');

  if (!name) {
    return { error: 'Nama pengguna wajib diisi.' };
  }

  if (!email) {
    return { error: 'Email pengguna wajib diisi.' };
  }

  if (!['admin', 'user'].includes(role)) {
    return { error: 'Peran pengguna tidak valid.' };
  }

  if (!['active', 'inactive'].includes(status)) {
    return { error: 'Status pengguna tidak valid.' };
  }

  if (password && password.length < 6) {
    return { error: 'Password minimal 6 karakter.' };
  }

  return {
    value: {
      name,
      email,
      role,
      status,
      lastLogin: String(payload?.lastLogin || 'Belum pernah login'),
      password,
    },
  };
}

function validateRegistration(payload) {
  const name = String(payload?.name || '').trim();
  const email = String(payload?.email || '').trim().toLowerCase();
  const password = String(payload?.password || '');

  if (!name) {
    return { error: 'Nama wajib diisi.' };
  }

  if (!email) {
    return { error: 'Email wajib diisi.' };
  }

  if (password.length < 6) {
    return { error: 'Password minimal 6 karakter.' };
  }

  return {
    value: {
      name,
      email,
      password,
      role: 'user',
      status: 'active',
      lastLogin: 'Baru saja',
    },
  };
}

function toPublicUser(user) {
  const { passwordHash, password, ...publicUser } = user;
  return publicUser;
}

function normalizeUserSession(user) {
  return toPublicUser(user);
}

async function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';

    request.on('data', (chunk) => {
      body += chunk;

      if (body.length > 15_000_000) {
        request.destroy();
        reject(new Error('Ukuran file terlalu besar. Maksimal 10 MB untuk isi buku.'));
      }
    });

    request.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });

    request.on('error', reject);
  });
}

async function handleCategories(request, response, id) {
  const data = await readDatabase();

  if (request.method === 'GET' && !id) {
    sendJson(response, 200, data.categories);
    return;
  }

  if (request.method === 'POST' && !id) {
    const payload = await readBody(request);
    const validation = validateCategory(payload);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const duplicate = data.categories.some(
      (category) => normalizeText(category.name) === normalizeText(validation.value.name),
    );

    if (duplicate) {
      sendJson(response, 409, { message: 'Category name already exists.' });
      return;
    }

    const category = { id: randomUUID(), ...validation.value };
    data.categories.push(category);
    await writeDatabase(data);
    sendJson(response, 201, category);
    return;
  }

  if (request.method === 'PUT' && id) {
    const categoryIndex = data.categories.findIndex((category) => category.id === id);

    if (categoryIndex === -1) {
      sendJson(response, 404, { message: 'Category not found.' });
      return;
    }

    const payload = await readBody(request);
    const validation = validateCategory(payload);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const duplicate = data.categories.some(
      (category) => category.id !== id && normalizeText(category.name) === normalizeText(validation.value.name),
    );

    if (duplicate) {
      sendJson(response, 409, { message: 'Category name already exists.' });
      return;
    }

    data.categories[categoryIndex] = { ...data.categories[categoryIndex], ...validation.value };
    await writeDatabase(data);
    sendJson(response, 200, data.categories[categoryIndex]);
    return;
  }

  if (request.method === 'DELETE' && id) {
    const categoryExists = data.categories.some((category) => category.id === id);

    if (!categoryExists) {
      sendJson(response, 404, { message: 'Category not found.' });
      return;
    }

    data.categories = data.categories.filter((category) => category.id !== id);
    data.books = data.books.filter((book) => book.categoryId !== id);
    await writeDatabase(data);
    sendJson(response, 200, { message: 'Category deleted successfully.' });
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}

async function handleBooks(request, response, id, searchParams) {
  const data = await readDatabase();

  if (request.method === 'GET' && !id) {
    const categoryId = searchParams.get('categoryId') || '';
    const search = normalizeText(searchParams.get('search'));
    const publicationDate = normalizeDate(searchParams.get('publicationDate'));

    const books = data.books
      .filter((book) => !categoryId || book.categoryId === categoryId)
      .filter((book) => {
        if (!search) {
          return true;
        }

        return [book.title, book.author, book.publisher].some((field) => normalizeText(field).includes(search));
      })
      .filter((book) => !publicationDate || normalizeDate(book.publicationDate) === publicationDate)
      .map((book) => withCategory(book, data.categories));

    sendJson(response, 200, books);
    return;
  }

  if (request.method === 'POST' && !id) {
    const payload = await readBody(request);
    const validation = validateBook(payload, data.categories);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const book = { id: randomUUID(), ...validation.value };
    book.coverUrl = await cacheCover(book.coverUrl);
    data.books.push(book);
    await writeDatabase(data);
    sendJson(response, 201, withCategory(book, data.categories));
    return;
  }

  if (request.method === 'PUT' && id) {
    const bookIndex = data.books.findIndex((book) => book.id === id);

    if (bookIndex === -1) {
      sendJson(response, 404, { message: 'Book not found.' });
      return;
    }

    const payload = await readBody(request);
    const validation = validateBook(payload, data.categories);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    data.books[bookIndex] = { ...data.books[bookIndex], ...validation.value };
    data.books[bookIndex].coverUrl = await cacheCover(data.books[bookIndex].coverUrl);
    await writeDatabase(data);
    sendJson(response, 200, withCategory(data.books[bookIndex], data.categories));
    return;
  }

  if (request.method === 'DELETE' && id) {
    const bookExists = data.books.some((book) => book.id === id);

    if (!bookExists) {
      sendJson(response, 404, { message: 'Book not found.' });
      return;
    }

    data.books = data.books.filter((book) => book.id !== id);
    await writeDatabase(data);
    sendJson(response, 200, { message: 'Book deleted successfully.' });
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}

async function handleUsers(request, response, id) {
  const data = await readDatabase();

  if (request.method === 'GET' && !id) {
    sendJson(response, 200, data.users.map(toPublicUser));
    return;
  }

  if (request.method === 'POST' && !id) {
    const payload = await readBody(request);
    const validation = validateUser(payload);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const duplicate = data.users.some((user) => normalizeText(user.email) === normalizeText(validation.value.email));

    if (duplicate) {
      sendJson(response, 409, { message: 'Email pengguna sudah terdaftar.' });
      return;
    }

    if (!validation.value.password) {
      sendJson(response, 400, { message: 'Password wajib diisi untuk pengguna baru.' });
      return;
    }

    const user = {
      id: randomUUID(),
      ...validation.value,
      passwordHash: await hashPassword(validation.value.password),
    };
    delete user.password;
    data.users.push(user);
    await writeDatabase(data);
    sendJson(response, 201, toPublicUser(user));
    return;
  }

  if (request.method === 'PUT' && id) {
    const userIndex = data.users.findIndex((user) => user.id === id);

    if (userIndex === -1) {
      sendJson(response, 404, { message: 'Pengguna tidak ditemukan.' });
      return;
    }

    const payload = await readBody(request);
    const validation = validateUser({
      ...data.users[userIndex],
      ...payload,
      lastLogin: data.users[userIndex].lastLogin,
    });

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const duplicate = data.users.some((user) => user.id !== id && normalizeText(user.email) === normalizeText(validation.value.email));

    if (duplicate) {
      sendJson(response, 409, { message: 'Email pengguna sudah dipakai pengguna lain.' });
      return;
    }

    const updatedUser = {
      ...data.users[userIndex],
      ...validation.value,
      passwordHash: validation.value.password
        ? await hashPassword(validation.value.password)
        : data.users[userIndex].passwordHash,
    };
    delete updatedUser.password;
    data.users[userIndex] = updatedUser;
    await writeDatabase(data);
    sendJson(response, 200, toPublicUser(data.users[userIndex]));
    return;
  }

  if (request.method === 'DELETE' && id) {
    const user = data.users.find((entry) => entry.id === id);

    if (!user) {
      sendJson(response, 404, { message: 'Pengguna tidak ditemukan.' });
      return;
    }

    if (user.email === 'admin@azuralibrary.com') {
      sendJson(response, 400, { message: 'Admin utama tidak dapat dihapus.' });
      return;
    }

    data.users = data.users.filter((entry) => entry.id !== id);
    await writeDatabase(data);
    sendJson(response, 200, { message: 'Pengguna berhasil dihapus.' });
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}

async function handleFavorites(request, response, userId, bookId) {
  if (!userId) {
    sendJson(response, 400, { message: 'User ID wajib diisi.' });
    return;
  }

  if (request.method === 'GET' && !bookId) {
    sendJson(response, 200, await getFavoriteBookIds(userId));
    return;
  }

  if (request.method === 'PUT' && bookId) {
    const data = await readDatabase();
    if (!data.users.some((user) => user.id === userId) || !data.books.some((book) => book.id === bookId)) {
      sendJson(response, 404, { message: 'Pengguna atau buku tidak ditemukan.' });
      return;
    }
    const payload = await readBody(request);
    await setFavoriteBook(userId, bookId, Boolean(payload.favorite));
    sendJson(response, 200, { bookId, favorite: Boolean(payload.favorite) });
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}

async function handleSettings(request, response, userId) {
  if (!userId) {
    sendJson(response, 400, { message: 'User ID wajib diisi.' });
    return;
  }

  if (request.method === 'GET') {
    sendJson(response, 200, await getUserSettings(userId));
    return;
  }

  if (request.method === 'PUT') {
    const payload = await readBody(request);
    sendJson(response, 200, await updateUserSettings(userId, payload));
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}
async function handleAuth(request, response, action) {
  const data = await readDatabase();

  if (request.method === 'POST' && action === 'login') {
    const payload = await readBody(request);
    const email = String(payload?.email || '').trim().toLowerCase();
    const password = String(payload?.password || '');

    if (!email) {
      sendJson(response, 400, { message: 'Email wajib diisi.' });
      return;
    }

    if (!password) {
      sendJson(response, 400, { message: 'Password wajib diisi.' });
      return;
    }

    const user = data.users.find((entry) => normalizeText(entry.email) === email);

    if (!user) {
      sendJson(response, 404, { message: 'Akun tidak ditemukan.' });
      return;
    }

    if (user.status !== 'active') {
      sendJson(response, 403, { message: 'Akun ini sedang nonaktif.' });
      return;
    }

    if (!(await verifyPassword(password, user.passwordHash))) {
      sendJson(response, 401, { message: 'Email atau password tidak sesuai.' });
      return;
    }

    user.lastLogin = 'Baru saja';
    await writeDatabase(data);
    sendJson(response, 200, normalizeUserSession(user));
    return;
  }

  if (request.method === 'POST' && action === 'register') {
    const payload = await readBody(request);
    const validation = validateRegistration(payload);

    if (validation.error) {
      sendJson(response, 400, { message: validation.error });
      return;
    }

    const duplicate = data.users.some((user) => normalizeText(user.email) === normalizeText(validation.value.email));

    if (duplicate) {
      sendJson(response, 409, { message: 'Email pengguna sudah terdaftar.' });
      return;
    }

    const user = {
      id: randomUUID(),
      ...validation.value,
      passwordHash: await hashPassword(validation.value.password),
    };
    delete user.password;
    data.users.push(user);
    await writeDatabase(data);
    sendJson(response, 201, normalizeUserSession(user));
    return;
  }

  sendJson(response, 405, { message: 'Method not allowed.' });
}

async function handleRequest(request, response) {
  try {
    if (request.method === 'OPTIONS') {
      sendNoContent(response);
      return;
    }

    const url = new URL(request.url, `http://${request.headers.host}`);
    const segments = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const [resource, id] = segments;

    if (resource === 'categories' && segments.length <= 2) {
      await handleCategories(request, response, id);
      return;
    }

    if (resource === 'books' && segments.length <= 2) {
      await handleBooks(request, response, id, url.searchParams);
      return;
    }

    if (resource === 'users' && segments.length <= 2) {
      await handleUsers(request, response, id);
      return;
    }

    if (resource === 'favorites' && segments.length >= 2 && segments.length <= 3) {
      await handleFavorites(request, response, id, segments[2]);
      return;
    }

    if (resource === 'settings' && segments.length === 2) {
      await handleSettings(request, response, id);
      return;
    }

    if (resource === 'auth' && segments.length === 2) {
      await handleAuth(request, response, id);
      return;
    }

    if (url.pathname === '/' || url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok', service: 'book-list-api' });
      return;
    }

    sendJson(response, 404, { message: 'Route not found.' });
  } catch (error) {
    sendJson(response, 500, { message: error.message || 'Internal server error.' });
  }
}

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`Book List API is running on http://localhost:${PORT}`);
});
