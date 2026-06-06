export default function ProductCard({ product, onOpen, cart, compact = false }) {
  const minPrice = product.variants?.[0]?.price ?? 0
  const inCart = cart.items.some(i => i.id === product.id)
  const img = product.images?.[0] || null
  const isSoldOut = product.stock <= 0
  const stockLabel = product.product_type === 'stem'
    ? `${product.stock} стеблей`
    : `${product.stock} букетов`

  const handleAdd = (e) => {
    e.stopPropagation()
    if (isSoldOut) return
    if (product.variants?.length) {
      cart.addItem(product, product.variants[0])
    }
  }

  if (compact) {
    return (
      <div
        onClick={() => onOpen(product)}
        className="w-36 bg-white rounded-2xl overflow-hidden border border-gray-100
          shadow-sm active:scale-95 transition-transform cursor-pointer flex-shrink-0"
      >
        <div className="h-28 bg-gray-100 relative">
          {img
            ? <img src={img} alt={product.name} className="w-full h-full object-cover" />
            : <Placeholder />}
          <PriceBadge price={minPrice} />
        </div>
        <div className="p-2">
          <p className="text-xs font-semibold text-gray-800 line-clamp-2 leading-tight">{product.name}</p>
        </div>
      </div>
    )
  }

  return (
    <div
      onClick={() => onOpen(product)}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100
        shadow-sm active:scale-95 transition-transform cursor-pointer"
    >
      <div className="relative">
        <div className="h-44 bg-gray-100">
          {img
            ? <img src={img} alt={product.name} className="w-full h-full object-cover" />
            : <Placeholder />}
        </div>
        <PriceBadge price={minPrice} />
        <button
          onClick={handleAdd}
          disabled={isSoldOut}
          className={`absolute bottom-2 right-2 w-8 h-8 rounded-xl flex items-center justify-center
            text-white text-lg font-bold shadow transition-colors
            disabled:opacity-50 ${inCart ? 'bg-green-500' : 'bg-accent'}`}
        >
          {isSoldOut ? '×' : inCart ? '✓' : '+'}
        </button>
        {product.is_new && (
          <span className="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            NEW
          </span>
        )}
        {product.is_promo && (
          <span className="absolute top-2 left-2 bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {product.promo_text || 'АКЦИЯ'}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-gray-800 line-clamp-2 leading-snug">{product.name}</p>
        <p className="text-[11px] text-gray-400 mt-1">{stockLabel}</p>
      </div>
    </div>
  )
}

function PriceBadge({ price }) {
  return (
    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white
      text-xs font-bold px-2.5 py-1 rounded-lg">
      {price.toLocaleString('ru-RU')} ₽
    </div>
  )
}

function Placeholder() {
  return (
    <div className="w-full h-full flex items-center justify-center text-4xl text-gray-300">
      🌷
    </div>
  )
}
