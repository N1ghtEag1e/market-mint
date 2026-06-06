import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'

const EMOJIS = ['💐', '🌹', '🌷', '✨', '🎂', '🤍', '💝', '🌸', '🌿', '☀️', '🕊️', '🔥']

const emptyProduct = {
  name: '',
  description: '',
  productType: 'bouquet',
  bouquetPrice: '',
  stemPrice: '',
  packQty: '',
  packPrice: '',
  careProfileId: '',
  customCare: '',
  categoryId: '',
  stock: '',
  images: [],
}

function parseIntField(value) {
  const normalized = String(value ?? '').replace(/\s+/g, '').replace(',', '.')
  if (!normalized) return null
  const number = Number(normalized)
  return Number.isInteger(number) && number > 0 ? number : null
}

export default function AdminPanel({ onBack }) {
  const [tab, setTab] = useState('products')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [careProfiles, setCareProfiles] = useState([])
  const [infoBlocks, setInfoBlocks] = useState([])
  const [form, setForm] = useState(emptyProduct)
  const [categoryForm, setCategoryForm] = useState({ name: '', emoji: '💐' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const bouquetCare = useMemo(
    () => careProfiles.find(c => c.is_bouquet),
    [careProfiles],
  )

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (form.productType === 'bouquet' && bouquetCare && !form.careProfileId) {
      setForm(f => ({ ...f, careProfileId: String(bouquetCare.id) }))
    }
  }, [form.productType, bouquetCare])

  const load = async () => {
    setLoading(true)
    try {
      const [prods, cats, care, info] = await Promise.all([
        api.admin.getProducts(),
        api.admin.getCategories(),
        api.admin.getCareProfiles(),
        api.admin.getInfo(),
      ])
      setProducts(prods)
      setCategories(cats)
      setCareProfiles(care)
      setInfoBlocks(info)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const updateForm = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const uploadFiles = async (files) => {
    if (!files?.length) return
    setSaving(true)
    try {
      const uploaded = []
      for (const file of files) {
        const res = await api.uploadImage(file)
        uploaded.push(res.url)
      }
      setForm(f => ({ ...f, images: [...f.images, ...uploaded] }))
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const variants = () => {
    if (form.productType === 'bouquet') {
      const price = parseIntField(form.bouquetPrice)
      return price ? [{ qty: 1, price }] : []
    }
    const result = []
    const stemPrice = parseIntField(form.stemPrice)
    const packQty = parseIntField(form.packQty)
    const packPrice = parseIntField(form.packPrice)
    if (stemPrice) result.push({ qty: 1, price: stemPrice })
    if (packQty && packPrice) {
      result.push({ qty: packQty, price: packPrice })
    }
    return result
  }

  const submitProduct = async () => {
    setError('')
    if (!form.name.trim()) return setError('Введите название товара')
    const productVariants = variants()
    const stock = parseIntField(form.stock)
    if (!productVariants.length) return setError('Укажите цену целым числом без копеек')
    if (!stock) return setError('Укажите остаток на складе целым числом')
    setSaving(true)
    try {
      await api.admin.createProduct({
        name: form.name,
        description: form.description || null,
        product_type: form.productType,
        variants: productVariants,
        images: form.images,
        category_id: form.categoryId ? Number(form.categoryId) : null,
        care_profile_id: form.careProfileId && form.careProfileId !== 'other' ? Number(form.careProfileId) : null,
        care_instructions: form.careProfileId === 'other' ? form.customCare : null,
        stock,
      })
      setForm(emptyProduct)
      await load()
      setTab('products')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const createCategory = async () => {
    if (!categoryForm.name.trim()) return
    const slug = categoryForm.name.toLowerCase().trim()
      .replace(/ё/g, 'e')
      .replace(/[^a-zа-я0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    setSaving(true)
    try {
      await api.admin.createCategory({ ...categoryForm, slug })
      setCategoryForm({ name: '', emoji: categoryForm.emoji })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteCategory = async (id) => {
    setSaving(true)
    try {
      await api.admin.deleteCategory(id)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const updateInfo = async (block) => {
    setSaving(true)
    try {
      await api.admin.updateInfo(block.id, { title: block.title, content: block.content })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const stockLabel = (product) => product.product_type === 'stem'
    ? `Осталось ${product.stock} стеблей`
    : `Букетов осталось ${product.stock}`

  if (loading) {
    return <AdminShell title="Админ-панель" onBack={onBack}><p className="text-sm text-gray-400">Загрузка...</p></AdminShell>
  }

  return (
    <AdminShell title="Админ-панель" onBack={onBack}>
      <div className="grid grid-cols-3 gap-1 bg-gray-100 rounded-2xl p-1">
        <Tab active={tab === 'products'} onClick={() => setTab('products')}>Товары</Tab>
        <Tab active={tab === 'categories'} onClick={() => setTab('categories')}>Категории</Tab>
        <Tab active={tab === 'info'} onClick={() => setTab('info')}>Инфо</Tab>
      </div>

      {error && <div className="bg-red-50 text-red-600 rounded-2xl px-4 py-3 text-sm">{error}</div>}

      {tab === 'products' && (
        <div className="space-y-4">
          <Section title="Новый товар">
            <Field label="Название" value={form.name} onChange={updateForm('name')} placeholder="Пионовидные розы" />
            <TextArea label="Описание" value={form.description} onChange={updateForm('description')} placeholder="Короткое описание для карточки" />

            <label className="text-xs font-bold text-gray-400 uppercase">Тип</label>
            <div className="grid grid-cols-2 gap-2">
              <Choice active={form.productType === 'bouquet'} onClick={() => setForm(f => ({ ...f, productType: 'bouquet' }))}>Букет</Choice>
              <Choice active={form.productType === 'stem'} onClick={() => setForm(f => ({ ...f, productType: 'stem', careProfileId: '' }))}>Штучно</Choice>
            </div>

            {form.productType === 'bouquet' ? (
              <Field label="Стоимость букета" type="number" value={form.bouquetPrice} onChange={updateForm('bouquetPrice')} placeholder="5900" />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Цена за штуку" type="number" value={form.stemPrice} onChange={updateForm('stemPrice')} placeholder="250" />
                <Field label="Цветов в пачке" type="number" value={form.packQty} onChange={updateForm('packQty')} placeholder="10" />
                <div className="col-span-2">
                  <Field label="Цена за пачку" type="number" value={form.packPrice} onChange={updateForm('packPrice')} placeholder="2200" />
                </div>
              </div>
            )}

            <Select label="Уход" value={form.careProfileId} onChange={updateForm('careProfileId')}>
              <option value="">Выберите цветы</option>
              {careProfiles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="other">Прочие цветы</option>
            </Select>
            {form.careProfileId === 'other' && (
              <TextArea label="Описание ухода" value={form.customCare} onChange={updateForm('customCare')} placeholder="Как ухаживать за этими цветами" />
            )}

            <Select label="Категория" value={form.categoryId} onChange={updateForm('categoryId')}>
              <option value="">Без категории</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
            </Select>

            <Field
              label={form.productType === 'stem' ? 'Остаток на складе, стеблей' : 'Остаток на складе, букетов'}
              type="number"
              value={form.stock}
              onChange={updateForm('stock')}
              placeholder="12"
            />

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-2">Фото</p>
              <div className="grid grid-cols-2 gap-2">
                <FileButton label="Из галереи" onChange={uploadFiles} />
                <FileButton label="Камера" capture onChange={uploadFiles} />
              </div>
              {form.images.length > 0 && (
                <div className="flex gap-2 overflow-x-auto mt-3">
                  {form.images.map((src, i) => (
                    <img key={src + i} src={src} alt="" className="w-20 h-20 object-cover rounded-2xl border border-gray-100" />
                  ))}
                </div>
              )}
            </div>

            <button disabled={saving} onClick={submitProduct} className="w-full py-3.5 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">
              {saving ? 'Сохраняю...' : 'Добавить товар'}
            </button>
          </Section>

          <Section title="Каталог">
            <div className="space-y-2">
              {products.map(product => (
                <div key={product.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
                  <img src={product.images?.[0] || ''} alt="" className="w-12 h-12 rounded-xl bg-gray-100 object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{product.name}</p>
                    <p className="text-xs text-gray-400">{stockLabel(product)}</p>
                  </div>
                  <button onClick={() => api.admin.deleteProduct(product.id).then(load)} className="text-xs font-bold text-red-500 px-2 py-1">Удалить</button>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {tab === 'categories' && (
        <Section title="Категории">
          <Field label="Название" value={categoryForm.name} onChange={e => setCategoryForm(f => ({ ...f, name: e.target.value }))} placeholder="Для мамы" />
          <p className="text-xs font-bold text-gray-400 uppercase mb-2">Смайлик</p>
          <input
            autoFocus
            inputMode="text"
            value={categoryForm.emoji}
            onChange={e => setCategoryForm(f => ({ ...f, emoji: e.target.value.slice(0, 4) }))}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xl outline-none focus:border-accent"
          />
          <div className="grid grid-cols-6 gap-2 mt-2">
            {EMOJIS.map(emoji => (
              <button key={emoji} onClick={() => setCategoryForm(f => ({ ...f, emoji }))} className="h-10 rounded-xl bg-gray-50 border border-gray-100 text-lg">{emoji}</button>
            ))}
          </div>
          <button disabled={saving} onClick={createCategory} className="w-full py-3.5 rounded-2xl bg-accent text-white font-bold mt-3 disabled:opacity-50">Добавить категорию</button>
          <div className="mt-4 space-y-2">
            {categories.map(c => (
              <div key={c.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
                <span className="text-xl">{c.emoji}</span>
                <span className="flex-1 text-sm font-semibold">{c.name}</span>
                <button onClick={() => deleteCategory(c.id)} className="text-xs font-bold text-red-500">Удалить</button>
              </div>
            ))}
          </div>
        </Section>
      )}

      {tab === 'info' && (
        <div className="space-y-4">
          {infoBlocks.map(block => (
            <InfoEditor
              key={block.id}
              block={block}
              onChange={next => setInfoBlocks(blocks => blocks.map(b => b.id === next.id ? next : b))}
              onSave={() => updateInfo(block)}
            />
          ))}
        </div>
      )}
    </AdminShell>
  )
}

function AdminShell({ title, onBack, children }) {
  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-100 px-4 py-4 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{title}</h1>
      </div>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </div>
  )
}

function Tab({ active, children, onClick }) {
  return <button onClick={onClick} className={`py-2 rounded-xl text-sm font-bold ${active ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400'}`}>{children}</button>
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
      {children}
    </div>
  )
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-gray-400 uppercase">{label}</span>
      <input {...props} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none focus:border-accent" />
    </label>
  )
}

function TextArea({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-gray-400 uppercase">{label}</span>
      <textarea {...props} rows={3} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none focus:border-accent resize-none" />
    </label>
  )
}

function Select({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-gray-400 uppercase">{label}</span>
      <select {...props} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none focus:border-accent">
        {children}
      </select>
    </label>
  )
}

function Choice({ active, children, onClick }) {
  return <button onClick={onClick} className={`py-3 rounded-2xl text-sm font-bold border ${active ? 'bg-accent text-white border-accent' : 'bg-white text-gray-700 border-gray-200'}`}>{children}</button>
}

function FileButton({ label, capture, onChange }) {
  return (
    <label className="block text-center py-3 rounded-2xl bg-gray-50 border border-gray-200 text-sm font-bold text-gray-700">
      {label}
      <input
        className="hidden"
        type="file"
        accept="image/*"
        multiple={!capture}
        capture={capture ? 'environment' : undefined}
        onChange={e => onChange(Array.from(e.target.files || []))}
      />
    </label>
  )
}

function InfoEditor({ block, onChange, onSave }) {
  return (
    <Section title={block.key}>
      <Field label="Заголовок" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} />
      <TextArea label="Текст" value={block.content} onChange={e => onChange({ ...block, content: e.target.value })} />
      <button onClick={onSave} className="w-full py-3 rounded-2xl bg-accent text-white font-bold">Сохранить</button>
    </Section>
  )
}
