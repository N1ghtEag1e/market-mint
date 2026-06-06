import { useState } from 'react'
import { api } from '../api'

const tg = window.Telegram?.WebApp

const TIME_SLOTS = Array.from({ length: 28 }, (_, i) => {
  const h = 8 + Math.floor(i / 2)
  const m = i % 2 === 0 ? '00' : '30'
  return `${String(h).padStart(2, '0')}:${m}`
}).filter((_, i) => i < 28)

function nextDays(n = 7) {
  const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i)
    return {
      value: d.toISOString().split('T')[0],
      label: i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : days[d.getDay()],
      date: `${d.getDate()} ${months[d.getMonth()]}`,
    }
  })
}

export default function OrderForm({ cart, onSuccess, onBack }) {
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', city: '' })
  const [date, setDate] = useState(nextDays()[0].value)
  const [slot, setSlot] = useState('')
  const [isGift, setIsGift] = useState(false)
  const [recipient, setRecipient] = useState({ name: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const now = new Date()
  const todayStr = now.toISOString().split('T')[0]
  const isToday = date === todayStr

  const availableSlots = TIME_SLOTS.filter(s => {
    if (!isToday) return true
    const h = parseInt(s.split(':')[0])
    return h > now.getHours() + 2
  })

  const submit = async () => {
    if (!form.fullName.trim()) return setError('Введите имя')
    if (!form.phone.trim()) return setError('Введите телефон')
    if (!slot) return setError('Выберите время доставки')
    setError('')
    setLoading(true)

    try {
      const user = tg?.initDataUnsafe?.user
      const order = await api.createOrder({
        telegram_id: user?.id || null,
        full_name: form.fullName,
        phone: form.phone,
        address: [form.city, form.address].filter(Boolean).join(', '),
        delivery_date: date,
        delivery_slot: slot,
        is_gift: isGift,
        recipient_name: isGift ? recipient.name : null,
        recipient_phone: isGift ? recipient.phone : null,
        total: cart.total,
        items: cart.items.map(i => ({
          product_id: i.id,
          product_name: i.name,
          quantity: i.quantity,
          unit_qty: i.qty || 1,
          price: i.price * i.quantity,
        })),
      })
      onSuccess(order)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <div className="bg-white px-4 py-4 border-b border-gray-100 flex items-center gap-3">
        <button onClick={onBack} className="text-accent font-semibold text-sm">‹ Назад</button>
        <h1 className="font-bold text-lg flex-1">Оформление заказа</h1>
      </div>

      <div className="px-4 pt-4 space-y-4">

        {/* Date */}
        <Block title="Дата доставки">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {nextDays().map(d => (
              <button key={d.value} onClick={() => { setDate(d.value); setSlot('') }}
                className={`flex-shrink-0 flex flex-col items-center px-3 py-2.5 rounded-xl border
                  text-sm font-semibold transition-all min-w-[62px]
                  ${date === d.value ? 'bg-accent text-white border-accent' : 'bg-white text-gray-700 border-gray-200'}`}>
                <span className="text-[10px] font-semibold uppercase opacity-70">{d.label}</span>
                <span className="mt-0.5">{d.date}</span>
              </button>
            ))}
          </div>
        </Block>

        {/* Time */}
        <Block title="Время доставки">
          <div className="grid grid-cols-3 gap-2">
            {availableSlots.map(s => (
              <button key={s} onClick={() => setSlot(s)}
                className={`py-2.5 rounded-xl border text-sm font-semibold transition-all
                  ${slot === s ? 'bg-accent text-white border-accent' : 'bg-white text-gray-700 border-gray-200'}`}>
                {s}
              </button>
            ))}
          </div>
        </Block>

        {/* Contacts */}
        <Block title="Ваши данные">
          <Field label="Имя" value={form.fullName} onChange={set('fullName')} placeholder="Иван Иванов" />
          <Field label="Телефон" value={form.phone} onChange={set('phone')} placeholder="+7 999 000-00-00" type="tel" />
        </Block>

        {/* Address */}
        <Block title="Адрес доставки">
          <Field label="Город" value={form.city} onChange={set('city')} placeholder="Москва" />
          <Field label="Улица, дом, квартира" value={form.address} onChange={set('address')} placeholder="ул. Ленина, 12, кв. 34" />
        </Block>

        {/* Gift toggle */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="flex-1">
              <p className="font-semibold text-sm text-gray-800">Это подарок 🎁</p>
              <p className="text-xs text-gray-400 mt-0.5">Доставить другому человеку</p>
            </div>
            <div
              onClick={() => setIsGift(g => !g)}
              className={`w-12 h-7 rounded-full transition-colors relative
                ${isGift ? 'bg-accent' : 'bg-gray-200'}`}>
              <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform
                ${isGift ? 'translate-x-6' : 'translate-x-1'}`} />
            </div>
          </label>
          {isGift && (
            <div className="mt-3 space-y-2 pt-3 border-t border-gray-100">
              <Field label="Имя получателя" value={recipient.name}
                onChange={e => setRecipient(r => ({ ...r, name: e.target.value }))} placeholder="Мария Иванова" />
              <Field label="Телефон получателя" value={recipient.phone}
                onChange={e => setRecipient(r => ({ ...r, phone: e.target.value }))} placeholder="+7 999 000-00-00" type="tel" />
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Состав заказа</p>
          {cart.items.map(item => (
            <div key={item.key} className="flex justify-between text-sm text-gray-700 mb-1.5">
              <span>{item.name} × {item.quantity}</span>
              <span className="font-semibold">{(item.price * item.quantity).toLocaleString('ru-RU')} ₽</span>
            </div>
          ))}
          <div className="flex justify-between font-bold text-base mt-3 pt-3 border-t border-gray-100">
            <span>Итого</span>
            <span className="text-accent">{cart.total.toLocaleString('ru-RU')} ₽</span>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3">
        <button
          onClick={submit}
          disabled={loading}
          className="w-full py-3.5 bg-accent text-white rounded-2xl font-bold text-base
            disabled:opacity-50 transition-opacity"
        >
          {loading ? 'Оформляем...' : `Подтвердить заказ · ${cart.total.toLocaleString('ru-RU')} ₽`}
        </button>
      </div>
    </div>
  )
}

function Block({ title, children }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">{title}</p>
      {children}
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div className="mb-2">
      <label className="text-xs text-gray-400 font-semibold">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200
          text-sm text-gray-800 outline-none focus:border-accent transition-colors bg-gray-50"
      />
    </div>
  )
}
