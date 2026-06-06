import { useCallback, useState, useEffect } from 'react'
import { api } from './api'
import { useCart } from './hooks/useCart'
import Header from './components/Header'
import Drawer from './components/Drawer'
import Catalog from './components/Catalog'
import ProductDetail from './components/ProductDetail'
import CartDrawer from './components/CartDrawer'
import OrderForm from './components/OrderForm'
import OrderSuccess from './components/OrderSuccess'
import AdminPanel from './components/AdminPanel'

const tg = window.Telegram?.WebApp
if (tg) { tg.expand(); tg.ready() }

export default function App() {
  const [view, setView] = useState(new URLSearchParams(window.location.search).get('admin') === '1' ? 'admin' : 'home')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [products, setProducts] = useState([])
  const [featured, setFeatured] = useState(null)
  const [categories, setCategories] = useState([])
  const [infoBlocks, setInfoBlocks] = useState([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [importantDates, setImportantDates] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [lastOrder, setLastOrder] = useState(null)

  const cart = useCart()

  const goHome = useCallback(() => {
    setView('home')
    setSelectedProduct(null)
  }, [])

  const openCart = useCallback(() => setCartOpen(true), [])

  useEffect(() => {
    Promise.all([api.getProducts(), api.getCategories(), api.getFeatured(), api.getInfo()])
      .then(([prods, cats, feat, info]) => {
        setProducts(prods)
        setCategories(cats)
        setFeatured(feat)
        setInfoBlocks(info)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    api.admin.getDashboard()
      .then(() => setIsAdmin(true))
      .catch(() => setIsAdmin(false))
  }, [])

  useEffect(() => {
    api.syncMe()
      .then(user => {
        setCurrentUser(user)
        return api.getImportantDates()
      })
      .then(setImportantDates)
      .catch(() => {})
  }, [])

  // Telegram MainButton
  useEffect(() => {
    if (!tg) return
    if ((view === 'home' || view === 'detail') && cart.total > 0) {
      tg.MainButton.text = `Корзина: ${cart.total.toLocaleString('ru-RU')} ₽`
      tg.MainButton.show()
      tg.MainButton.onClick(openCart)
    } else {
      tg.MainButton.hide()
    }
    return () => tg.MainButton.offClick(openCart)
  }, [view, cart.total, openCart])

  useEffect(() => {
    if (!tg) return
    const showBack = !['home', 'success'].includes(view)
    if (showBack) {
      tg.BackButton.show()
      tg.BackButton.onClick(goHome)
    } else {
      tg.BackButton.hide()
    }
    return () => tg.BackButton.offClick(goHome)
  }, [view, goHome])

  const openProduct = (p) => {
    setSelectedProduct(p)
    setView('detail')
  }

  const openCheckout = () => {
    setCartOpen(false)
    setView('checkout')
  }

  const onOrderSuccess = (order) => {
    setLastOrder(order)
    cart.clearCart()
    setView('success')
  }

  const openDrawer = () => {
    setDrawerOpen(true)
  }

  const openMenuPage = (page) => {
    setDrawerOpen(false)
    setView(page)
  }

  const infoByKey = (key, fallback) => {
    const block = infoBlocks.find(item => item.key === key)
    return block?.content || fallback
  }

  const filteredProducts = products.filter(p =>
    !p.is_hidden && (activeCategory === 'all' || p.category?.slug === activeCategory)
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-400">
        <div className="text-center">
          <div className="text-4xl mb-3">🌷</div>
          <div className="text-sm">Загрузка...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={openMenuPage}
        isAdmin={isAdmin}
        user={currentUser}
      />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onCheckout={openCheckout}
      />

      {view === 'home' && (
        <>
          <Header
            cartCount={cart.count}
            onBurger={openDrawer}
            onCart={() => setCartOpen(true)}
          />
          <Catalog
            products={filteredProducts}
            featured={featured}
            categories={categories}
            activeCategory={activeCategory}
            onCategory={setActiveCategory}
            onProduct={openProduct}
            cart={cart}
          />
        </>
      )}

      {view === 'detail' && selectedProduct && (
        <ProductDetail
          product={selectedProduct}
          cart={cart}
          onBack={goHome}
        />
      )}

      {view === 'checkout' && (
        <OrderForm
          cart={cart}
          onSuccess={onOrderSuccess}
          onBack={goHome}
        />
      )}

      {view === 'success' && (
        <OrderSuccess order={lastOrder} onHome={goHome} />
      )}

      {view === 'admin' && (
        <AdminPanel onBack={goHome} />
      )}

      {view === 'about' && (
        <MenuPage title="О магазине" onBack={goHome}>
          <p>{infoByKey('about', 'Dobro Flowers собирает свежие букеты и композиции с доставкой по городу.')}</p>
        </MenuPage>
      )}

      {view === 'delivery' && (
        <MenuPage title="Доставка" onBack={goHome}>
          <p>{infoByKey('delivery', 'Укажите дату, удобный временной слот, адрес и контактный телефон при оформлении заказа.')}</p>
        </MenuPage>
      )}

      {view === 'profile' && (
        <ProfilePage
          user={currentUser}
          dates={importantDates}
          onBack={goHome}
          onDates={setImportantDates}
        />
      )}
    </div>
  )
}

function ProfilePage({ user, dates, onBack, onDates }) {
  const [label, setLabel] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Профиль'

  const addDate = async () => {
    setError('')
    if (!label.trim()) return setError('Введите название события')
    if (!date) return setError('Выберите дату')
    const selected = new Date(`${date}T00:00:00`)
    setSaving(true)
    try {
      const created = await api.createImportantDate({
        label: label.trim(),
        month: selected.getMonth() + 1,
        day: selected.getDate(),
      })
      onDates([...dates, created])
      setLabel('')
      setDate('')
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const removeDate = async (id) => {
    setSaving(true)
    try {
      await api.deleteImportantDate(id)
      onDates(dates.filter(item => item.id !== id))
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const requestContact = () => {
    if (tg?.requestContact) {
      tg.requestContact(() => {
        tg.showAlert?.('Если вы подтвердили передачу телефона, бот сохранит его в профиле.')
      })
    } else {
      tg?.showAlert?.('Откройте чат с ботом и нажмите кнопку "Поделиться телефоном".')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      <div className="bg-white px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">Профиль</h1>
      </div>
      <div className="px-4 py-5 space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center gap-3">
          {user?.photo_url ? (
            <img src={user.photo_url} alt="" className="w-14 h-14 rounded-full object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-accent text-white flex items-center justify-center text-xl font-bold">
              {name[0] || 'D'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 truncate">{name}</p>
            <p className="text-xs text-gray-400">{user?.phone ? user.phone : 'Телефон не указан'}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Важные даты</p>
          <p className="text-sm leading-relaxed text-gray-600">
            Отметьте дни рождения, годовщины и другие важные события. Бот напомнит вам за неделю и предложит идеи цветов.
          </p>
          <input
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Например, день рождения мамы"
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none focus:border-accent"
          />
          <input
            value={date}
            onChange={e => setDate(e.target.value)}
            type="date"
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none focus:border-accent"
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button disabled={saving} onClick={addDate} className="w-full py-3 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">
            Добавить дату
          </button>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-2">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Календарь</p>
          {dates.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center">Пока нет важных дат</p>
          ) : dates.map(item => (
            <div key={item.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 text-accent flex flex-col items-center justify-center">
                <span className="text-base font-bold">{String(item.day).padStart(2, '0')}</span>
                <span className="text-[10px] font-bold">{String(item.month).padStart(2, '0')}</span>
              </div>
              <span className="flex-1 text-sm font-semibold text-gray-800">{item.label}</span>
              <button onClick={() => removeDate(item.id)} className="text-lg px-2 py-1">❌</button>
            </div>
          ))}
        </div>

        <button onClick={requestContact} className="w-full py-3 rounded-2xl bg-white border border-gray-100 text-sm font-bold text-gray-700">
          📱 Поделиться телефоном
        </button>
      </div>
    </div>
  )
}

function MenuPage({ title, children, onBack }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{title}</h1>
      </div>
      <div className="px-4 py-5">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3 text-sm leading-relaxed text-gray-600">
          {children}
        </div>
      </div>
    </div>
  )
}
