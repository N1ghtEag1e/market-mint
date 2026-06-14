export const CATEGORY_CONFIG = [
  { slug: 'flowers', name: 'Цветы', emoji: '🌷' },
  { slug: 'tech', name: 'Техника', emoji: '📱' },
  { slug: 'clothing', name: 'Одежда', emoji: '👕' },
  { slug: 'services', name: 'Услуги', emoji: '🧩' },
  { slug: 'other', name: 'Прочее', emoji: '✨' },
]

export const SUBCATEGORY_CONFIG = {
  flowers: [
    { id: 'flower_bouquet', label: 'Букет' },
    { id: 'flower_stem', label: 'Цветы штучно' },
  ],
  tech: [
    { id: 'tech_phone', label: 'Телефон' },
    { id: 'tech_laptop', label: 'Ноутбук' },
    { id: 'tech_accessory', label: 'Аксессуар' },
  ],
  clothing: [
    { id: 'clothing_outerwear', label: 'Верхняя одежда' },
    { id: 'clothing_bag', label: 'Сумка' },
    { id: 'clothing_accessory', label: 'Аксессуар' },
  ],
  services: [
    { id: 'service', label: 'Услуга' },
  ],
  other: [
    { id: 'other', label: 'Прочее' },
    { id: 'info_card', label: 'Информация' },
  ],
}

export const PHONE_COLORS = ['White', 'Black', 'Mint', 'Purple']
export const PHONE_STORAGE = ['128GB', '256GB', '512GB', '1TB']
export const LAPTOP_COLORS = ['Silver', 'Black', 'Mint', 'Purple']
export const LAPTOP_STORAGE = ['512GB', '1TB', '2TB', '4TB']
export const LAPTOP_RAM = ['16GB', '32GB', '48GB']
export const CLOTHING_SIZES = ['S', 'M', 'L', 'XL', 'XXL']
export const TECH_PRICE_STEP_MULTIPLIER = 1.1

const LEGACY_TYPE_MAP = {
  bouquet: 'flower_bouquet',
  stem: 'flower_stem',
}

export function normalizeProductType(type) {
  return LEGACY_TYPE_MAP[type] || type || 'other'
}

export function subcategoriesFor(categorySlug) {
  return SUBCATEGORY_CONFIG[categorySlug] || SUBCATEGORY_CONFIG.other
}

export function defaultSubtypeFor(categorySlug) {
  return subcategoriesFor(categorySlug)[0]?.id || 'other'
}

export function categorySlug(product) {
  const slug = product?.category?.slug
  if (slug) return slug
  const type = normalizeProductType(product?.product_type)
  if (type.startsWith('flower_')) return 'flowers'
  if (type.startsWith('tech_')) return 'tech'
  if (type.startsWith('clothing_')) return 'clothing'
  if (type === 'service') return 'services'
  if (type === 'info_card') return 'other'
  return 'other'
}

export function effectiveProductType(product) {
  const type = normalizeProductType(product?.product_type)
  if (type === 'info_card') return 'info_card'
  const slug = categorySlug(product)
  const allowed = subcategoriesFor(slug).map(item => item.id)
  return allowed.includes(type) ? type : defaultSubtypeFor(slug)
}

export function typeLabel(type) {
  const normalized = normalizeProductType(type)
  for (const options of Object.values(SUBCATEGORY_CONFIG)) {
    const found = options.find(item => item.id === normalized)
    if (found) return found.label
  }
  return 'Товар'
}

export function isStemFlower(product) {
  return effectiveProductType(product) === 'flower_stem'
}

export function isBouquet(product) {
  return effectiveProductType(product) === 'flower_bouquet'
}

export function isInfoCard(product) {
  return normalizeProductType(product?.product_type) === 'info_card'
}

export function tracksStock(product) {
  const type = effectiveProductType(product)
  return !['service', 'info_card'].includes(type)
}

export function requiresChoice(product) {
  if (isInfoCard(product)) return false
  const type = effectiveProductType(product)
  return ['flower_stem', 'tech_phone', 'tech_laptop', 'clothing_outerwear'].includes(type)
}

export function stockLabel(product) {
  const type = effectiveProductType(product)
  if (!tracksStock(product)) return ''
  if (type === 'flower_stem') return `${product.stock} шт.`
  if (type === 'flower_bouquet') return `${product.stock} букетов`
  return `${product.stock} в наличии`
}

export function stockDetailLabel(product) {
  const type = effectiveProductType(product)
  if (!tracksStock(product)) return ''
  if (type === 'flower_stem') return `Осталось ${product.stock} шт.`
  if (type === 'flower_bouquet') return `Букетов осталось ${product.stock}`
  return `В наличии ${product.stock}`
}

export function unitVariant(product) {
  const variants = product?.variants || []
  return variants.find(v => v.qty === 1) || variants[0] || null
}

export function packVariant(product) {
  return (product?.variants || []).find(v => v.qty > 1) || null
}

export function minPrice(product) {
  const variants = product?.variants || []
  if (!variants.length) return 0
  return Math.min(...variants.map(v => v.price || 0))
}

function optionStep(values, value) {
  return Math.max(0, values.indexOf(value))
}

export function techPriceSteps(product, options = {}) {
  const type = effectiveProductType(product)
  if (type === 'tech_phone') {
    return optionStep(PHONE_STORAGE, options.storage || PHONE_STORAGE[0])
  }
  if (type === 'tech_laptop') {
    return (
      optionStep(LAPTOP_STORAGE, options.storage || LAPTOP_STORAGE[0]) +
      optionStep(LAPTOP_RAM, options.ram || LAPTOP_RAM[0])
    )
  }
  return 0
}

export function adjustedVariantPrice(product, basePrice, options = {}) {
  const steps = techPriceSteps(product, options)
  if (!steps) return basePrice || 0
  return Math.round((basePrice || 0) * (TECH_PRICE_STEP_MULTIPLIER ** steps))
}
