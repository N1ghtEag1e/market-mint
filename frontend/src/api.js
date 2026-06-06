const BASE = import.meta.env.VITE_API_URL || ''
const tg = window.Telegram?.WebApp

function adminHeaders() {
  return tg?.initData ? { Authorization: `tma ${tg.initData}` } : {}
}

async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `HTTP ${res.status}`)
  }
  return res.json()
}

export const api = {
  getProducts: () => req('/api/products'),
  getFeatured: () => req('/api/products/featured'),
  getProduct: (id) => req(`/api/products/${id}`),
  getCategories: () => req('/api/categories'),
  getInfo: () => req('/api/info'),
  createOrder: (data) => req('/api/orders', { method: 'POST', body: JSON.stringify(data) }),
  uploadImage: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return fetch(BASE + '/api/products/upload-image', {
      method: 'POST',
      headers: adminHeaders(),
      body: fd,
    }).then(r => r.json())
  },
  admin: {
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
