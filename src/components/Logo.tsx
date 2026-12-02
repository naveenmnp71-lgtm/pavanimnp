import { Link } from 'react-router-dom'

export const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" aria-label="Pavani MNP home" className="group inline-flex items-center gap-3 leading-none">
      <img
        src={LOGO_SRC}
        alt="Pavani MNP logo"
        width={48}
        height={48}
        className="h-11 w-11 rounded-full object-cover ring-1 ring-gold/70 transition-transform duration-500 group-hover:scale-105 sm:h-12 sm:w-12"
      />
      <span className="flex flex-col">
        <span className={`font-serif text-xl font-semibold tracking-[0.16em] ${light ? 'text-ivory' : 'text-ink'}`}>
          PAVANI<span className="text-gold"> MNP</span>
        </span>
        <span className="mt-1 h-px w-full origin-left scale-x-50 bg-gold transition-transform duration-500 group-hover:scale-x-100" />
      </span>
    </Link>
  )
}
