import ProductCard from './ProductCard'

export default function Catalog({ products, featured, categories, activeCategory, onCategory, onProduct, cart }) {
  const allCategories = [{ id: 'all', slug: 'all', name: 'Все', emoji: '🌷' }, ...categories]

  return (
    <main className="pb-28">
      {/* Featured / home feed */}
      {activeCategory === 'all' && featured && (
        <>
          {featured.promos.length > 0 && (
            <Section title="🔥 Акции">
              <HScroll>
                {featured.promos.map(p => (
                  <ProductCard key={p.id} product={p} onOpen={onProduct} cart={cart} compact />
                ))}
              </HScroll>
            </Section>
          )}
          {featured.new_arrivals.length > 0 && (
            <Section title="✨ Новинки">
              <HScroll>
                {featured.new_arrivals.map(p => (
                  <ProductCard key={p.id} product={p} onOpen={onProduct} cart={cart} compact />
                ))}
              </HScroll>
            </Section>
          )}
          {featured.top_sellers.length > 0 && (
            <Section title="⭐ Популярное">
              <HScroll>
                {featured.top_sellers.map(p => (
                  <ProductCard key={p.id} product={p} onOpen={onProduct} cart={cart} compact />
                ))}
              </HScroll>
            </Section>
          )}
          <div className="px-4 pt-2 pb-1 text-xs font-bold text-gray-400 uppercase tracking-widest">
            Весь каталог
          </div>
        </>
      )}

      {/* Category pills */}
      <div className="overflow-x-auto scrollbar-hide px-4 py-3">
        <div className="flex gap-2 w-max">
          {allCategories.map(cat => (
            <button
              key={cat.slug || cat.id}
              onClick={() => onCategory(cat.slug || cat.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold
                whitespace-nowrap transition-all
                ${activeCategory === (cat.slug || cat.id)
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200'}`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="px-4 grid grid-cols-2 gap-3 slide-up">
        {products.length === 0 ? (
          <div className="col-span-2 text-center py-16 text-gray-400 text-sm">
            Товары не найдены
          </div>
        ) : (
          products.map(p => (
            <ProductCard key={p.id} product={p} onOpen={onProduct} cart={cart} />
          ))
        )}
      </div>
    </main>
  )
}

function Section({ title, children }) {
  return (
    <div className="mb-1">
      <div className="px-4 pt-4 pb-2 text-sm font-bold text-gray-700">{title}</div>
      {children}
    </div>
  )
}

function HScroll({ children }) {
  return (
    <div className="overflow-x-auto scrollbar-hide">
      <div className="flex gap-3 px-4 pb-1 w-max">{children}</div>
    </div>
  )
}
