import { useState, useEffect } from 'react'
import { api } from './api'
import { useCart } from './hooks/useCart'
import Header from './components/Header'
import Drawer from './components/Drawer'
import Catalog from './components/Catalog'
import ProductDetail from './components/ProductDetail'
import CartDrawer from './components/CartDrawer'
import OrderForm from './components/OrderForm'
import OrderSuccess from './components/OrderSuccess'

const tg = window.Telegram?.WebApp
if (tg) { tg.expand(); tg.ready() }

export default function App() {
  const [view, setView] = useState('home')        // home | detail | checkout | success
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [products, setProducts] = useState([])
  const [featured, setFeatured] = useState(null)
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [loading, setLoading] = useState(true)
  const [lastOrder, setLastOrder] = useState(null)

  const cart = useCart()

  useEffect(() => {
    Promise.all([api.getProducts(), api.getCategories(), api.getFeatured()])
      .then(([prods, cats, feat]) => {
        setProducts(prods)
        setCategories(cats)
        setFeatured(feat)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  // Telegram MainButton
  useEffect(() => {
    if (!tg) return
    if ((view === 'home' || view === 'detail') && cart.total > 0) {
      tg.MainButton.text = `Корзина: ${cart.total.toLocaleString('ru-RU')} ₽`
      tg.MainButton.show()
      tg.MainButton.onClick(() => setCartOpen(true))
    } else if (view === 'checkout') {
      tg.MainButton.text = `Оформить на ${cart.total.toLocaleString('ru-RU')} ₽`
      tg.MainButton.show()
    } else {
      tg.MainButton.hide()
    }
    return () => tg.MainButton.offClick(() => setCartOpen(true))
  }, [view, cart.total])

  const goHome = () => { setView('home'); tg?.BackButton.hide() }

  const openProduct = (p) => {
    setSelectedProduct(p)
    setView('detail')
    tg?.BackButton.show()
    tg?.BackButton.onClick(goHome)
  }

  const openCheckout = () => {
    setCartOpen(false)
    setView('checkout')
    tg?.BackButton.show()
    tg?.BackButton.onClick(() => { setView('home'); tg.BackButton.hide() })
  }

  const onOrderSuccess = (order) => {
    setLastOrder(order)
    cart.clearCart()
    setView('success')
    tg?.BackButton.hide()
    tg?.MainButton.hide()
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
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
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
            onBurger={() => setDrawerOpen(true)}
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
          onBack={() => { setView('home'); tg?.BackButton.hide() }}
        />
      )}

      {view === 'success' && (
        <OrderSuccess order={lastOrder} onHome={goHome} />
      )}
    </div>
  )
}
