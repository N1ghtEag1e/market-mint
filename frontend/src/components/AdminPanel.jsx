import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import {
  defaultSubtypeFor,
  effectiveProductType,
  normalizeProductType,
  subcategoriesFor,
  tracksStock,
  typeLabel,
} from '../productConfig'

const emptyProduct = {
  name: '',
  description: '',
  productType: 'flower_bouquet',
  bouquetPrice: '',
  stemPrice: '',
  packQty: '',
  packPrice: '',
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
  const categorySlug = product.category?.slug || 'flowers'
  const normalizedType = normalizeProductType(product.product_type)
  const allowedTypes = subcategoriesFor(categorySlug).map(item => item.id)
  const productType = allowedTypes.includes(normalizedType)
    ? normalizedType
    : defaultSubtypeFor(categorySlug)
  return {
    name: product.name || '',
    description: product.description || '',
    productType,
    bouquetPrice: productType === 'flower_stem' ? '' : String(variants[0]?.price || ''),
    stemPrice: productType === 'flower_stem' ? String(single?.price || '') : '',
    packQty: productType === 'flower_stem' ? String(pack?.qty || '') : '',
    packPrice: productType === 'flower_stem' ? String(pack?.price || '') : '',
    categoryId: product.category_id ? String(product.category_id) : '',
    stock: String(product.stock || ''),
    images: product.images || [],
  }
}

export default function AdminPanel({ onBack }) {
  const emojiInputRef = useRef(null)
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

  const defaultCategoryId = useMemo(() => {
    const flowers = categories.find(c => c.slug === 'flowers')
    return flowers ? String(flowers.id) : categories[0] ? String(categories[0].id) : ''
  }, [categories])

  useEffect(() => {
    load()
  }, [])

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
    const categoryId = defaultCategoryId
    const category = categories.find(c => String(c.id) === categoryId)
    setForm({
      ...emptyProduct,
      categoryId,
      productType: defaultSubtypeFor(category?.slug || 'flowers'),
    })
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

  const updateCategory = (e) => {
    const categoryId = e.target.value
    const category = categories.find(c => String(c.id) === categoryId)
    setForm(f => ({
      ...f,
      categoryId,
      productType: defaultSubtypeFor(category?.slug || 'other'),
      bouquetPrice: '',
      stemPrice: '',
      packQty: '',
      packPrice: '',
    }))
  }

  const uploadFiles = async (files) => {
    if (!files?.length) return
    setSaving(true)
    try {
      const uploaded = []
      for (const file of files) {
        const res = await api.uploadImage(file)
        uploaded.push(res.url)
      }
      setForm(f => ({ ...f, images: f.productType === 'info_card' ? uploaded.slice(0, 1) : [...f.images, ...uploaded] }))
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const variants = () => {
    if (form.productType === 'info_card') return []
    if (form.productType !== 'flower_stem') {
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

  const formTracksStock = () => tracksStock({ product_type: form.productType, category: categories.find(c => String(c.id) === form.categoryId) })

  const productPayload = (overrides = {}) => {
    const productVariants = variants()
    const stock = parseIntField(form.stock)
    const usesStock = formTracksStock()
    return {
      name: form.name,
      description: form.description || null,
      product_type: form.productType,
      variants: productVariants,
      images: form.images,
      category_id: form.categoryId ? Number(form.categoryId) : null,
      care_profile_id: null,
      care_instructions: null,
      stock: usesStock ? stock || 0 : 0,
      is_hidden: editingProduct?.is_hidden || false,
      ...overrides,
    }
  }

  const submitProduct = async () => {
    setError('')
    const productVariants = variants()
    const stock = parseIntField(form.stock)
    const infoCard = form.productType === 'info_card'
    const usesStock = formTracksStock()
    if (!form.name.trim()) return setError('Введите название товара')
    if (!form.categoryId) return setError('Выберите категорию товара')
    if (!form.productType) return setError('Выберите подкатегорию товара')
    if (!infoCard && !productVariants.length) return setError('Укажите цену целым числом без копеек')
    if (usesStock && !stock) return setError('Укажите остаток на складе целым числом')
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
    care_instructions: null,
    product_type: product.product_type || 'bouquet',
    variants: product.variants || [],
    images: product.images || [],
    category_id: product.category_id || null,
    care_profile_id: null,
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
      await api.admin.updateInfo(block.id, { title: block.title, content: block.content, image_url: block.image_url || null })
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const uploadInfoImage = async (block, files) => {
    const file = files?.[0]
    if (!file) return
    setSaving(true)
    try {
      const res = await api.uploadImage(file)
      setInfoBlocks(blocks => blocks.map(item => item.id === block.id ? { ...item, image_url: res.url } : item))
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

  const stockLabel = (product) => {
    if (!tracksStock(product)) return ''
    const type = effectiveProductType(product)
    if (type === 'flower_stem') return `Осталось ${product.stock} шт.`
    if (type === 'flower_bouquet') return `Букетов осталось ${product.stock}`
    return `В наличии ${product.stock}`
  }

  return (
    <AdminShell title="Управление магазинов" onBack={onBack}>
      {error && <div className="bg-red-50 text-red-600 rounded-2xl px-4 py-3 text-sm whitespace-pre-line">{error}</div>}

      <Section title="Товары">
        {loading ? (
          <p className="text-sm app-faint">Загрузка...</p>
        ) : products.length === 0 ? (
          <div className="text-center py-12 app-faint text-sm">Каталог пока пуст</div>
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
            updateCategory={updateCategory}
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
            emojiInputRef={emojiInputRef}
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
                onUpload={files => uploadInfoImage(block, files)}
                saving={saving}
              />
            ))}
          </div>
        </BottomSheet>
      )}
    </AdminShell>
  )
}

function ProductForm({ form, setForm, updateForm, categories, uploadFiles, submitProduct, saving, editing, updateCategory }) {
  const selectedCategory = categories.find(c => String(c.id) === form.categoryId)
  const subcategories = subcategoriesFor(selectedCategory?.slug || 'other')
  const isStem = form.productType === 'flower_stem'
  const infoCard = form.productType === 'info_card'
  const noStock = infoCard || form.productType === 'service'

  return (
    <div className="space-y-3">
      <Field label="Название" value={form.name} onChange={updateForm('name')} placeholder="Пионовидные розы" />
      <TextArea label="Описание" value={form.description} onChange={updateForm('description')} placeholder="Короткое описание для карточки" />

      <Select label="Категория" value={form.categoryId} onChange={updateCategory} required>
        <option value="">Выберите категорию</option>
        {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
      </Select>

      <label className="text-xs font-bold app-faint uppercase">Подкатегория</label>
      <div className="grid grid-cols-2 gap-2">
        {subcategories.map(item => (
          <Choice
            key={item.id}
            active={form.productType === item.id}
            onClick={() => setForm(f => ({ ...f, productType: item.id, bouquetPrice: '', stemPrice: '', packQty: '', packPrice: '' }))}
          >
            {item.label}
          </Choice>
        ))}
      </div>

      {infoCard ? (
        <div className="rounded-2xl border border-mint app-soft px-3 py-3 text-sm leading-relaxed app-muted">
          Эта карточка показывается широкой плиткой, открывается по клику и не добавляется в корзину.
        </div>
      ) : (
        <>
          {!isStem ? (
            <Field label="Цена" type="number" value={form.bouquetPrice} onChange={updateForm('bouquetPrice')} placeholder="5900" />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Цена за штуку" type="number" value={form.stemPrice} onChange={updateForm('stemPrice')} placeholder="250" />
              <Field label="Цветов в пачке" type="number" value={form.packQty} onChange={updateForm('packQty')} placeholder="10" />
              <div className="col-span-2">
                <Field label="Цена за пачку" type="number" value={form.packPrice} onChange={updateForm('packPrice')} placeholder="2200" />
              </div>
            </div>
          )}

          {!noStock && (
            <Field
              label={isStem ? 'Остаток на складе, штук' : 'Остаток на складе'}
              type="number"
              value={form.stock}
              onChange={updateForm('stock')}
              placeholder="12"
            />
          )}
        </>
      )}

      <div>
        <p className="text-xs font-bold app-faint uppercase mb-2">Фото</p>
        <div className="grid grid-cols-2 gap-2">
          <FileButton label={infoCard ? 'Заменить фото' : 'Из галереи'} onChange={uploadFiles} />
          {!infoCard && <FileButton label="Камера" capture onChange={uploadFiles} />}
        </div>
        {form.images.length > 0 && (
          <div className="flex gap-2 overflow-x-auto mt-3">
            {form.images.map((src, i) => (
              <div key={src + i} className="relative flex-shrink-0">
                <img src={src} alt="" className={`${infoCard ? 'w-36 h-24' : 'w-20 h-20'} object-cover rounded-2xl border app-border`} />
                <button
                  onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))}
                  className="absolute -top-1 -right-1 w-6 h-6 rounded-full app-surface shadow text-xs"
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

function CategoryEditor({ categoryForm, setCategoryForm, categories, emojiOpen, setEmojiOpen, emojiInputRef, createCategory, deleteCategory, saving }) {
  const openEmojiInput = () => {
    setEmojiOpen(true)
    setTimeout(() => {
      emojiInputRef.current?.focus()
      emojiInputRef.current?.select()
    }, 60)
  }

  return (
    <div className="space-y-4">
      <Section title="Новая категория">
        <Field label="Название" value={categoryForm.name} onChange={e => setCategoryForm(f => ({ ...f, name: e.target.value }))} placeholder="Для мамы" />
        <button
          onClick={openEmojiInput}
          className="w-full flex items-center justify-between px-4 py-3 rounded-2xl app-input border"
        >
          <span className="text-sm font-bold app-text">Выбрать эмодзи</span>
          <span className="text-2xl">{categoryForm.emoji}</span>
        </button>
        {emojiOpen && (
          <div className="rounded-2xl border app-border app-bg p-3">
            <input
              ref={emojiInputRef}
              autoFocus
              inputMode="text"
              value={categoryForm.emoji}
              onChange={e => setCategoryForm(f => ({ ...f, emoji: e.target.value.slice(0, 4) }))}
              className="w-full px-3 py-3 rounded-xl border app-input text-2xl outline-none focus:border-accent"
              placeholder="🌸"
            />
          </div>
        )}
        <button disabled={saving} onClick={createCategory} className="w-full py-3.5 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">Добавить категорию</button>
      </Section>

      <Section title="Текущие категории">
        <div className="space-y-2">
          {categories.map(c => (
            <div key={c.id} className="flex items-center gap-3 py-2 border-b app-border last:border-0">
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
    <div className="flex items-center gap-3 py-3 border-b app-border last:border-0">
      <img src={product.images?.[0] || ''} alt="" className="w-14 h-14 rounded-2xl app-soft object-cover flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold app-text truncate">{product.name}</p>
        <p className="text-xs app-faint">
          {[typeLabel(effectiveProductType(product)), stockLabel].filter(Boolean).join(' · ')}
        </p>
        <p className={`text-[11px] mt-0.5 ${visible ? 'text-green-500' : 'app-faint'}`}>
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
        <button onClick={onEdit} className="w-9 h-9 rounded-xl app-input border text-lg">✏️</button>
        <button onClick={onDelete} className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 text-lg">❌</button>
      </div>
    </div>
  )
}

function FanMenu({ open, onToggle, onAction }) {
  const actions = [
    { id: 'product', label: 'Товар', x: -104, y: -94 },
    { id: 'info', label: 'Информация', x: 104, y: -94 },
  ]
  return (
    <div className="fixed left-1/2 bottom-6 z-50 -translate-x-1/2">
      <div className="relative w-20 h-20">
        {actions.map(action => {
          return (
            <button
              key={action.id}
              onClick={() => onAction(action.id)}
              className="absolute left-1/2 top-1/2 w-[104px] rounded-2xl app-surface px-3 py-2.5 text-center text-[13px] font-bold shadow-lg border transition-all duration-300 ease-out"
              style={{
                transform: open
                  ? `translate(calc(-50% + ${action.x}px), calc(-50% + ${action.y}px)) scale(1)`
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
          className={`absolute left-1/2 top-1/2 w-16 h-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-2xl transition-transform duration-300 ${open ? 'rotate-45' : 'rotate-0'}`}
          aria-label="Добавить"
        >
          <span className="absolute left-1/2 top-1/2 block h-1 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
          <span className="absolute left-1/2 top-1/2 block h-7 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </button>
      </div>
    </div>
  )
}

function BottomSheet({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 app-overlay" onClick={onClose} />
      <div className="absolute left-0 right-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[28px] app-surface px-4 pb-6 pt-3 shadow-2xl animate-sheet">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
        <div className="sticky top-0 z-10 -mx-4 app-surface px-4 pb-3 flex items-center gap-3">
          <h2 className="flex-1 text-lg font-bold app-text">{title}</h2>
          <button onClick={onClose} className="w-9 h-9 rounded-full app-soft app-muted text-lg">x</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function AdminShell({ title, onBack, children }) {
  return (
    <div className="min-h-screen app-bg pb-32">
      <div className="sticky top-0 z-40 app-header backdrop-blur border-b px-4 py-4 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{title}</h1>
      </div>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="app-surface rounded-2xl p-4 border space-y-3">
      <p className="text-xs font-bold app-faint uppercase tracking-widest">{title}</p>
      {children}
    </div>
  )
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold app-faint uppercase">{label}</span>
      <input {...props} className="mt-1 w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent" />
    </label>
  )
}

function TextArea({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold app-faint uppercase">{label}</span>
      <textarea {...props} rows={3} className="mt-1 w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent resize-none" />
    </label>
  )
}

function Select({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-bold app-faint uppercase">{label}</span>
      <select {...props} className="mt-1 w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent">
        {children}
      </select>
    </label>
  )
}

function Choice({ active, children, onClick }) {
  return <button onClick={onClick} className={`py-3 rounded-2xl text-sm font-bold border ${active ? 'bg-accent text-white border-accent' : 'app-surface app-text'}`}>{children}</button>
}

function FileButton({ label, capture, onChange }) {
  return (
    <label className="block text-center py-3 rounded-2xl app-input border text-sm font-bold app-text">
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

function parseFaqContent(content) {
  try {
    const parsed = JSON.parse(content || '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.map(item => ({
      question: String(item?.question || ''),
      answer: String(item?.answer || ''),
    }))
  } catch {
    return []
  }
}

function stringifyFaqItems(items) {
  return JSON.stringify(
    items
      .map(item => ({
        question: item.question.trim(),
        answer: item.answer.trim(),
      }))
      .filter(item => item.question || item.answer),
    null,
    2,
  )
}

function FaqEditor({ block, onChange }) {
  const items = parseFaqContent(block.content)
  const safeItems = items.length ? items : [{ question: '', answer: '' }]

  const updateItem = (index, key, value) => {
    const next = safeItems.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [key]: value } : item
    ))
    onChange({ ...block, content: stringifyFaqItems(next) })
  }

  const addItem = () => {
    onChange({
      ...block,
      content: stringifyFaqItems([...safeItems, { question: '', answer: '' }]),
    })
  }

  const removeItem = (index) => {
    const next = safeItems.filter((_, itemIndex) => itemIndex !== index)
    onChange({ ...block, content: stringifyFaqItems(next.length ? next : [{ question: '', answer: '' }]) })
  }

  return (
    <div className="space-y-3">
      {safeItems.map((item, index) => (
        <div key={index} className="rounded-2xl border app-border app-bg p-3 space-y-2">
          <div className="flex items-center gap-2">
            <p className="flex-1 text-xs font-bold app-faint uppercase">Вопрос {index + 1}</p>
            <button
              onClick={() => removeItem(index)}
              className="w-8 h-8 rounded-xl bg-red-50 border border-red-100 text-sm"
              aria-label="Удалить вопрос"
            >
              x
            </button>
          </div>
          <input
            value={item.question}
            onChange={e => updateItem(index, 'question', e.target.value)}
            placeholder="Вопрос"
            className="w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent"
          />
          <textarea
            value={item.answer}
            onChange={e => updateItem(index, 'answer', e.target.value)}
            placeholder="Ответ"
            rows={4}
            className="w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent resize-none"
          />
        </div>
      ))}
      <button
        onClick={addItem}
        className="w-full py-3 rounded-2xl app-input border text-sm font-bold app-text"
      >
        Добавить вопрос
      </button>
    </div>
  )
}

function InfoEditor({ block, onChange, onSave, onUpload, saving }) {
  const textRef = useRef(null)

  const insertAroundSelection = (before, after = before) => {
    const textarea = textRef.current
    if (!textarea) return
    const start = textarea.selectionStart ?? block.content.length
    const end = textarea.selectionEnd ?? block.content.length
    const selected = block.content.slice(start, end)
    const nextContent = `${block.content.slice(0, start)}${before}${selected}${after}${block.content.slice(end)}`
    onChange({ ...block, content: nextContent })
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + before.length, end + before.length)
    }, 0)
  }

  const insertText = (value) => {
    const textarea = textRef.current
    if (!textarea) return
    const start = textarea.selectionStart ?? block.content.length
    const end = textarea.selectionEnd ?? block.content.length
    const nextContent = `${block.content.slice(0, start)}${value}${block.content.slice(end)}`
    onChange({ ...block, content: nextContent })
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + value.length, start + value.length)
    }, 0)
  }

  return (
    <Section title={block.key}>
      <Field label="Заголовок" value={block.title} onChange={e => onChange({ ...block, title: e.target.value })} />
      {block.key === 'about' && (
        <div>
          <p className="text-xs font-bold app-faint uppercase mb-2">Фото 16:9</p>
          {block.image_url ? (
            <div className="relative">
              <img src={block.image_url} alt="" className="w-full aspect-[16/9] object-cover rounded-2xl shadow-xl shadow-gray-900/15" />
              <button
                onClick={() => onChange({ ...block, image_url: null })}
                className="absolute right-2 top-2 w-8 h-8 rounded-full app-surface shadow app-muted font-bold"
                aria-label="Удалить фото"
              >
                x
              </button>
            </div>
          ) : (
            <FileButton label="Загрузить фото" onChange={onUpload} />
          )}
        </div>
      )}
      {block.key === 'faq' ? (
        <FaqEditor block={block} onChange={onChange} />
      ) : (
        <div>
          <span className="text-xs font-bold app-faint uppercase">Текст</span>
          <div className="mt-1 mb-2 flex flex-wrap gap-2">
            <button onClick={() => insertAroundSelection('**')} className="w-9 h-9 rounded-xl app-input border font-extrabold app-text" aria-label="Жирный">B</button>
            <button onClick={() => insertAroundSelection('_')} className="w-9 h-9 rounded-xl app-input border italic font-semibold app-text" aria-label="Курсив">I</button>
            {['🚀', '✨', '📈'].map(item => (
              <button key={item} onClick={() => insertText(item)} className="w-9 h-9 rounded-xl app-input border text-lg" aria-label={`Добавить ${item}`}>
                {item}
              </button>
            ))}
          </div>
          <textarea
            ref={textRef}
            value={block.content}
            onChange={e => onChange({ ...block, content: e.target.value })}
            rows={5}
            className="w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent resize-none"
          />
        </div>
      )}
      <button disabled={saving} onClick={onSave} className="w-full py-3 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">
        {saving ? 'Сохраняю...' : 'Сохранить'}
      </button>
    </Section>
  )
}
