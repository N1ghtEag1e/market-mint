import { isInfoCard, isStemFlower, minPrice, requiresChoice, stockLabel, tracksStock, unitVariant } from '../productConfig'

export default function ProductCard({ product, onOpen, cart, compact = false }) {
  const price = isStemFlower(product) ? (unitVariant(product)?.price || minPrice(product)) : minPrice(product)
  const inCart = cart.items.some(i => i.id === product.id)
  const img = product.images?.[0] || null
  const isSoldOut = tracksStock(product) && product.stock <= 0
  const infoCard = isInfoCard(product)
  const canQuickAdd = !requiresChoice(product)
  const stockText = stockLabel(product)

  const handleAdd = (e) => {
    e.stopPropagation()
    if (isSoldOut) return
    if (canQuickAdd) {
      const variant = unitVariant(product)
      if (variant) cart.addItem(product, variant)
    } else {
      onOpen(product)
    }
  }

  if (compact && !infoCard) {
    return (
      <div
        onClick={() => onOpen(product)}
        className="w-36 app-surface rounded-2xl overflow-hidden border
          shadow-sm active:scale-95 transition-transform cursor-pointer flex-shrink-0"
      >
        <div className="h-28 bg-gray-100 relative">
          {img
            ? <img src={img} alt={product.name} className="w-full h-full object-cover" />
            : <Placeholder />}
          <PriceBadge price={price} from={isStemFlower(product)} />
        </div>
        <div className="p-2">
          <p className="text-xs font-semibold app-text line-clamp-2 leading-tight">{product.name}</p>
        </div>
      </div>
    )
  }

  return (
    <div
      onClick={() => onOpen(product)}
      className={`app-surface rounded-2xl overflow-hidden border
        shadow-sm active:scale-95 transition-transform cursor-pointer ${infoCard ? 'col-span-2' : ''}`}
    >
      <div className="relative">
        <div className={`${infoCard ? 'h-56' : 'h-44'} bg-gray-100`}>
          {img
            ? <img src={img} alt={product.name} className="w-full h-full object-cover" />
            : <Placeholder />}
        </div>
        {!infoCard && <PriceBadge price={price} from={isStemFlower(product)} />}
        {!infoCard && (
          <button
            onClick={handleAdd}
            disabled={isSoldOut}
            className={`absolute bottom-2 right-2 w-8 h-8 rounded-xl flex items-center justify-center
              text-white text-lg font-bold shadow transition-colors
              disabled:opacity-50 ${inCart ? 'bg-green-500' : 'bg-accent'}`}
          >
            {isSoldOut ? '×' : canQuickAdd && inCart ? '✓' : '+'}
          </button>
        )}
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
        <p className="text-sm font-semibold app-text line-clamp-2 leading-snug">{product.name}</p>
        {infoCard ? (
          <p className="text-[12px] app-muted mt-1 line-clamp-2">{product.description}</p>
        ) : (
          stockText && <p className="text-[11px] app-faint mt-1">{stockText}</p>
        )}
      </div>
    </div>
  )
}

function PriceBadge({ price, from = false }) {
  return (
    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white
      text-xs font-bold px-2.5 py-1 rounded-lg">
      {from ? 'от ' : ''}{price.toLocaleString('ru-RU')} ₽
    </div>
  )
}

function Placeholder() {
  return (
    <div className="w-full h-full flex items-center justify-center text-4xl app-faint">
      🌷
    </div>
  )
}
