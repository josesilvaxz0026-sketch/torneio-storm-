import { useCallback, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { SlotProgressStrip } from './components/SlotProgressStrip';
import { RulesSection } from './components/RulesSection';
import {
  RegistrationForm,
  type RegistrationConfirmation,
} from './components/RegistrationForm';
import { ConfirmationView } from './components/ConfirmationView';
import { RegisteredTeamsBoard } from './components/RegisteredTeamsBoard';
import { OrganizerDrawer } from './components/OrganizerDrawer';
import {
  MAX_TEAMS,
  ORGANIZER_WHATSAPP_DISPLAY,
  getSlotStats,
  type PublicTeamRegistration,
  type SlotStats,
} from './utils/tournament';

interface TournamentPayload {
  teams: PublicTeamRegistration[];
  stats: SlotStats;
}

export default function App() {
  const [teams, setTeams] = useState<PublicTeamRegistration[]>([]);
  const [stats, setStats] = useState<SlotStats>(() => getSlotStats(0, MAX_TEAMS));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<RegistrationConfirmation | null>(null);
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const applyPayload = useCallback((payload: TournamentPayload) => {
    setTeams(payload.teams || []);
    setStats(payload.stats || getSlotStats((payload.teams || []).length, MAX_TEAMS));
  }, []);

  const fetchTournament = useCallback(async () => {
    try {
      const res = await fetch('/api/tournament');
      if (!res.ok) throw new Error('Falha ao carregar torneio');
      const data = await res.json();
      applyPayload(data);
      setLoadError(null);
    } catch {
      setLoadError('Não foi possível sincronizar as vagas no momento.');
    } finally {
      setLoading(false);
    }
  }, [applyPayload]);

  useEffect(() => {
    fetchTournament();

    const eventSource = new EventSource('/api/events');
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.data) {
          applyPayload(parsed.data);
          setLoading(false);
          setLoadError(null);
        }
      } catch {
        // ignore malformed keepalive/event payloads
      }
    };

    return () => {
      eventSource.close();
    };
  }, [fetchTournament, applyPayload]);

  const handleRegistrationSuccess = (nextConfirmation: RegistrationConfirmation) => {
    setConfirmation(nextConfirmation);
    fetchTournament();
    requestAnimationFrame(() => {
      document.getElementById('inscricao')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100">
      <TopBar
        onOpenAdmin={() => setOrganizerOpen(true)}
        adminUnlocked={Boolean(adminToken)}
      />

      <main>
        <HeroSection stats={stats} loading={loading} />

        {loadError && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={fetchTournament}
                className="font-semibold text-amber-300 underline hover:text-amber-200"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        )}

        <SlotProgressStrip teams={teams} stats={stats} loading={loading} />

        <RulesSection />

        <section
          id="inscricao"
          aria-labelledby="inscricao-heading"
          className="scroll-mt-20 mx-auto max-w-6xl px-4 py-8 sm:px-6"
        >
          <h2 id="inscricao-heading" className="sr-only">
            Inscrição do Trio no Torneio Storm
          </h2>
          {confirmation ? (
            <ConfirmationView
              confirmation={confirmation}
              onNewRegistration={() => setConfirmation(null)}
            />
          ) : (
            <RegistrationForm
              existingTeams={teams}
              stats={stats}
              onSuccess={handleRegistrationSuccess}
            />
          )}
        </section>

        <RegisteredTeamsBoard
          teams={teams}
          stats={stats}
          loading={loading}
        />
      </main>

      <footer className="mt-10 border-t border-white/10 bg-[#090C11]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-200">Torneio Storm</span>
            <span aria-hidden="true">·</span>
            <span>8 Times em Formato Trio</span>
            <span aria-hidden="true">·</span>
            <span>Exclusivo para Membros do Clã</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={`https://wa.me/5521979669281`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tabular text-slate-300 hover:text-amber-400 transition-colors"
            >
              WhatsApp Organização: {ORGANIZER_WHATSAPP_DISPLAY}
            </a>
          </div>
        </div>
      </footer>

      <OrganizerDrawer
        open={organizerOpen}
        onClose={() => setOrganizerOpen(false)}
        onTeamsChanged={fetchTournament}
        adminToken={adminToken}
        onTokenChange={setAdminToken}
      />
    </div>
  );
}
