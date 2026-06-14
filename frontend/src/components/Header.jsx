export default function Header({ cartCount, onBurger, onCart }) {
  return (
    <header className="sticky top-0 z-40 app-header backdrop-blur border-b px-4 py-3 flex items-center gap-3 relative overflow-hidden">
      <MintLeaves />

      <button onClick={onBurger} className="relative z-10 p-1.5 -ml-1 flex flex-col gap-1.5" aria-label="Меню">
        <span className="block w-5 h-0.5 bg-current rounded" />
        <span className="block w-5 h-0.5 bg-current rounded" />
        <span className="block w-5 h-0.5 bg-current rounded" />
      </button>

      <div className="relative z-10 w-9 h-9 rounded-full bg-mint-soft ring-1 ring-mint flex items-center justify-center flex-shrink-0 overflow-hidden">
        <img src="/assets/logo-market-mint.png" alt="" className="w-full h-full object-cover" />
      </div>

      <div className="relative z-10 flex-1 min-w-0">
        <h1 className="text-base font-bold leading-none truncate">Market Mint</h1>
        <p className="text-[11px] app-faint mt-0.5 truncate">More Leads. More Sales. More Growth.</p>
      </div>

      <button onClick={onCart} className="relative z-10 p-1.5" aria-label="Корзина">
        <svg className="w-6 h-6 app-text" fill="none" stroke="currentColor" strokeWidth="2"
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

function MintLeaves() {
  const leaves = [
    ['left-[16%]', 'top-[7px]', 'w-14', 'h-6', '-rotate-12'],
    ['left-[43%]', 'bottom-[8px]', 'w-12', 'h-5', 'rotate-[24deg]'],
    ['right-[20%]', 'top-[6px]', 'w-16', 'h-6', 'rotate-[18deg]'],
    ['right-[-8px]', 'bottom-[6px]', 'w-20', 'h-8', '-rotate-[28deg]'],
    ['right-[8%]', 'top-[34px]', 'w-10', 'h-4', 'rotate-[38deg]'],
  ]

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      {leaves.map((leaf, index) => (
        <span
          key={index}
          className={`absolute ${leaf.join(' ')} rounded-[100%_0] opacity-100`}
          style={{
            background: 'var(--app-bg)',
            border: '1px solid rgba(144, 202, 205, 0.72)',
            boxShadow: '0 8px 20px rgba(107, 119, 169, 0.12)',
          }}
        >
          <span
            className="absolute left-1/2 top-1/2 h-px w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'rgba(144, 202, 205, 0.55)' }}
          />
        </span>
      ))}
    </div>
  )
}
