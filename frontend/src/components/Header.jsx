export default function Header({ cartCount, onBurger, onCart }) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-gray-100 px-4 py-3 flex items-center gap-3">
      <button onClick={onBurger} className="p-1.5 -ml-1 flex flex-col gap-1.5" aria-label="Меню">
        <span className="block w-5 h-0.5 bg-gray-800 rounded" />
        <span className="block w-5 h-0.5 bg-gray-800 rounded" />
        <span className="block w-5 h-0.5 bg-gray-800 rounded" />
      </button>

      {/* Logo placeholder */}
      <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
        <span className="text-white text-sm font-bold">D</span>
      </div>

      <div className="flex-1">
        <h1 className="text-base font-bold leading-none">Dobro Flowers</h1>
        <p className="text-xs text-gray-400 mt-0.5">Свежие цветы</p>
      </div>

      <button onClick={onCart} className="relative p-1.5" aria-label="Корзина">
        <svg className="w-6 h-6 text-gray-800" fill="none" stroke="currentColor" strokeWidth="2"
          viewBox="0 0 24 24">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 01-8 0"/>
        </svg>
        {cartCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-accent text-white text-[10px] font-bold
            w-4 h-4 rounded-full flex items-center justify-center">
            {cartCount}
          </span>
        )}
      </button>
    </header>
  )
}
