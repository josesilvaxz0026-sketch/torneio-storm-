import type { PublicTeamRegistration, SlotStats } from '../utils/tournament';

interface SlotProgressStripProps {
  teams: PublicTeamRegistration[];
  stats: SlotStats;
  loading: boolean;
}

export function SlotProgressStrip({
  teams,
  stats,
  loading,
}: SlotProgressStripProps) {
  const slots = Array.from({ length: stats.totalSlots }, (_, index) => {
    const slotNumber = index + 1;
    const team = teams.find((t) => t.slotNumber === slotNumber);
    return { slotNumber, team };
  });

  const progressRatio = Math.max(
    0,
    Math.min(1, stats.filledSlots / Math.max(1, stats.totalSlots)),
  );

  return (
    <section
      id="vagas"
      aria-labelledby="vagas-heading"
      className="scroll-mt-20 mx-auto max-w-6xl px-4 py-8 sm:px-6"
    >
      <div className="rounded-xl border border-white/10 bg-[#131822] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="vagas-heading"
              className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl"
            >
              Painel Automático de Vagas
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              O contador abaixo atualiza automaticamente a cada nova inscrição confirmada.
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p
              data-testid="slot-summary-text"
              className="font-mono-tabular text-lg font-semibold text-slate-50"
            >
              {loading
                ? 'Sincronizando vagas...'
                : stats.isFull
                  ? '8/8 vagas preenchidas · Esgotado'
                  : `${stats.filledSlots}/${stats.totalSlots} preenchidas · ${stats.remainingSlots} ${
                      stats.remainingSlots === 1 ? 'vaga restante' : 'vagas restantes'
                    }`}
            </p>
          </div>
        </div>

        {/* Compositor-only progress bar */}
        <div
          role="progressbar"
          aria-valuenow={stats.filledSlots}
          aria-valuemin={0}
          aria-valuemax={stats.totalSlots}
          aria-label="Vagas preenchidas no torneio"
          className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90"
        >
          <div
            className={`h-full w-full origin-left transition-transform duration-300 ease-out ${
              stats.isFull ? 'bg-rose-500' : 'bg-amber-500'
            }`}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        {/* 8-slot grid */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {slots.map(({ slotNumber, team }) => {
            const occupied = Boolean(team);
            return (
              <div
                key={slotNumber}
                data-testid={`slot-cell-${slotNumber}`}
                className={`rounded-lg border px-3 py-3 transition-colors ${
                  occupied
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-white/10 bg-[#0E131C]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-mono-tabular font-semibold text-slate-300">
                    #{String(slotNumber).padStart(2, '0')}
                  </span>
                  <span
                    className={`font-medium ${
                      occupied ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {occupied ? 'Ocupada' : 'Livre'}
                  </span>
                </div>
                <p
                  className={`mt-1.5 truncate text-xs font-medium ${
                    occupied ? 'text-slate-100' : 'text-slate-500'
                  }`}
                  title={team ? `${team.teamName} [${team.clanTag}]` : 'Vaga disponível'}
                >
                  {team ? team.teamName : 'Disponível'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
