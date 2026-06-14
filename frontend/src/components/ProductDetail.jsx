import { useMemo, useState } from 'react'
import {
  CLOTHING_SIZES,
  LAPTOP_COLORS,
  LAPTOP_RAM,
  LAPTOP_STORAGE,
  PHONE_COLORS,
  PHONE_STORAGE,
  adjustedVariantPrice,
  effectiveProductType,
  isInfoCard,
  isStemFlower,
  packVariant,
  stockDetailLabel,
  techPriceSteps,
  tracksStock,
  typeLabel,
  unitVariant,
} from '../productConfig'

export default function ProductDetail({ product, cart, onBack }) {
  const [imgIdx, setImgIdx] = useState(0)
  const [stemCount, setStemCount] = useState(1)
  const [options, setOptions] = useState(() => defaultOptions(product))
  const imgs = product.images?.length ? product.images : []
  const type = effectiveProductType(product)
  const infoCard = isInfoCard(product)
  const baseVariant = unitVariant(product)
  const pack = packVariant(product)
  const isSoldOut = tracksStock(product) && product.stock <= 0
  const stockText = stockDetailLabel(product)
  const selectedPrice = isStemFlower(product)
    ? (baseVariant?.price || 0) * stemCount
    : adjustedVariantPrice(product, baseVariant?.price || 0, options)
  const techSteps = techPriceSteps(product, options)

  const itemKey = useMemo(() => {
    const optionKey = Object.entries(options)
      .filter(([, value]) => value)
      .map(([key, value]) => `${key}:${value}`)
      .join('|')
    const unitQty = isStemFlower(product) ? stemCount : baseVariant?.qty || 1
    return `${product.id}_${unitQty}_${optionKey || 'default'}`
  }, [baseVariant?.qty, options, product, stemCount])

  const inCart = cart.items.some(i => i.key === itemKey)

  const setOption = (key, value) => setOptions(prev => ({ ...prev, [key]: value }))

  const handleAdd = () => {
    if (!baseVariant || isSoldOut) return
    if (inCart) {
      cart.removeItem(itemKey)
      return
    }

    if (isStemFlower(product)) {
      cart.addItem(
        product,
        { qty: 1, price: selectedPrice },
        {},
        1,
        stemCount,
      )
      return
    }

    cart.addItem(product, { ...baseVariant, price: selectedPrice }, options)
  }

  if (infoCard) {
    return (
      <div className="min-h-screen app-surface slide-up">
        <div className="relative bg-gray-100">
          {imgs.length > 0 ? (
            <img src={imgs[0]} alt={product.name} className="w-screen h-80 object-cover" />
          ) : (
            <div className="h-80 flex items-center justify-center text-6xl app-faint">✨</div>
          )}
          <button onClick={onBack}
            className="absolute top-4 left-4 w-8 h-8 bg-black/40 backdrop-blur-sm
              rounded-full flex items-center justify-center text-white text-sm">
            ‹
          </button>
        </div>
        <div className="px-4 pt-5 pb-10">
          <span className="rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-bold text-accent">
            Возможности
          </span>
          <h1 className="mt-3 text-2xl font-bold app-text">{product.name}</h1>
          {product.description && (
            <p className="mt-4 whitespace-pre-line text-[15px] leading-7 app-muted">{product.description}</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen app-surface slide-up">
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
          <div className="h-72 flex items-center justify-center text-6xl app-faint">✨</div>
        )}
        <button onClick={onBack}
          className="absolute top-4 left-4 w-8 h-8 bg-black/40 backdrop-blur-sm
            rounded-full flex items-center justify-center text-white text-sm">
          ‹
        </button>
      </div>

      <div className="px-4 pt-4 pb-32">
        <div className="flex items-center gap-2 mb-2">
          <span className="rounded-full app-soft px-2.5 py-1 text-[11px] font-bold app-muted">
            {typeLabel(type)}
          </span>
        </div>
        <h1 className="text-2xl font-bold app-text">{product.name}</h1>

        {baseVariant && (
          <>
            <p className="text-xl font-bold text-accent mt-1">
              {isStemFlower(product) ? 'от ' : ''}{selectedPrice.toLocaleString('ru-RU')} ₽
            </p>
            {techSteps > 0 && (
              <p className="mt-1 text-xs app-faint">
                Цена пересчитана за выбранную конфигурацию
              </p>
            )}
          </>
        )}

        {product.description && (
          <p className="mt-3 text-sm app-muted leading-relaxed">{product.description}</p>
        )}

        {stockText && <p className="mt-2 text-xs app-faint">{stockText}</p>}

        {type === 'flower_stem' && (
          <div className="mt-5 space-y-3">
            <QuantityStepper
              value={stemCount}
              max={product.stock}
              onChange={setStemCount}
            />
            {pack && (
              <p className="text-xs app-faint">
                Пачка {pack.qty} шт. доступна как ориентир: {pack.price.toLocaleString('ru-RU')} ₽
              </p>
            )}
          </div>
        )}

        {type === 'tech_phone' && (
          <div className="mt-5 space-y-4">
            <OptionGroup label="Цвет" value={options.color} values={PHONE_COLORS} onChange={value => setOption('color', value)} />
            <OptionGroup label="Память" value={options.storage} values={PHONE_STORAGE} onChange={value => setOption('storage', value)} />
          </div>
        )}

        {type === 'tech_laptop' && (
          <div className="mt-5 space-y-4">
            <OptionGroup label="Цвет" value={options.color} values={LAPTOP_COLORS} onChange={value => setOption('color', value)} />
            <OptionGroup label="Память" value={options.storage} values={LAPTOP_STORAGE} onChange={value => setOption('storage', value)} />
            <OptionGroup label="RAM" value={options.ram} values={LAPTOP_RAM} onChange={value => setOption('ram', value)} />
          </div>
        )}

        {type === 'clothing_outerwear' && (
          <div className="mt-5">
            <OptionGroup label="Размер" value={options.size} values={CLOTHING_SIZES} onChange={value => setOption('size', value)} />
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 app-header border-t px-4 py-3
        safe-area-inset-bottom">
        <button
          onClick={handleAdd}
          disabled={!baseVariant || isSoldOut}
          className={`w-full py-3.5 rounded-2xl font-bold text-white text-base transition-all
            disabled:opacity-40
            ${inCart ? 'bg-green-500' : 'bg-accent'}`}
        >
          {isSoldOut
            ? 'Нет в наличии'
            : inCart
              ? '✓ В корзине — убрать'
              : `Добавить · ${selectedPrice.toLocaleString('ru-RU')} ₽`}
        </button>
      </div>
    </div>
  )
}

function defaultOptions(product) {
  const type = effectiveProductType(product)
  if (type === 'tech_phone') return { color: PHONE_COLORS[0], storage: PHONE_STORAGE[0] }
  if (type === 'tech_laptop') return { color: LAPTOP_COLORS[0], storage: LAPTOP_STORAGE[0], ram: LAPTOP_RAM[0] }
  if (type === 'clothing_outerwear') return { size: CLOTHING_SIZES[1] }
  return {}
}

function OptionGroup({ label, value, values, onChange }) {
  return (
    <div>
      <p className="text-xs font-bold app-faint uppercase tracking-widest mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {values.map(item => (
          <button
            key={item}
            onClick={() => onChange(item)}
            className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
              ${value === item
                ? 'bg-accent text-white border-accent'
                : 'app-surface app-text border'}`}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  )
}

function QuantityStepper({ value, max, onChange }) {
  const set = (next) => onChange(Math.max(1, Math.min(max || 1, next)))

  return (
    <div>
      <p className="text-xs font-bold app-faint uppercase tracking-widest mb-2">Количество</p>
      <div className="inline-flex items-center rounded-2xl border app-input p-1">
        <button onClick={() => set(value - 1)} className="w-10 h-10 rounded-xl app-surface text-xl font-bold app-text shadow-sm">-</button>
        <input
          value={value}
          onChange={e => set(Number(e.target.value) || 1)}
          inputMode="numeric"
          className="w-16 bg-transparent text-center text-sm font-bold outline-none"
        />
        <button onClick={() => set(value + 1)} className="w-10 h-10 rounded-xl app-surface text-xl font-bold app-text shadow-sm">+</button>
      </div>
    </div>
  )
}
