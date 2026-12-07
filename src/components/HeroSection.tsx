import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  ORGANIZER_WHATSAPP_DISPLAY,
  type SlotStats,
} from '../utils/tournament';

interface HeroSectionProps {
  stats: SlotStats;
  loading: boolean;
}

const HERO_IMAGE_PATH = '/assets/aistudio/images_f8f64c0d.jfif';

export function HeroSection({ stats, loading }: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      id="topo"
      className="scroll-mt-20 mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6 lg:pt-12"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between gap-6 lg:col-span-6">
          <div className="space-y-4">
            <p className="text-sm font-medium text-amber-400">
              Campeonato de Brawl Stars · Formato Trio · 8 Times
            </p>

            <h1
              className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-slate-50 sm:text-5xl lg:text-6xl"
              style={{ textWrap: 'balance' }}
            >
              Torneio Storm: Inscrição Oficial de Trios
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              Cada capitão realiza uma única inscrição para todo o trio. São apenas{' '}
              <span className="font-semibold text-slate-100">8 vagas</span> e{' '}
              <span className="font-semibold text-amber-300">
                todos os participantes precisam pertencer ao clã
              </span>
              . Ao confirmar, o comprovante segue direto para o WhatsApp do organizador{' '}
              <span className="font-mono-tabular text-slate-100">
                {ORGANIZER_WHATSAPP_DISPLAY}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="#inscricao"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {stats.isFull ? 'Ver Lista de Times' : 'Inscrever Meu Trio'}
            </a>
            <a
              href="#vagas"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.07] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Acompanhar Vagas
            </a>
          </div>
        </div>

        <div className="flex items-center lg:col-span-6">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#131822]">
            {!imageFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Imagem oficial de Brawl Stars do Torneio Storm"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-900 via-[#131822] to-amber-950/30 p-6 text-center">
                <ShieldCheck className="h-10 w-10 text-amber-400" aria-hidden="true" />
                <p className="font-display text-2xl font-bold text-slate-100">
                  Torneio Storm — Arena do Clã
                </p>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14]/95 via-[#0B0E14]/35 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-5 py-4">
              <div className="truncate text-xs text-slate-300">
                <span>Exclusivo do clã</span>
                <span aria-hidden="true" className="mx-2 text-slate-500">
                  ·
                </span>
                <span className="font-medium text-slate-100">
                  3 jogadores por equipe
                </span>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-amber-400 whitespace-nowrap shrink-0">
                {loading ? 'Atualizando...' : `${stats.filledSlots}/${stats.totalSlots} times`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-column KPI strip below hero split */}
      <div
        aria-label="Resumo do torneio"
        className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-white/10 bg-[#131822] px-5 py-4">
          <p className="text-xs font-medium text-slate-400">Vagas restantes</p>
          <p
            data-testid="hero-remaining-slots"
            className={`mt-1.5 font-mono-tabular text-2xl font-semibold ${
              stats.isFull
                ? 'text-rose-400'
                : stats.remainingSlots <= 2
                  ? 'text-amber-400'
                  : 'text-slate-50'
            }`}
          >
            {loading ? '—' : `${stats.remainingSlots} de ${stats.totalSlots}`}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131822] px-5 py-4">
          <p className="text-xs font-medium text-slate-400">Times inscritos</p>
          <p
            data-testid="hero-filled-slots"
            className="mt-1.5 font-mono-tabular text-2xl font-semibold text-slate-50"
          >
            {loading ? '—' : `${stats.filledSlots} / ${stats.totalSlots}`}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131822] px-5 py-4">
          <p className="text-xs font-medium text-slate-400">Formato</p>
          <p className="mt-1.5 text-lg font-semibold text-slate-100">
            Trio · 1 inscrição por time
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#131822] px-5 py-4">
          <p className="text-xs font-medium text-slate-400">Requisito do clã</p>
          <p className="mt-1.5 text-lg font-semibold text-amber-300">
            100% membros do clã
          </p>
        </div>
      </div>
    </section>
  );
}
