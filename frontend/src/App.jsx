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
import { isInfoCard } from './productConfig'

const tg = window.Telegram?.WebApp
if (tg) {
  tg.expand()
  tg.ready()
}

const THEME_META = {
  mint: { bg: '#F0FFFA', header: '#F0FFFA' },
  light: { bg: '#f8fafc', header: '#f8fafc' },
  dark: { bg: '#16111f', header: '#16111f' },
}

const FAQ_ITEMS = [
  {
    question: 'Что значит шаблонные решения?',
    answer: 'У нас есть заготовка в виде магазина, который вы сейчас просматриваете, на основе которой мы собираем готовый продукт именно под вас. Это не значит, что продукт будет урезанным и скучным, это значит, что мы на тратим время на написание базы, а концентрируемся на адаптации под ваш стиль, товары и уникальные функции',
  },
  {
    question: 'Почему вы не продаёте ваши услуги через ваш демо-магазин?',
    answer: 'Мы молодая команда и пока не располагаем всеми необходимыми ресурсами для продажи через собственный продукт. Это планируется ввести при масштабирование',
  },
  {
    question: 'Нужно ли делать что-то самому?',
    answer: 'В техническом плане - нет. От вас требуется только подробное ТЗ с описанием всех пожеланий, особенностей магазина и работе внутренней инфраструктуры, чтобы мы могли составить для вас персональный план работы. После создания продукта мы можем поддерживать его автономную работу сами, либо полностью передать его вам "под ключ"',
  },
  {
    question: 'Сколько длится разработка продукта?',
    answer: 'Всё зависит от ваших запросов, если они минимальны, то мы справимся за 2-3 дня. В ином случае разработка может занять от 5 до 14 дней, в самых сложных случаях. Точные сроки мы сообщим при составление персонального плана работы',
  },
  {
    question: 'Сколько стоит ваш продукт?',
    answer: 'На этот вопрос мы ответим вам лично, напишите нам и всё узнаете!',
  },
]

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
  const [theme, setTheme] = useState(() => {
    const saved = window.localStorage?.getItem('market-mint-theme')
    return ['mint', 'light', 'dark'].includes(saved) ? saved : 'mint'
  })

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

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage?.setItem('market-mint-theme', theme)
    const meta = THEME_META[theme] || THEME_META.mint
    tg?.setHeaderColor?.(meta.header)
    tg?.setBackgroundColor?.(meta.bg)
  }, [theme])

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

  const infoBlockByKey = (key) => infoBlocks.find(item => item.key === key)

  const filteredProducts = products.filter(p => {
    if (p.is_hidden) return false
    if (activeCategory === 'all') return !isInfoCard(p)
    return p.category?.slug === activeCategory
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen app-bg app-faint">
        <div className="text-center">
          <div className="text-4xl mb-3">🌷</div>
          <div className="text-sm">Загрузка...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen app-bg font-sans">
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onNavigate={openMenuPage}
        isAdmin={isAdmin}
        user={currentUser}
        theme={theme}
        onTheme={setTheme}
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
        <AboutPage
          block={infoBlockByKey('about')}
          fallback={infoByKey(
            'about',
            '**Market Mint** помогает бизнесу превращать внимание аудитории в заявки, продажи и устойчивый рост. 🚀\n\nMore Leads. More Sales. More Growth.',
          )}
          onBack={goHome}
        />
      )}

      {view === 'profile' && (
        <ProfilePage
          user={currentUser}
          dates={importantDates}
          onBack={goHome}
          onDates={setImportantDates}
          onUser={setCurrentUser}
        />
      )}

      {view === 'contacts' && (
        <MenuPage title={infoBlockByKey('contacts')?.title || 'Контакты'} onBack={goHome}>
          {renderRichText(infoByKey('contacts', 'Напишите нам в Telegram, и мы обсудим ваш проект.'))}
        </MenuPage>
      )}

      {view === 'faq' && (
        <FaqPage block={infoBlockByKey('faq')} onBack={goHome} />
      )}
    </div>
  )
}

function ProfilePage({ user, dates, onBack, onDates, onUser }) {
  const [label, setLabel] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [contactLoading, setContactLoading] = useState(false)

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

  const refreshUser = async (attempt = 0) => {
    try {
      const nextUser = await api.syncMe()
      onUser(nextUser)
      if (!nextUser.phone && attempt < 5) {
        setTimeout(() => refreshUser(attempt + 1), 900)
        return
      }
      if (!nextUser.phone) {
        setError('Телефон пока не получен. Попробуйте подтвердить доступ еще раз.')
      }
      setContactLoading(false)
    } catch (e) {
      setError(e.message)
      setContactLoading(false)
    }
  }

  const requestContact = () => {
    if (user?.phone || contactLoading) return
    setError('')
    if (tg?.requestContact) {
      setContactLoading(true)
      tg.requestContact(async (sent) => {
        if (sent) {
          setTimeout(refreshUser, 1200)
        } else {
          setContactLoading(false)
        }
      })
    } else {
      tg?.showAlert?.('Откройте этот раздел внутри Telegram, чтобы поделиться телефоном.')
    }
  }

  useEffect(() => {
    if (user?.phone) setContactLoading(false)
  }, [user?.phone])

  return (
    <div className="min-h-screen app-bg pb-10">
      <div className="app-header px-4 py-4 border-b flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">Профиль</h1>
      </div>
      <div className="px-4 py-5 space-y-4">
        <div className="app-surface rounded-2xl p-4 border flex items-center gap-3">
          {user?.photo_url ? (
            <img src={user.photo_url} alt="" className="w-14 h-14 rounded-full object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-accent text-white flex items-center justify-center text-xl font-bold">
              {name[0] || 'M'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-bold app-text truncate">{name}</p>
          <p className="text-xs app-faint">{user?.phone ? user.phone : 'Телефон не указан'}</p>
          </div>
        </div>

        <div className="app-surface rounded-2xl p-4 border space-y-3">
          <p className="text-xs font-bold app-faint uppercase tracking-widest">Важные даты</p>
          <p className="text-sm leading-relaxed app-muted">
            Сохраните дни рождения, годовщины и другие события. Бот напомнит заранее и поможет быстро подобрать товар или услугу под повод.
          </p>
          {!user?.phone && (
            <div className="rounded-2xl app-soft border border-mint p-3 space-y-2">
              <p className="text-sm font-semibold app-text">Авторизация по телефону</p>
              <p className="text-xs leading-relaxed app-muted">
                Телефон нужен только для этого раздела и оформления заказов. После подтверждения мы больше не будем просить его повторно.
              </p>
              <button
                onClick={requestContact}
                disabled={contactLoading}
                className="w-full py-2.5 rounded-xl bg-accent text-white text-sm font-bold disabled:opacity-50"
              >
                {contactLoading ? 'Ожидаем подтверждение...' : 'Поделиться телефоном'}
              </button>
            </div>
          )}
          <input
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Например, день рождения мамы"
            className="w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent"
          />
          <input
            value={date}
            onChange={e => setDate(e.target.value)}
            type="date"
            className="w-full px-3 py-2.5 rounded-xl border app-input text-sm outline-none focus:border-accent"
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button disabled={saving} onClick={addDate} className="w-full py-3 rounded-2xl bg-accent text-white font-bold disabled:opacity-50">
            Добавить дату
          </button>
        </div>

        <div className="app-surface rounded-2xl p-4 border space-y-2">
          <p className="text-xs font-bold app-faint uppercase tracking-widest">Календарь</p>
          {dates.length === 0 ? (
            <p className="text-sm app-faint py-4 text-center">Пока нет важных дат</p>
          ) : dates.map(item => (
            <div key={item.id} className="flex items-center gap-3 py-2 border-b app-border last:border-0">
              <div className="w-12 h-12 rounded-2xl bg-mint-soft text-accent flex flex-col items-center justify-center">
                <span className="text-base font-bold">{String(item.day).padStart(2, '0')}</span>
                <span className="text-[10px] font-bold">{String(item.month).padStart(2, '0')}</span>
              </div>
              <span className="flex-1 text-sm font-semibold app-text">{item.label}</span>
              <button onClick={() => removeDate(item.id)} className="text-lg px-2 py-1">❌</button>
            </div>
          ))}
        </div>

        {user?.phone && (
          <div className="rounded-2xl app-surface border px-4 py-3 text-sm app-muted">
            Телефон подтвержден. Напоминания и оформление заказов готовы к работе.
          </div>
        )}
      </div>
    </div>
  )
}

function MenuPage({ title, children, onBack }) {
  return (
    <div className="min-h-screen app-bg">
      <div className="app-header px-4 py-4 border-b flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{title}</h1>
      </div>
      <div className="px-4 py-5">
        <div className="app-surface rounded-2xl p-4 border space-y-3 text-sm leading-relaxed app-muted">
          {children}
        </div>
      </div>
    </div>
  )
}

function AboutPage({ block, fallback, onBack }) {
  const text = block?.content || fallback

  return (
    <div className="min-h-screen app-bg overflow-hidden">
      <div className="app-header px-4 py-4 border-b flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{block?.title || 'О магазине'}</h1>
      </div>

      <div className="px-4 pt-6 pb-10 space-y-6">
        {block?.image_url && (
          <div>
            <img
              src={block.image_url}
              alt=""
              className="w-full aspect-[16/9] rounded-[24px] object-cover app-card-shadow"
            />
          </div>
        )}

        <div className="space-y-4 text-[15px] leading-7 app-muted">
          {renderRichText(text)}
        </div>
      </div>
    </div>
  )
}

function parseFaqItems(content) {
  try {
    const parsed = JSON.parse(content || '[]')
    if (!Array.isArray(parsed)) return FAQ_ITEMS
    const normalized = parsed
      .map(item => ({
        question: String(item?.question || '').trim(),
        answer: String(item?.answer || '').trim(),
      }))
      .filter(item => item.question && item.answer)
    return normalized.length ? normalized : FAQ_ITEMS
  } catch {
    return FAQ_ITEMS
  }
}

function FaqPage({ block, onBack }) {
  const [openId, setOpenId] = useState(0)
  const items = parseFaqItems(block?.content)

  return (
    <div className="min-h-screen app-bg">
      <div className="app-header px-4 py-4 border-b flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">{block?.title || 'FAQ'}</h1>
      </div>
      <div className="px-4 py-5 space-y-2">
        {items.map((item, index) => {
          const isOpen = openId === index
          return (
            <div key={item.question} className="app-surface border rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenId(isOpen ? null : index)}
                className="w-full px-4 py-4 flex items-center gap-3 text-left"
              >
                <span className="flex-1 text-sm font-bold app-text">{item.question}</span>
                <span className={`text-xl app-faint transition-transform ${isOpen ? 'rotate-90' : ''}`}>›</span>
              </button>
              {isOpen && (
                <div className="px-4 pb-4 -mt-1 text-sm leading-6 app-muted">
                  {item.answer}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function renderRichText(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((paragraph, index) => (
      <p key={index}>{renderInlineMarkup(paragraph)}</p>
    ))
}

function renderInlineMarkup(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|_[^_]+_|@[A-Za-z0-9_]{5,32})/g)
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-extrabold app-text">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('_') && part.endsWith('_')) {
      return <em key={index} className="italic app-text">{part.slice(1, -1)}</em>
    }
    if (/^@[A-Za-z0-9_]{5,32}$/.test(part)) {
      return (
        <a
          key={index}
          href={`https://t.me/${part.slice(1)}`}
          target="_blank"
          rel="noreferrer"
          className="font-bold text-accent underline underline-offset-4"
        >
          {part}
        </a>
      )
    }
    return part
  })
}
