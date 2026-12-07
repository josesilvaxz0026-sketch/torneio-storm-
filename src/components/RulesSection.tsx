import { ORGANIZER_WHATSAPP_DISPLAY } from '../utils/tournament';

export function RulesSection() {
  const rules = [
    {
      index: '01.',
      title: 'Participação Exclusiva do Clã',
      description:
        'Todos os 3 integrantes do time precisam ser membros ativos do clã. Inscrições com jogadores de fora do clã serão invalidadas.',
    },
    {
      index: '02.',
      title: 'Capitão Inscreve Todo o Trio',
      description:
        'Apenas o capitão da equipe preenche o formulário abaixo com seu nick, ID e WhatsApp, além dos dados dos outros 2 jogadores.',
    },
    {
      index: '03.',
      title: '8 Times e Envio no WhatsApp',
      description: `O torneio fecha automaticamente ao atingir 8 equipes. Ao finalizar, o capitão envia a confirmação direto para o WhatsApp ${ORGANIZER_WHATSAPP_DISPLAY}.`,
    },
  ];

  return (
    <section
      id="regras"
      aria-labelledby="regras-heading"
      className="scroll-mt-20 mx-auto max-w-6xl px-4 py-6 sm:px-6"
    >
      <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2
          id="regras-heading"
          className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl"
        >
          Regras de Inscrição
        </h2>
        <p className="text-sm text-slate-400">
          Leia antes de registrar o trio
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {rules.map((rule) => (
          <article
            key={rule.index}
            className="rounded-xl border border-white/10 bg-[#131822] p-6"
          >
            <h3 className="text-base font-semibold text-slate-100">
              <span className="mr-2 font-mono-tabular text-amber-400">
                {rule.index}{' '}
              </span>
              {rule.title}
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {rule.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
