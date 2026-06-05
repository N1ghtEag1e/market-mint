export default function OrderSuccess({ order, onHome }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center slide-up">
      <div className="text-6xl mb-4">🌷</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Заказ оформлен!</h1>
      <p className="text-sm text-gray-500 mb-2">
        Менеджер свяжется с вами в ближайшее время для подтверждения.
      </p>
      {order?.id && (
        <p className="text-xs text-gray-400 mb-8">Номер заказа: #{order.id}</p>
      )}
      <button
        onClick={onHome}
        className="px-8 py-3.5 bg-accent text-white rounded-2xl font-bold text-base"
      >
        Вернуться в магазин
      </button>
    </div>
  )
}
