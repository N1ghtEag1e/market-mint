import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'

const EMOJIS = [
  '💐', '🌹', '🌷', '🌸', '🌺', '🌻', '🌼', '🪻', '🌿', '🍃', '✨', '💫',
  '🤍', '❤️', '🩷', '💛', '💜', '💝', '🎁', '🎂', '🥂', '💍', '🕊️', '☀️',
  '🌙', '⭐', '🔥', '🍓', '🍑', '🍋', '🧡', '💚', '💙', '🖤', '😊', '😍',
  '🥰', '😘', '🤗', '🙏', '👩', '👨', '👶', '👵', '👑', '🎀', '🧸', '💌',
  '🏠', '🚚', '📦', '📍', '🗓️', '⏰', '✅', '🔔', '🛍️', '📌', '🌈', '❄️',
]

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

function productToForm(product) {
  const variants = product.variants || []
  const single = variants.find(v => v.qty === 1)
  const pack = variants.find(v => v.qty > 1)
  return {
    name: product.name || '',
    description: product.description || '',
    productType: product.product_type || 'bouquet',
    bouquetPrice: product.product_type === 'bouquet' ? String(variants[0]?.price || '') : '',
    stemPrice: product.product_type === 'stem' ? String(single?.price || '') : '',
    packQty: product.product_type === 'stem' ? String(pack?.qty || '') : '',
    packPrice: product.product_type === 'stem' ? String(pack?.price || '') : '',
    careProfileId: product.care_profile_id ? String(product.care_profile_id) : product.care_instructions ? 'other' : '',
    customCare: product.care_instructions || '',
    categoryId: product.category_id ? String(product.category_id) : '',
    stock: String(product.stock || ''),
    images: product.images || [],
  }
}

export default function AdminPanel({ onBack }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [careProfiles, setCareProfiles] = useState([])
  const [infoBlocks, setInfoBlocks] = useState([])
  const [form, setForm] = useState(emptyProduct)
  const [editingProduct, setEditingProduct] = useState(null)
  const [categoryForm, setCategoryForm] = useState({ name: '', emoji: '💐' })
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [fabOpen, setFabOpen] = useState(false)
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
  }, [form.productType, bouquetCare, form.careProfileId])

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

  const openCreateProduct = () => {
    setError('')
    setEditingProduct(null)
    setForm({ ...emptyProduct, careProfileId: bouquetCare ? String(bouquetCare.id) : '' })
    setModal('product')
    setFabOpen(false)
  }

  const openEditProduct = (product) => {
    setError('')
    setEditingProduct(product)
    setForm(productToForm(product))
    setModal('product')
  }

  const closeModal = () => {
    setModal(null)
    setEmojiOpen(false)
    setError('')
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
    if (packQty && packPrice) result.push({ qty: packQty, price: packPrice })
    return result
  }

  const productPayload = (overrides = {}) => {
    const productVariants = variants()
    const stock = parseIntField(form.stock)
    return {
      name: form.name,
      description: form.description || null,
      product_type: form.productType,
      variants: productVariants,
      images: form.images,
      category_id: form.categoryId ? Number(form.categoryId) : null,
      care_profile_id: form.careProfileId && form.careProfileId !== 'other' ? Number(form.careProfileId) : null,
      care_instructions: form.careProfileId === 'other' ? form.customCare : null,
      stock: stock || 0,
      is_hidden: editingProduct?.is_hidden || false,
      ...overrides,
    }
  }

  const submitProduct = async () => {
    setError('')
    const productVariants = variants()
    const stock = parseIntField(form.stock)
    if (!form.name.trim()) return setError('Введите название товара')
    if (!productVariants.length) return setError('Укажите цену целым числом без копеек')
    if (!stock) return setError('Укажите остаток на складе целым числом')
    setSaving(true)
    try {
      if (editingProduct) {
        await api.admin.updateProduct(editingProduct.id, productPayload())
      } else {
        await api.admin.createProduct(productPayload({ is_hidden: false }))
      }
      await load()
      closeModal()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const payloadFromProduct = (product, overrides = {}) => ({
    name: product.name,
    description: product.description || null,
    care_instructions: product.care_instructions || null,
    product_type: product.product_type || 'bouquet',
    variants: product.variants || [],
    images: product.images || [],
    category_id: product.category_id || null,
    care_profile_id: product.care_profile_id || null,
    stock: product.stock || 0,
    is_new: product.is_new || false,
    is_promo: product.is_promo || false,
    promo_text: product.promo_text || null,
    is_hidden: product.is_hidden || false,
    ...overrides,
  })

  const toggleProduct = async (product) => {
    setSaving(true)
    try {
      await api.admin.updateProduct(product.id, payloadFromProduct(product, { is_hidden: !product.is_hidden }))
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteProduct = async (product) => {
    if (!window.confirm(`Удалить "${product.name}"?`)) return
    setSaving(true)
    try {
      await api.admin.deleteProduct(product.id)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const createCategory = async () => {
    if (!categoryForm.name.trim()) return setError('Введите название категории')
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

  const openAction = (kind) => {
    setError('')
    setFabOpen(false)
    if (kind === 'product') return openCreateProduct()
    setModal(kind)
  }

  const stockLabel = (product) => product.product_type === 'stem'
    ? `Осталось ${product.stock} стеблей`
    : `Букетов осталось ${product.stock}`

  return (
    <AdminShell title="Админ-панель" onBack={onBack}>
      {error && <div className="bg-red-50 text-red-600 rounded-2xl px-4 py-3 text-sm whitespace-pre-line">{error}</div>}

      <Section title="Товары">
        {loading ? (
          <p className="text-sm text-gray-400">Загрузка...</p>
        ) : products.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">Каталог пока пуст</div>
        ) : (
          <div className="space-y-1">
            {products.map(product => (
              <ProductRow
                key={product.id}
                product={product}
                stockLabel={stockLabel(product)}
                onToggle={() => toggleProduct(product)}
                onEdit={() => openEditProduct(product)}
                onDelete={() => deleteProduct(product)}
              />
            ))}
          </div>
        )}
      </Section>

      <FanMenu open={fabOpen} onToggle={() => setFabOpen(o => !o)} onAction={openAction} />

      {modal === 'product' && (
        <BottomSheet title={editingProduct ? 'Редактировать товар' : 'Новый товар'} onClose={closeModal}>
          <ProductForm
            form={form}
            setForm={setForm}
            updateForm={updateForm}
            categories={categories}
            careProfiles={careProfiles}
            uploadFiles={uploadFiles}
            submitProduct={submitProduct}
            saving={saving}
            editing={Boolean(editingProduct)}
          />
        </BottomSheet>
      )}

      {modal === 'category' && (
        <BottomSheet title="Категории" onClose={closeModal}>
          <CategoryEditor
            categoryForm={categoryForm}
            setCategoryForm={setCategoryForm}
            categories={categories}
            emojiOpen={emojiOpen}
            setEmojiOpen={setEmojiOpen}
            createCategory={createCategory}
            deleteCategory={deleteCategory}
            saving={saving}
          />
        </BottomSheet>
      )}

      {modal === 'info' && (
        <BottomSheet title="Информация" onClose={closeModal}>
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
        </BottomSheet>
      )}
    </AdminShell>
  )
}

function ProductForm({ form, setForm, updateForm, categories, careProfiles, uploadFiles, submitProduct, saving, editing }) {
  return (
    <div className="space-y-3">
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
              <div key={src + i} className="relative flex-shrink-0">
                <img src={src} alt="" className="w-20 h-20 object-cover rounded-2xl border border-gray-100" />
                <button
                  onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))}
                  className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-white shadow text-xs"
                >
                  x
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button disabled={saving} onClick={submitProduct} className="w-full py-3.5 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">
        {saving ? 'Сохраняю...' : editing ? 'Сохранить изменения' : 'Добавить товар'}
      </button>
    </div>
  )
}

function CategoryEditor({ categoryForm, setCategoryForm, categories, emojiOpen, setEmojiOpen, createCategory, deleteCategory, saving }) {
  return (
    <div className="space-y-4">
      <Section title="Новая категория">
        <Field label="Название" value={categoryForm.name} onChange={e => setCategoryForm(f => ({ ...f, name: e.target.value }))} placeholder="Для мамы" />
        <button
          onClick={() => setEmojiOpen(true)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200"
        >
          <span className="text-sm font-bold text-gray-700">Выбрать эмодзи</span>
          <span className="text-2xl">{categoryForm.emoji}</span>
        </button>
        {emojiOpen && (
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-3 max-h-64 overflow-y-auto">
            <div className="grid grid-cols-8 gap-2">
              {EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => {
                    setCategoryForm(f => ({ ...f, emoji }))
                    setEmojiOpen(false)
                  }}
                  className="h-10 rounded-xl bg-white border border-gray-100 text-xl"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <input
              autoFocus
              inputMode="text"
              value={categoryForm.emoji}
              onChange={e => setCategoryForm(f => ({ ...f, emoji: e.target.value.slice(0, 4) }))}
              className="mt-3 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xl outline-none focus:border-accent"
              placeholder="Или вставьте любой эмодзи"
            />
          </div>
        )}
        <button disabled={saving} onClick={createCategory} className="w-full py-3.5 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">Добавить категорию</button>
      </Section>

      <Section title="Текущие категории">
        <div className="space-y-2">
          {categories.map(c => (
            <div key={c.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
              <span className="text-xl">{c.emoji}</span>
              <span className="flex-1 text-sm font-semibold">{c.name}</span>
              <button onClick={() => deleteCategory(c.id)} className="text-lg px-2 py-1">❌</button>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

function ProductRow({ product, stockLabel, onToggle, onEdit, onDelete }) {
  const visible = !product.is_hidden
  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
      <img src={product.images?.[0] || ''} alt="" className="w-14 h-14 rounded-2xl bg-gray-100 object-cover flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-gray-900 truncate">{product.name}</p>
        <p className="text-xs text-gray-400">{stockLabel}</p>
        <p className={`text-[11px] mt-0.5 ${visible ? 'text-green-500' : 'text-gray-400'}`}>
          {visible ? 'В каталоге' : 'Скрыт'}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          onClick={onToggle}
          className={`w-11 h-7 rounded-full p-1 transition-colors ${visible ? 'bg-accent' : 'bg-gray-200'}`}
          aria-label="Переключить отображение"
        >
          <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${visible ? 'translate-x-4' : 'translate-x-0'}`} />
        </button>
        <button onClick={onEdit} className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 text-lg">✏️</button>
        <button onClick={onDelete} className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 text-lg">❌</button>
      </div>
    </div>
  )
}

function FanMenu({ open, onToggle, onAction }) {
  const actions = [
    { id: 'product', label: 'Товар', angle: -130 },
    { id: 'category', label: 'Категория', angle: -90 },
    { id: 'info', label: 'Информация', angle: -50 },
  ]
  return (
    <div className="fixed left-1/2 bottom-6 z-50 -translate-x-1/2">
      <div className="relative w-20 h-20">
        {actions.map(action => {
          const radius = 92
          const rad = action.angle * Math.PI / 180
          const x = Math.cos(rad) * radius
          const y = Math.sin(rad) * radius
          return (
            <button
              key={action.id}
              onClick={() => onAction(action.id)}
              className="absolute left-1/2 top-1/2 whitespace-nowrap rounded-2xl bg-white px-4 py-2 text-sm font-bold text-gray-800 shadow-lg border border-gray-100 transition-all duration-300 ease-out"
              style={{
                transform: open
                  ? `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`
                  : 'translate(-50%, -50%) scale(0.35)',
                opacity: open ? 1 : 0,
                pointerEvents: open ? 'auto' : 'none',
              }}
            >
              {action.label}
            </button>
          )
        })}
        <button
          onClick={onToggle}
          className={`absolute left-1/2 top-1/2 w-16 h-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent text-white text-4xl shadow-2xl transition-transform duration-300 ${open ? 'rotate-45' : 'rotate-0'}`}
          aria-label="Добавить"
        >
          +
        </button>
      </div>
    </div>
  )
}

function BottomSheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="absolute left-0 right-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[28px] bg-white px-4 pb-6 pt-3 shadow-2xl animate-sheet">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
        <div className="sticky top-0 z-10 -mx-4 bg-white px-4 pb-3 flex items-center gap-3">
          <h2 className="flex-1 text-lg font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-gray-100 text-gray-500 text-lg">x</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function AdminShell({ title, onBack, children }) {
  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-100 px-4 py-4 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{title}</h1>
      </div>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </div>
  )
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
