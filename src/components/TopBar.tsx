import { Lock, Unlock } from 'lucide-react';

interface TopBarProps {
  onOpenAdmin: () => void;
  adminUnlocked: boolean;
}

export function TopBar({ onOpenAdmin, adminUnlocked }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0E14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#topo"
          className="font-display text-2xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          Torneio Storm
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <a
            href="#vagas"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            Vagas
          </a>
          <a
            href="#regras"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            Regras
          </a>
          <a
            href="#inscricao"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            Inscrição
          </a>
          <a
            href="#times"
            className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            Times
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="#inscricao"
            className="inline-flex items-center justify-center rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Inscrever Trio
          </a>

          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Painel administrativo"
            title="Painel administrativo"
            data-testid="admin-lock-button"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              adminUnlocked
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'border-white/15 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            {adminUnlocked ? (
              <Unlock className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
