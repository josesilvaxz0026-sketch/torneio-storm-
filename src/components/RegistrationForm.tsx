import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Lock, Send } from 'lucide-react';
import {
  ORGANIZER_WHATSAPP_DISPLAY,
  validateRegistrationInput,
  type PublicTeamRegistration,
  type RegistrationInput,
  type SlotStats,
  type TeamRegistration,
} from '../utils/tournament';

export interface RegistrationConfirmation {
  registration: TeamRegistration;
  stats: SlotStats;
  whatsappUrl: string;
  whatsappMessage: string;
}

interface RegistrationFormProps {
  existingTeams: PublicTeamRegistration[];
  stats: SlotStats;
  onSuccess: (confirmation: RegistrationConfirmation) => void;
}

const INITIAL_FORM: RegistrationInput = {
  teamName: '',
  clanTag: '',
  captain: {
    nick: '',
    gameId: '',
    whatsapp: '',
  },
  player2: {
    nick: '',
    gameId: '',
  },
  player3: {
    nick: '',
    gameId: '',
  },
  clanConfirmed: false,
};

export function RegistrationForm({
  existingTeams,
  stats,
  onSuccess,
}: RegistrationFormProps) {
  const [form, setForm] = useState<RegistrationInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearFieldError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || stats.isFull) return;

    const validation = validateRegistrationInput(
      form,
      existingTeams.map((t) => ({ teamName: t.teamName })),
      stats.totalSlots,
    );

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        validation.formError ||
          'Verifique os campos destacados antes de confirmar a inscrição.',
      );
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const payload = await response.json();

      if (!response.ok) {
        setErrors(payload.errors || {});
        setFormError(
          payload.error || 'Não foi possível concluir a inscrição. Tente novamente.',
        );
        return;
      }

      setForm(INITIAL_FORM);
      onSuccess({
        registration: payload.registration,
        stats: payload.stats,
        whatsappUrl: payload.whatsappUrl,
        whatsappMessage: payload.whatsappMessage,
      });
    } catch {
      setFormError(
        'Falha de conexão ao enviar a inscrição. Verifique sua internet e tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (stats.isFull) {
    return (
      <div
        data-testid="tournament-full-banner"
        className="rounded-xl border border-rose-500/30 bg-[#131822] p-8 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
          Inscrições Encerradas (8/8 Vagas Preenchidas)
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-300">
          Todos os 8 times do Torneio Storm já estão confirmados. Caso alguma vaga seja
          liberada pelo organizador, o formulário reabre automaticamente aqui.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#times"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
          >
            Ver os 8 Times Confirmados
          </a>
          <a
            href={`https://wa.me/5521979669281?text=${encodeURIComponent(
              'Olá! Vi que as 8 vagas do Torneio Storm foram preenchidas. Gostaria de saber se há lista de espera.',
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.07] whitespace-nowrap"
          >
            Falar no WhatsApp {ORGANIZER_WHATSAPP_DISPLAY}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-white/10 bg-[#131822] p-6 sm:p-8 lg:col-span-8"
      >
        <div className="flex flex-col gap-1 pb-6 border-b border-white/10">
          <h3 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Formulário de Inscrição do Trio
          </h3>
          <p className="text-sm text-slate-400">
            Preencha como capitão da equipe. Restam{' '}
            <span className="font-mono-tabular font-semibold text-amber-400">
              {stats.remainingSlots}
            </span>{' '}
            {stats.remainingSlots === 1 ? 'vaga disponível' : 'vagas disponíveis'} de{' '}
            {stats.totalSlots}.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* Section 1: Equipe */}
        <div className="mt-6 space-y-4">
          <h4 className="text-sm font-semibold text-slate-200">
            01. Identificação do Time e Clã
          </h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="teamName"
                className="block text-sm font-medium text-slate-300"
              >
                Nome do Time / Trio
              </label>
              <input
                id="teamName"
                name="teamName"
                type="text"
                required
                maxLength={36}
                value={form.teamName}
                onChange={(e) => {
                  setForm({ ...form, teamName: e.target.value });
                  clearFieldError('teamName');
                }}
                placeholder="Ex: Tempestade Alpha"
                aria-invalid={Boolean(errors.teamName)}
                aria-describedby={errors.teamName ? 'teamName-error' : undefined}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors.teamName && (
                <p id="teamName-error" className="mt-1.5 text-xs text-rose-400">
                  {errors.teamName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="clanTag"
                className="block text-sm font-medium text-slate-300"
              >
                Tag / Nome do Clã
              </label>
              <input
                id="clanTag"
                name="clanTag"
                type="text"
                required
                maxLength={12}
                value={form.clanTag}
                onChange={(e) => {
                  setForm({ ...form, clanTag: e.target.value });
                  clearFieldError('clanTag');
                }}
                placeholder="Ex: STORM"
                aria-invalid={Boolean(errors.clanTag)}
                aria-describedby={errors.clanTag ? 'clanTag-error' : undefined}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors.clanTag && (
                <p id="clanTag-error" className="mt-1.5 text-xs text-rose-400">
                  {errors.clanTag}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Capitão */}
        <div className="mt-7 border-t border-white/10 pt-6 space-y-4">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
            <h4 className="text-sm font-semibold text-slate-200">
              02. Capitão do Trio (Responsável)
            </h4>
            <span className="text-xs text-slate-400">
              Jogador 1 de 3 · Membro do clã
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="captain-nick"
                className="block text-sm font-medium text-slate-300"
              >
                Nick no Jogo (Capitão)
              </label>
              <input
                id="captain-nick"
                name="captainNick"
                type="text"
                required
                maxLength={24}
                value={form.captain.nick}
                onChange={(e) => {
                  setForm({
                    ...form,
                    captain: { ...form.captain, nick: e.target.value },
                  });
                  clearFieldError('captain.nick');
                }}
                placeholder="Ex: StormCap"
                aria-invalid={Boolean(errors['captain.nick'])}
                aria-describedby={
                  errors['captain.nick'] ? 'captain-nick-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['captain.nick'] && (
                <p id="captain-nick-error" className="mt-1.5 text-xs text-rose-400">
                  {errors['captain.nick']}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="captain-gameId"
                className="block text-sm font-medium text-slate-300"
              >
                ID / Tag no Jogo
              </label>
              <input
                id="captain-gameId"
                name="captainGameId"
                type="text"
                required
                maxLength={24}
                value={form.captain.gameId}
                onChange={(e) => {
                  setForm({
                    ...form,
                    captain: { ...form.captain, gameId: e.target.value },
                  });
                  clearFieldError('captain.gameId');
                }}
                placeholder="Ex: #984120"
                aria-invalid={Boolean(errors['captain.gameId'])}
                aria-describedby={
                  errors['captain.gameId'] ? 'captain-gameId-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['captain.gameId'] && (
                <p
                  id="captain-gameId-error"
                  className="mt-1.5 text-xs text-rose-400"
                >
                  {errors['captain.gameId']}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="captain-whatsapp"
                className="block text-sm font-medium text-slate-300"
              >
                WhatsApp do Capitão
              </label>
              <input
                id="captain-whatsapp"
                name="captainWhatsapp"
                type="tel"
                required
                value={form.captain.whatsapp}
                onChange={(e) => {
                  setForm({
                    ...form,
                    captain: { ...form.captain, whatsapp: e.target.value },
                  });
                  clearFieldError('captain.whatsapp');
                }}
                placeholder="(21) 99999-9999"
                aria-invalid={Boolean(errors['captain.whatsapp'])}
                aria-describedby={
                  errors['captain.whatsapp']
                    ? 'captain-whatsapp-error'
                    : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['captain.whatsapp'] && (
                <p
                  id="captain-whatsapp-error"
                  className="mt-1.5 text-xs text-rose-400"
                >
                  {errors['captain.whatsapp']}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Jogador 2 & Jogador 3 */}
        <div className="mt-7 border-t border-white/10 pt-6 space-y-5">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
            <h4 className="text-sm font-semibold text-slate-200">
              03. Demais Integrantes do Trio
            </h4>
            <span className="text-xs text-slate-400">
              Obrigatório serem membros do clã
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="player2-nick"
                className="block text-sm font-medium text-slate-300"
              >
                Jogador 2 — Nick no Jogo
              </label>
              <input
                id="player2-nick"
                name="player2Nick"
                type="text"
                required
                maxLength={24}
                value={form.player2.nick}
                onChange={(e) => {
                  setForm({
                    ...form,
                    player2: { ...form.player2, nick: e.target.value },
                  });
                  clearFieldError('player2.nick');
                }}
                placeholder="Ex: VentoSul"
                aria-invalid={Boolean(errors['player2.nick'])}
                aria-describedby={
                  errors['player2.nick'] ? 'player2-nick-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['player2.nick'] && (
                <p id="player2-nick-error" className="mt-1.5 text-xs text-rose-400">
                  {errors['player2.nick']}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="player2-gameId"
                className="block text-sm font-medium text-slate-300"
              >
                Jogador 2 — ID / Tag no Jogo
              </label>
              <input
                id="player2-gameId"
                name="player2GameId"
                type="text"
                required
                maxLength={24}
                value={form.player2.gameId}
                onChange={(e) => {
                  setForm({
                    ...form,
                    player2: { ...form.player2, gameId: e.target.value },
                  });
                  clearFieldError('player2.gameId');
                }}
                placeholder="Ex: #512309"
                aria-invalid={Boolean(errors['player2.gameId'])}
                aria-describedby={
                  errors['player2.gameId'] ? 'player2-gameId-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['player2.gameId'] && (
                <p
                  id="player2-gameId-error"
                  className="mt-1.5 text-xs text-rose-400"
                >
                  {errors['player2.gameId']}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="player3-nick"
                className="block text-sm font-medium text-slate-300"
              >
                Jogador 3 — Nick no Jogo
              </label>
              <input
                id="player3-nick"
                name="player3Nick"
                type="text"
                required
                maxLength={24}
                value={form.player3.nick}
                onChange={(e) => {
                  setForm({
                    ...form,
                    player3: { ...form.player3, gameId: form.player3.gameId, nick: e.target.value },
                  });
                  clearFieldError('player3.nick');
                }}
                placeholder="Ex: RaioNorte"
                aria-invalid={Boolean(errors['player3.nick'])}
                aria-describedby={
                  errors['player3.nick'] ? 'player3-nick-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['player3.nick'] && (
                <p id="player3-nick-error" className="mt-1.5 text-xs text-rose-400">
                  {errors['player3.nick']}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="player3-gameId"
                className="block text-sm font-medium text-slate-300"
              >
                Jogador 3 — ID / Tag no Jogo
              </label>
              <input
                id="player3-gameId"
                name="player3GameId"
                type="text"
                required
                maxLength={24}
                value={form.player3.gameId}
                onChange={(e) => {
                  setForm({
                    ...form,
                    player3: { ...form.player3, gameId: e.target.value },
                  });
                  clearFieldError('player3.gameId');
                }}
                placeholder="Ex: #774011"
                aria-invalid={Boolean(errors['player3.gameId'])}
                aria-describedby={
                  errors['player3.gameId'] ? 'player3-gameId-error' : undefined
                }
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
              />
              {errors['player3.gameId'] && (
                <p
                  id="player3-gameId-error"
                  className="mt-1.5 text-xs text-rose-400"
                >
                  {errors['player3.gameId']}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Clan declaration */}
        <div className="mt-7 border-t border-white/10 pt-6">
          <div className="flex items-start gap-3">
            <input
              id="clanConfirmed"
              name="clanConfirmed"
              type="checkbox"
              checked={form.clanConfirmed}
              onChange={(e) => {
                setForm({ ...form, clanConfirmed: e.target.checked });
                clearFieldError('clanConfirmed');
              }}
              aria-invalid={Boolean(errors.clanConfirmed)}
              aria-describedby={
                errors.clanConfirmed ? 'clanConfirmed-error' : undefined
              }
              className="mt-1 h-4 w-4 shrink-0 rounded border-white/25 bg-[#0B0E14] accent-amber-500 focus:ring-2 focus:ring-amber-400"
            />
            <label
              htmlFor="clanConfirmed"
              className="text-sm leading-relaxed text-slate-200 cursor-pointer"
            >
              Declaro que{' '}
              <span className="font-semibold text-amber-300">
                todos os 3 participantes (Capitão, Jogador 2 e Jogador 3) pertencem
                oficialmente ao clã
              </span>{' '}
              e estou ciente de que jogadores externos invalidam a vaga do time.
            </label>
          </div>
          {errors.clanConfirmed && (
            <p id="clanConfirmed-error" className="mt-2 text-xs text-rose-400">
              {errors.clanConfirmed}
            </p>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-400">
            Envio de confirmação direcionado para{' '}
            <span className="font-mono-tabular text-slate-200">
              WhatsApp {ORGANIZER_WHATSAPP_DISPLAY}
            </span>
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Confirmando Vaga...' : 'Confirmar Inscrição do Trio'}
          </button>
        </div>
      </form>

      {/* Right Column: Clear Guidance */}
      <aside className="rounded-xl border border-white/10 bg-[#131822] p-6 lg:col-span-4 space-y-5">
        <div>
          <h3 className="font-display text-xl font-bold text-slate-50">
            Como funciona a confirmação
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            Assim que o capitão enviar este formulário, a vaga do trio é reservada e o
            contador do Torneio Storm atualiza na hora.
          </p>
        </div>

        <div className="border-t border-white/10 pt-5 space-y-3 text-sm text-slate-300">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <p>
              Vaga garantida automaticamente na tabela de{' '}
              <span className="font-mono-tabular text-slate-100">8 times</span>.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <p>
              Comprovante completo com código do trio pronto em 1 clique para o WhatsApp{' '}
              <span className="font-mono-tabular text-slate-100">
                {ORGANIZER_WHATSAPP_DISPLAY}
              </span>
              .
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
              aria-hidden="true"
            />
            <p>
              Regra inegociável: os 3 jogadores precisam ser membros do clã.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
