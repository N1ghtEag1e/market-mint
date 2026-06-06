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
        <MenuPage title="Профиль" onBack={goHome}>
          <p>Профиль привязан к Telegram-аккаунту. Заказы, напоминания и важные даты сохраняются по вашему Telegram ID.</p>
          <p>{infoByKey('contacts', 'Если нужно добавить важную дату или изменить контактные данные, напишите менеджеру в этом же чате.')}</p>
        </MenuPage>
      )}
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
