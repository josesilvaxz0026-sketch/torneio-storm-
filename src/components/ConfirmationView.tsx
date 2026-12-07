import { useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, PlusCircle } from 'lucide-react';
import { ORGANIZER_WHATSAPP_DISPLAY } from '../utils/tournament';
import type { RegistrationConfirmation } from './RegistrationForm';

interface ConfirmationViewProps {
  confirmation: RegistrationConfirmation;
  onNewRegistration: () => void;
}

export function ConfirmationView({
  confirmation,
  onNewRegistration,
}: ConfirmationViewProps) {
  const [copied, setCopied] = useState(false);
  const { registration, stats, whatsappUrl, whatsappMessage } = confirmation;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard may be blocked in some contexts; ignore silently
    }
  };

  return (
    <div
      data-testid="registration-confirmation"
      className="rounded-xl border border-emerald-500/35 bg-[#131822] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              Vaga #{String(registration.slotNumber).padStart(2, '0')} de{' '}
              {stats.totalSlots} garantida · Código {registration.code}
            </p>
            <h3 className="mt-0.5 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
              Inscrição Confirmada: {registration.teamName}
            </h3>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-400">Vagas atualizadas</p>
          <p className="font-mono-tabular text-lg font-semibold text-amber-400">
            {stats.filledSlots}/{stats.totalSlots} · {stats.remainingSlots}{' '}
            {stats.remainingSlots === 1 ? 'restante' : 'restantes'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <h4 className="text-sm font-semibold text-slate-200">
            Resumo do Trio do Clã [{registration.clanTag}]
          </h4>

          <dl className="divide-y divide-white/10 rounded-lg bg-[#0B0E14] text-sm">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-400">Capitão</dt>
              <dd className="font-medium text-slate-100 text-right">
                {registration.captain.nick}{' '}
                <span className="font-mono-tabular text-xs text-slate-400">
                  ({registration.captain.gameId})
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-400">WhatsApp do Capitão</dt>
              <dd className="font-mono-tabular text-slate-100">
                {registration.captain.whatsapp}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-400">Jogador 2</dt>
              <dd className="font-medium text-slate-100 text-right">
                {registration.player2.nick}{' '}
                <span className="font-mono-tabular text-xs text-slate-400">
                  ({registration.player2.gameId})
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-400">Jogador 3</dt>
              <dd className="font-medium text-slate-100 text-right">
                {registration.player3.nick}{' '}
                <span className="font-mono-tabular text-xs text-slate-400">
                  ({registration.player3.gameId})
                </span>
              </dd>
            </div>
          </dl>

          <p className="text-xs leading-relaxed text-slate-400">
            Clique no botão ao lado para enviar esta inscrição confirmada diretamente
            para o WhatsApp do organizador ({ORGANIZER_WHATSAPP_DISPLAY}).
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div>
            <h4 className="text-sm font-semibold text-slate-200">
              Mensagem pronta para o WhatsApp {ORGANIZER_WHATSAPP_DISPLAY}
            </h4>
            <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[#0B0E14] p-4 font-mono text-xs leading-relaxed text-slate-300">
              {whatsappMessage}
            </pre>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="whatsapp-send-link"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Enviar para WhatsApp {ORGANIZER_WHATSAPP_DISPLAY}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.07] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copiar
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <a
              href="#times"
              className="font-medium text-amber-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
            >
              Ver tabela de times inscritos
            </a>

            {!stats.isFull && (
              <button
                type="button"
                onClick={onNewRegistration}
                className="inline-flex items-center gap-1.5 font-medium text-slate-300 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Inscrever outro trio
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
