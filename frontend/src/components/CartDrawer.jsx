export default function CartDrawer({ open, onClose, cart, onCheckout }) {
  return (
    <>
      {open && <div className="fixed inset-0 app-overlay z-50" onClick={onClose} />}
      <div className={`fixed right-0 top-0 h-full w-full max-w-sm app-surface z-50
        shadow-2xl flex flex-col transition-transform duration-300
        ${open ? 'translate-x-0' : 'translate-x-full'}`}>

        <div className="flex items-center px-4 py-4 border-b app-border">
          <h2 className="font-bold text-lg flex-1">Корзина</h2>
          <button onClick={onClose} className="app-faint text-xl">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 app-faint">
              <span className="text-5xl">🛒</span>
              <p className="text-sm">Корзина пуста</p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--app-border)]">
              {cart.items.map(item => (
                <li key={item.key} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-14 h-14 rounded-xl app-soft overflow-hidden flex-shrink-0">
                    {item.image
                      ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center text-2xl">🌷</div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold app-text truncate">{item.name}</p>
                    {item.optionLabel && <p className="text-xs app-faint truncate">{item.optionLabel}</p>}
                    {item.unitQty > 1 && <p className="text-xs app-faint">{item.unitQty} шт.</p>}
                    <p className="text-sm font-bold text-accent mt-0.5">
                      {(item.price * item.quantity).toLocaleString('ru-RU')} ₽
                    </p>
                  </div>
                  <button onClick={() => cart.removeItem(item.key)}
                    className="app-faint hover:text-red-400 text-lg p-1 transition-colors">
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="px-4 py-4 border-t app-border">
            <div className="flex justify-between text-sm font-bold mb-3">
              <span>Итого</span>
              <span className="text-accent">{cart.total.toLocaleString('ru-RU')} ₽</span>
            </div>
            <button
              onClick={onCheckout}
              className="w-full py-3.5 bg-accent text-white rounded-2xl font-bold text-base"
            >
              Оформить заказ
            </button>
          </div>
        )}
      </div>
    </>
  )
}
