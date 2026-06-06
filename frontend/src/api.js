const BASE = import.meta.env.VITE_API_URL || ''
const tg = window.Telegram?.WebApp

function adminHeaders() {
  return tg?.initData ? { Authorization: `tma ${tg.initData}` } : {}
}

function userHeaders() {
  return tg?.initData ? { Authorization: `tma ${tg.initData}` } : {}
}

function formatApiError(err, fallback) {
  const detail = err?.detail
  if (Array.isArray(detail)) {
    return detail
      .map(item => {
        const field = Array.isArray(item.loc) ? item.loc.filter(x => x !== 'body').join('.') : ''
        return [field, item.msg].filter(Boolean).join(': ')
      })
      .join('\n')
  }
  if (detail && typeof detail === 'object') {
    return JSON.stringify(detail)
  }
  return detail || err?.message || fallback
}

async function req(path, options = {}) {
  const { headers, ...fetchOptions } = options
  const res = await fetch(BASE + path, {
    ...fetchOptions,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(formatApiError(err, `HTTP ${res.status}`))
  }
  return res.json()
}

export const api = {
  getProducts: () => req('/api/products'),
  getFeatured: () => req('/api/products/featured'),
  getProduct: (id) => req(`/api/products/${id}`),
  getCategories: () => req('/api/categories'),
  getInfo: () => req('/api/info'),
  syncMe: () => req('/api/me', { method: 'POST', headers: userHeaders() }),
  getImportantDates: () => req('/api/important-dates', { headers: userHeaders() }),
  createImportantDate: (data) => req('/api/important-dates', {
    method: 'POST',
    headers: userHeaders(),
    body: JSON.stringify(data),
  }),
  deleteImportantDate: (id) => req(`/api/important-dates/${id}`, { method: 'DELETE', headers: userHeaders() }),
  createOrder: (data) => req('/api/orders', { method: 'POST', body: JSON.stringify(data) }),
  uploadImage: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return fetch(BASE + '/api/products/upload-image', {
      method: 'POST',
      headers: adminHeaders(),
      body: fd,
    }).then(async r => {
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(formatApiError(data, `HTTP ${r.status}`))
      return data
    })
  },
  admin: {
    getDashboard: () => req('/api/admin/dashboard', { headers: adminHeaders() }),
    getProducts: () => req('/api/admin/products', { headers: adminHeaders() }),
    createProduct: (data) => req('/api/admin/products', {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(data),
    }),
    updateProduct: (id, data) => req(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(data),
    }),
    deleteProduct: (id) => req(`/api/admin/products/${id}`, { method: 'DELETE', headers: adminHeaders() }),
    getCategories: () => req('/api/admin/categories', { headers: adminHeaders() }),
    createCategory: (data) => req('/api/admin/categories', {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(data),
    }),
    deleteCategory: (id) => req(`/api/admin/categories/${id}`, { method: 'DELETE', headers: adminHeaders() }),
    getCareProfiles: () => req('/api/admin/care-profiles', { headers: adminHeaders() }),
    getInfo: () => req('/api/admin/info', { headers: adminHeaders() }),
    updateInfo: (id, data) => req(`/api/admin/info/${id}`, {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify(data),
    }),
  },
}
