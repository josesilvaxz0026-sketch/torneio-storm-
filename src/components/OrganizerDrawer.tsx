import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  ORGANIZER_WHATSAPP_DISPLAY,
  buildFullRosterWhatsAppMessage,
  buildOrganizerWhatsAppUrl,
  toPublicTeam,
  type SlotStats,
  type TeamRegistration,
} from '../utils/tournament';

interface OrganizerDrawerProps {
  open: boolean;
  onClose: () => void;
  onTeamsChanged: () => void;
  adminToken: string | null;
  onTokenChange: (token: string | null) => void;
}

interface EditDraft {
  teamName: string;
  clanTag: string;
  captainNick: string;
  captainGameId: string;
  captainWhatsapp: string;
  player2Nick: string;
  player2GameId: string;
  player3Nick: string;
  player3GameId: string;
}

export function OrganizerDrawer({
  open,
  onClose,
  onTeamsChanged,
  adminToken,
  onTokenChange,
}: OrganizerDrawerProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Auth form states
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Teams & edit/delete states
  const [teams, setTeams] = useState<TeamRegistration[]>([]);
  const [stats, setStats] = useState<SlotStats | null>(null);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const loadOrganizerTeams = useCallback(
    async (token: string) => {
      setLoadingTeams(true);
      setError(null);
      try {
        const res = await fetch('/api/organizer/registrations', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          onTokenChange(null);
          setAuthenticated(false);
          return;
        }
        if (!res.ok) throw new Error('Falha ao carregar lista');
        const data = await res.json();
        setTeams(data.teams || []);
        setStats(data.stats || null);
      } catch {
        setError('Não foi possível carregar os dados completos das inscrições.');
      } finally {
        setLoadingTeams(false);
      }
    },
    [onTokenChange],
  );

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/status', {
        headers: adminToken
          ? { Authorization: `Bearer ${adminToken}` }
          : undefined,
      });
      if (!res.ok) throw new Error('Falha ao verificar status');
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      const isAuthed = Boolean(data.authenticated);
      setAuthenticated(isAuthed);
      if (isAuthed && adminToken) {
        loadOrganizerTeams(adminToken);
      } else if (!isAuthed && adminToken) {
        onTokenChange(null);
      }
    } catch {
      setAuthError('Erro ao conectar com o painel administrativo.');
    } finally {
      setStatusLoading(false);
    }
  }, [adminToken, loadOrganizerTeams, onTokenChange]);

  useEffect(() => {
    if (open) {
      checkAdminStatus();
      setConfirmDeleteId(null);
      setEditingId(null);
      setEditDraft(null);
      setEditErrors({});
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    }
  }, [open, checkAdminStatus]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);

    if (password.length < 4) {
      setAuthError('A senha precisa ter pelo menos 4 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('As senhas digitadas não conferem.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Não foi possível definir a senha.');
        return;
      }
      onTokenChange(data.token);
      setConfigured(true);
      setAuthenticated(true);
      setPassword('');
      setConfirmPassword('');
      loadOrganizerTeams(data.token);
    } catch {
      setAuthError('Falha de conexão ao salvar a senha.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);

    if (!password) {
      setAuthError('Digite a senha de administrador.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Senha incorreta.');
        return;
      }
      onTokenChange(data.token);
      setAuthenticated(true);
      setPassword('');
      loadOrganizerTeams(data.token);
    } catch {
      setAuthError('Falha de conexão ao validar a senha.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => undefined);
    }
    onTokenChange(null);
    setAuthenticated(false);
    setTeams([]);
    setEditingId(null);
    setConfirmDeleteId(null);
  };

  const startEditing = (team: TeamRegistration) => {
    setConfirmDeleteId(null);
    setEditingId(team.id);
    setEditErrors({});
    setError(null);
    setEditDraft({
      teamName: team.teamName,
      clanTag: team.clanTag,
      captainNick: team.captain.nick,
      captainGameId: team.captain.gameId,
      captainWhatsapp: team.captain.whatsapp,
      player2Nick: team.player2.nick,
      player2GameId: team.player2.gameId,
      player3Nick: team.player3.nick,
      player3GameId: team.player3.gameId,
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft(null);
    setEditErrors({});
  };

  const handleSaveEdit = async (id: string) => {
    if (!adminToken || !editDraft || savingEdit) return;
    setSavingEdit(true);
    setEditErrors({});
    setError(null);

    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          teamName: editDraft.teamName,
          clanTag: editDraft.clanTag,
          captain: {
            nick: editDraft.captainNick,
            gameId: editDraft.captainGameId,
            whatsapp: editDraft.captainWhatsapp,
          },
          player2: {
            nick: editDraft.player2Nick,
            gameId: editDraft.player2GameId,
          },
          player3: {
            nick: editDraft.player3Nick,
            gameId: editDraft.player3GameId,
          },
        }),
      });

      if (res.status === 401) {
        onTokenChange(null);
        setAuthenticated(false);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setEditErrors(data.errors || {});
        setError(data.error || 'Verifique os campos antes de salvar.');
        return;
      }

      setTeams(data.teams || []);
      if (data.tournament?.stats) {
        setStats(data.tournament.stats);
      }
      setEditingId(null);
      setEditDraft(null);
      onTeamsChanged();
    } catch {
      setError('Falha de conexão ao salvar alterações.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!adminToken) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onTokenChange(null);
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro ao remover inscrição');
      }
      const data = await res.json();
      setTeams(data.teams || []);
      if (data.tournament?.stats) {
        setStats(data.tournament.stats);
      }
      setConfirmDeleteId(null);
      onTeamsChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir o time selecionado.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyFullList = async () => {
    if (!stats) return;
    const text = buildFullRosterWhatsAppMessage(teams.map(toPublicTeam), stats);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const fullListWhatsappUrl = stats
    ? `https://wa.me/5521979669281?text=${encodeURIComponent(
        buildFullRosterWhatsAppMessage(teams.map(toPublicTeam), stats),
      )}`
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="organizer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#131822]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="organizer-modal-title"
              className="font-display text-2xl font-bold text-slate-50"
            >
              Painel Admin — Torneio Storm
            </h2>
            <p className="text-xs text-slate-400">
              {authenticated ? (
                <>
                  Gerenciar, editar nomes e excluir times
                  {stats && (
                    <>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      <span className="font-mono-tabular text-amber-400">
                        {stats.filledSlots}/{stats.totalSlots} preenchidas
                      </span>
                    </>
                  )}
                </>
              ) : (
                'Área protegida por senha do organizador'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Bloquear
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel administrativo"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {statusLoading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Verificando acesso administrativo...
          </div>
        ) : !authenticated ? (
          <div className="p-6 sm:p-8">
            <div className="mx-auto max-w-md space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-100">
                    {configured
                      ? 'Digite a senha de administrador'
                      : 'Crie a senha inicial de administrador'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {configured
                      ? 'Informe a senha para editar nomes, liberar ou excluir times.'
                      : 'Defina uma senha agora para proteger o gerenciamento do torneio.'}
                  </p>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  {authError}
                </div>
              )}

              <form
                onSubmit={configured ? handleLogin : handleBootstrap}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-medium text-slate-300"
                  >
                    {configured ? 'Senha de administrador' : 'Nova senha (mín. 4 caracteres)'}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoFocus
                      required
                      minLength={4}
                      maxLength={64}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      placeholder="Digite a senha"
                      className="w-full rounded-lg border border-white/15 bg-[#0B0E14] py-2.5 pl-3.5 pr-11 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-200"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {!configured && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-sm font-medium text-slate-300"
                    >
                      Confirmar senha
                    </label>
                    <input
                      id="admin-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={4}
                      maxLength={64}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      placeholder="Repita a senha"
                      className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0B0E14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Validando...'
                    : configured
                      ? 'Desbloquear Painel Admin'
                      : 'Salvar Senha e Entrar'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-[#0E131C] px-6 py-3">
              <button
                type="button"
                onClick={handleCopyFullList}
                disabled={!stats}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50 whitespace-nowrap"
              >
                {copiedAll ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    Lista copiada
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copiar lista completa
                  </>
                )}
              </button>

              {stats && (
                <a
                  href={fullListWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Enviar lista para WhatsApp {ORGANIZER_WHATSAPP_DISPLAY}
                </a>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  {error}
                </div>
              )}

              {loadingTeams ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Carregando inscrições...
                </p>
              ) : teams.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Nenhuma inscrição registrada até o momento.
                </p>
              ) : (
                teams.map((team) => {
                  const isEditing = editingId === team.id && editDraft !== null;
                  const isConfirming = confirmDeleteId === team.id;
                  const isDeleting = deletingId === team.id;
                  const singleTeamWaUrl = stats
                    ? buildOrganizerWhatsAppUrl(team, stats)
                    : '#';

                  return (
                    <div
                      key={team.id}
                      data-testid={`organizer-row-${team.slotNumber}`}
                      className="rounded-lg border border-white/10 bg-[#0B0E14] p-4"
                    >
                      {isEditing && editDraft ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                            <p className="text-xs text-slate-400">
                              <span className="font-mono-tabular font-semibold text-amber-400">
                                Editando Vaga #{String(team.slotNumber).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              <span className="font-mono-tabular">{team.code}</span>
                            </p>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <label
                                htmlFor={`edit-teamName-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Nome do Time
                              </label>
                              <input
                                id={`edit-teamName-${team.id}`}
                                type="text"
                                value={editDraft.teamName}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    teamName: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors.teamName && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors.teamName}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-clanTag-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Tag do Clã
                              </label>
                              <input
                                id={`edit-clanTag-${team.id}`}
                                type="text"
                                value={editDraft.clanTag}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    clanTag: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors.clanTag && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors.clanTag}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                              <label
                                htmlFor={`edit-capNick-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Capitão — Nick
                              </label>
                              <input
                                id={`edit-capNick-${team.id}`}
                                type="text"
                                value={editDraft.captainNick}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    captainNick: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['captain.nick'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['captain.nick']}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-capId-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Capitão — ID/Tag
                              </label>
                              <input
                                id={`edit-capId-${team.id}`}
                                type="text"
                                value={editDraft.captainGameId}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    captainGameId: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['captain.gameId'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['captain.gameId']}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-capPhone-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Capitão — WhatsApp
                              </label>
                              <input
                                id={`edit-capPhone-${team.id}`}
                                type="text"
                                value={editDraft.captainWhatsapp}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    captainWhatsapp: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['captain.whatsapp'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['captain.whatsapp']}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`edit-p2Nick-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Jogador 2 — Nick
                              </label>
                              <input
                                id={`edit-p2Nick-${team.id}`}
                                type="text"
                                value={editDraft.player2Nick}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    player2Nick: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['player2.nick'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['player2.nick']}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-p2Id-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Jogador 2 — ID/Tag
                              </label>
                              <input
                                id={`edit-p2Id-${team.id}`}
                                type="text"
                                value={editDraft.player2GameId}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    player2GameId: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['player2.gameId'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['player2.gameId']}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-p3Nick-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Jogador 3 — Nick
                              </label>
                              <input
                                id={`edit-p3Nick-${team.id}`}
                                type="text"
                                value={editDraft.player3Nick}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    player3Nick: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['player3.nick'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['player3.nick']}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`edit-p3Id-${team.id}`}
                                className="block text-xs font-medium text-slate-400"
                              >
                                Jogador 3 — ID/Tag
                              </label>
                              <input
                                id={`edit-p3Id-${team.id}`}
                                type="text"
                                value={editDraft.player3GameId}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    player3GameId: e.target.value,
                                  })
                                }
                                className="mt-1 w-full rounded-lg border border-white/15 bg-[#131822] px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                              />
                              {editErrors['player3.gameId'] && (
                                <p className="mt-1 text-xs text-rose-400">
                                  {editErrors['player3.gameId']}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={cancelEditing}
                              className="inline-flex min-h-[38px] items-center rounded-lg border border-white/15 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06] whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(team.id)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 whitespace-nowrap"
                            >
                              <Save className="h-3.5 w-3.5" aria-hidden="true" />
                              {savingEdit ? 'Salvando...' : 'Salvar alterações'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs text-slate-400">
                              <span className="font-mono-tabular font-semibold text-amber-400">
                                Vaga #{String(team.slotNumber).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              <span className="font-mono-tabular">{team.code}</span>
                              <span aria-hidden="true" className="mx-1.5">
                                ·
                              </span>
                              <span>Clã {team.clanTag}</span>
                            </p>
                            <h3 className="mt-0.5 font-display text-xl font-bold text-slate-50">
                              {team.teamName}
                            </h3>
                            <p className="mt-1 text-xs text-slate-300">
                              Capitão:{' '}
                              <span className="font-medium">{team.captain.nick}</span> (
                              {team.captain.gameId}) · WhatsApp:{' '}
                              <span className="font-mono-tabular text-slate-100">
                                {team.captain.whatsapp}
                              </span>
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              J2: {team.player2.nick} ({team.player2.gameId}) · J3:{' '}
                              {team.player3.nick} ({team.player3.gameId})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditing(team)}
                              aria-label={`Editar nomes do time ${team.teamName}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 whitespace-nowrap"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Editar nomes
                            </button>

                            <a
                              href={singleTeamWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              WhatsApp
                            </a>

                            {!isConfirming ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(team.id)}
                                aria-label={`Excluir time ${team.teamName}`}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Excluir
                              </button>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDelete(team.id)}
                                  className="inline-flex min-h-[38px] items-center rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50 whitespace-nowrap"
                                >
                                  {isDeleting ? 'Excluindo...' : 'Confirmar exclusão'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="inline-flex min-h-[38px] items-center rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06] whitespace-nowrap"
                                >
                                  Cancelar
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
