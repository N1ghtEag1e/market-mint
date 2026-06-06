import { useState } from 'react'

export default function ProductDetail({ product, cart, onBack }) {
  const [imgIdx, setImgIdx] = useState(0)
  const [selectedVariant, setSelectedVariant] = useState(product.variants?.[0] ?? null)
  const imgs = product.images?.length ? product.images : []

  const inCart = cart.items.some(i => i.id === product.id && i.qty === selectedVariant?.qty)
  const stockLabel = product.product_type === 'stem'
    ? `Осталось ${product.stock} стеблей`
    : `Букетов осталось ${product.stock}`
  const careText = product.care_profile?.instructions || product.care_instructions

  const handleAdd = () => {
    if (!selectedVariant) return
    if (inCart) {
      const key = `${product.id}_${selectedVariant.qty}`
      cart.removeItem(key)
    } else {
      cart.addItem(product, selectedVariant)
    }
  }

  return (
    <div className="min-h-screen bg-white slide-up">
      {/* Gallery */}
      <div className="relative bg-gray-100">
        {imgs.length > 0 ? (
          <>
            <div className="overflow-x-auto scrollbar-hide">
              <div
                className="flex transition-transform duration-300"
                style={{ transform: `translateX(-${imgIdx * 100}%)` }}
              >
                {imgs.map((src, i) => (
                  <img key={i} src={src} alt={product.name}
                    className="w-screen h-72 object-cover flex-shrink-0" />
                ))}
              </div>
            </div>
            {imgs.length > 1 && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                {imgs.map((_, i) => (
                  <button key={i} onClick={() => setImgIdx(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-all
                      ${i === imgIdx ? 'bg-white w-4' : 'bg-white/50'}`} />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="h-72 flex items-center justify-center text-6xl text-gray-300">🌷</div>
        )}
        <button onClick={onBack}
          className="absolute top-4 left-4 w-8 h-8 bg-black/40 backdrop-blur-sm
            rounded-full flex items-center justify-center text-white text-sm">
          ‹
        </button>
      </div>

      <div className="px-4 pt-4 pb-32">
        <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>

        {selectedVariant && (
          <p className="text-xl font-bold text-accent mt-1">
            {selectedVariant.price.toLocaleString('ru-RU')} ₽
          </p>
        )}

        {product.description && (
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">{product.description}</p>
        )}

        <p className="mt-2 text-xs text-gray-400">{stockLabel}</p>

        {/* Variants */}
        {product.variants?.length > 1 && (
          <div className="mt-5">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              Выберите вариант
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map(v => (
                <button
                  key={v.qty}
                  onClick={() => setSelectedVariant(v)}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                    ${selectedVariant?.qty === v.qty
                      ? 'bg-accent text-white border-accent'
                      : 'bg-white text-gray-700 border-gray-200'}`}
                >
                  {v.qty} шт. — {v.price.toLocaleString('ru-RU')} ₽
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Care instructions */}
        {product.care_profile?.is_bouquet && (
          <div className="mt-5 bg-green-50 rounded-2xl p-4">
            <p className="text-xs font-bold text-green-700 uppercase tracking-widest mb-3">🌿 Хранение букета</p>
            <div className="grid gap-2">
              <CareRow label="Тип среза" value={product.care_profile.cut_type} />
              <CareRow label="Температура воды" value={product.care_profile.water_temperature} />
              <CareRow label="Количество воды" value={product.care_profile.water_amount} />
            </div>
            <p className="text-sm text-green-800 leading-relaxed mt-3">{product.care_profile.instructions}</p>
          </div>
        )}

        {!product.care_profile?.is_bouquet && careText && (
          <div className="mt-5 bg-green-50 rounded-2xl p-4">
            <p className="text-xs font-bold text-green-700 uppercase tracking-widest mb-2">🌿 Уход</p>
            <p className="text-sm text-green-800 leading-relaxed">{careText}</p>
          </div>
        )}
      </div>

      {/* Sticky add button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-3
        safe-area-inset-bottom">
        <button
          onClick={handleAdd}
          disabled={!selectedVariant || product.stock === 0}
          className={`w-full py-3.5 rounded-2xl font-bold text-white text-base transition-all
            disabled:opacity-40
            ${inCart ? 'bg-green-500' : 'bg-accent'}`}
        >
          {product.stock === 0 ? 'Нет в наличии' : inCart ? '✓ В корзине — убрать' : 'Добавить в корзину'}
        </button>
      </div>
    </div>
  )
}

function CareRow({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-green-700/70">{label}</span>
      <span className="font-semibold text-green-900 text-right">{value}</span>
    </div>
  )
}
