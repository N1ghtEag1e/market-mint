const BASE = import.meta.env.VITE_API_URL || ''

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
  createOrder: (data) => req('/api/orders', { method: 'POST', body: JSON.stringify(data) }),
  uploadImage: (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return fetch(BASE + '/api/products/upload-image', { method: 'POST', body: fd }).then(r => r.json())
  },
}
