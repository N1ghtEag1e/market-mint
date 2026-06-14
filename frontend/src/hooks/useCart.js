import { useState, useCallback } from 'react'

export function useCart() {
  const [cart, setCart] = useState({})

  const addItem = useCallback((product, variant, options = {}, itemQuantity = 1, unitQty = variant.qty || 1) => {
    const optionKey = Object.entries(options)
      .filter(([, value]) => value)
      .map(([key, value]) => `${key}:${value}`)
      .join('|')
    const key = `${product.id}_${unitQty}_${optionKey || 'default'}`
    setCart(prev => ({
      ...prev,
      [key]: {
        id: product.id,
        name: product.name,
        image: product.images?.[0] || '',
        qty: variant.qty || 1,
        unitQty,
        price: variant.price,
        options,
        optionLabel: Object.values(options).filter(Boolean).join(' · '),
        quantity: (prev[key]?.quantity || 0) + itemQuantity,
      },
    }))
  }, [])

  const removeItem = useCallback((key) => {
    setCart(prev => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const clearCart = useCallback(() => setCart({}), [])

  const items = Object.entries(cart).map(([key, item]) => ({ key, ...item }))
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0)
  const count = items.reduce((s, i) => s + i.quantity, 0)

  return { cart, items, total, count, addItem, removeItem, clearCart }
}
