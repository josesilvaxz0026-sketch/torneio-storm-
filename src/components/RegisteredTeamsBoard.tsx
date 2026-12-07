import { Users } from 'lucide-react';
import type { PublicTeamRegistration, SlotStats } from '../utils/tournament';

interface RegisteredTeamsBoardProps {
  teams: PublicTeamRegistration[];
  stats: SlotStats;
  loading: boolean;
}

export function RegisteredTeamsBoard({
  teams,
  stats,
  loading,
}: RegisteredTeamsBoardProps) {
  return (
    <section
      id="times"
      aria-labelledby="times-heading"
      className="scroll-mt-20 mx-auto max-w-6xl px-4 py-10 sm:px-6"
    >
      <div className="mb-6">
        <h2
          id="times-heading"
          className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl"
        >
          Times Inscritos ({stats.filledSlots}/{stats.totalSlots})
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Lista atualizada automaticamente com todos os trios confirmados do clã.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-white/10 bg-[#131822] p-8 text-center text-sm text-slate-400">
          Carregando times inscritos...
        </div>
      ) : teams.length === 0 ? (
        <div
          data-testid="empty-teams-state"
          className="rounded-xl border border-white/10 bg-[#131822] p-10 text-center"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-white/[0.04] text-slate-400">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-100">
            Nenhum trio inscrito ainda
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            Todas as {stats.totalSlots} vagas estão abertas. Preencha o formulário acima
            para garantir a vaga #01 do seu trio do clã.
          </p>
        </div>
      ) : (
        <div
          data-testid="registered-teams-grid"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {teams.map((team) => (
            <article
              key={team.id}
              data-testid={`team-card-${team.slotNumber}`}
              className="rounded-xl border border-white/10 bg-[#131822] p-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono-tabular font-semibold text-amber-400">
                      Vaga #{String(team.slotNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{team.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>Clã {team.clanTag}</span>
                  </div>
                  <h3 className="mt-1 truncate font-display text-2xl font-bold text-slate-50">
                    {team.teamName}
                  </h3>
                </div>
              </div>

              <dl className="mt-3.5 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-400">Capitão</dt>
                  <dd className="truncate font-medium text-slate-100">
                    {team.captainNick}{' '}
                    <span className="font-mono-tabular text-xs text-slate-400">
                      ({team.captainGameId})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-400">Jogador 2</dt>
                  <dd className="truncate text-slate-200">
                    {team.player2.nick}{' '}
                    <span className="font-mono-tabular text-xs text-slate-400">
                      ({team.player2.gameId})
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-400">Jogador 3</dt>
                  <dd className="truncate text-slate-200">
                    {team.player3.nick}{' '}
                    <span className="font-mono-tabular text-xs text-slate-400">
                      ({team.player3.gameId})
                    </span>
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
