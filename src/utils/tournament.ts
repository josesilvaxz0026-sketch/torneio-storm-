export const MAX_TEAMS = 8;
export const ORGANIZER_WHATSAPP_RAW = '21979669281';
export const ORGANIZER_WHATSAPP_E164 = '5521979669281';
export const ORGANIZER_WHATSAPP_DISPLAY = '(21) 97966-9281';

export interface PlayerInfo {
  nick: string;
  gameId: string;
}

export interface CaptainInfo {
  nick: string;
  gameId: string;
  whatsapp: string;
}

export interface RegistrationInput {
  teamName: string;
  clanTag: string;
  captain: CaptainInfo;
  player2: PlayerInfo;
  player3: PlayerInfo;
  clanConfirmed: boolean;
}

export interface TeamRegistration {
  id: string;
  slotNumber: number;
  code: string;
  teamName: string;
  clanTag: string;
  captain: CaptainInfo;
  player2: PlayerInfo;
  player3: PlayerInfo;
  clanConfirmed: true;
  createdAt: string;
}

export interface PublicTeamRegistration {
  id: string;
  slotNumber: number;
  code: string;
  teamName: string;
  clanTag: string;
  captainNick: string;
  captainGameId: string;
  player2: PlayerInfo;
  player3: PlayerInfo;
  createdAt: string;
}

export interface SlotStats {
  totalSlots: number;
  filledSlots: number;
  remainingSlots: number;
  isFull: boolean;
  fillPercentage: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  formError?: string;
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits.slice(2);
  }
  return digits;
}

export function formatBrazilianPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return phone.trim();
}

export function getSlotStats(
  filledCount: number,
  totalSlots: number = MAX_TEAMS,
): SlotStats {
  const safeTotal = Math.max(1, totalSlots);
  const clampedFilled = Math.min(Math.max(0, filledCount), safeTotal);
  const remainingSlots = Math.max(0, safeTotal - clampedFilled);
  return {
    totalSlots: safeTotal,
    filledSlots: clampedFilled,
    remainingSlots,
    isFull: clampedFilled >= safeTotal,
    fillPercentage: Math.round((clampedFilled / safeTotal) * 100),
  };
}

export function validateRegistrationInput(
  input: RegistrationInput,
  existingTeams: Array<{ teamName: string }>,
  maxTeams: number = MAX_TEAMS,
): ValidationResult {
  const errors: Record<string, string> = {};

  if (existingTeams.length >= maxTeams) {
    return {
      valid: false,
      errors,
      formError: `Todas as ${maxTeams} vagas do Torneio Storm já foram preenchidas.`,
    };
  }

  const teamName = normalizeText(input.teamName || '');
  const clanTag = normalizeText(input.clanTag || '');
  const capNick = normalizeText(input.captain?.nick || '');
  const capId = normalizeText(input.captain?.gameId || '');
  const capPhoneDigits = normalizePhoneDigits(input.captain?.whatsapp || '');
  const p2Nick = normalizeText(input.player2?.nick || '');
  const p2Id = normalizeText(input.player2?.gameId || '');
  const p3Nick = normalizeText(input.player3?.nick || '');
  const p3Id = normalizeText(input.player3?.gameId || '');

  if (teamName.length < 2 || teamName.length > 36) {
    errors.teamName = 'Informe o nome do time (entre 2 e 36 caracteres).';
  } else if (
    existingTeams.some(
      (t) => normalizeText(t.teamName).toLowerCase() === teamName.toLowerCase(),
    )
  ) {
    errors.teamName = 'Já existe um time inscrito com este nome.';
  }

  if (clanTag.length < 2 || clanTag.length > 12) {
    errors.clanTag = 'Informe a tag ou nome do clã (entre 2 e 12 caracteres).';
  }

  if (capNick.length < 2 || capNick.length > 24) {
    errors['captain.nick'] = 'Informe o nick do capitão (2 a 24 caracteres).';
  }
  if (capId.length < 2 || capId.length > 24) {
    errors['captain.gameId'] = 'Informe o ID/Tag no jogo do capitão.';
  }
  if (capPhoneDigits.length < 10 || capPhoneDigits.length > 11) {
    errors['captain.whatsapp'] =
      'Informe um WhatsApp válido com DDD (ex: 21 99999-9999).';
  }

  if (p2Nick.length < 2 || p2Nick.length > 24) {
    errors['player2.nick'] = 'Informe o nick do Jogador 2 (2 a 24 caracteres).';
  }
  if (p2Id.length < 2 || p2Id.length > 24) {
    errors['player2.gameId'] = 'Informe o ID/Tag no jogo do Jogador 2.';
  }

  if (p3Nick.length < 2 || p3Nick.length > 24) {
    errors['player3.nick'] = 'Informe o nick do Jogador 3 (2 a 24 caracteres).';
  }
  if (p3Id.length < 2 || p3Id.length > 24) {
    errors['player3.gameId'] = 'Informe o ID/Tag no jogo do Jogador 3.';
  }

  // Prevent duplicate nicks within the same trio
  if (capNick && p2Nick && capNick.toLowerCase() === p2Nick.toLowerCase()) {
    errors['player2.nick'] = 'O Jogador 2 precisa ser diferente do capitão.';
  }
  if (capNick && p3Nick && capNick.toLowerCase() === p3Nick.toLowerCase()) {
    errors['player3.nick'] = 'O Jogador 3 precisa ser diferente do capitão.';
  }
  if (p2Nick && p3Nick && p2Nick.toLowerCase() === p3Nick.toLowerCase()) {
    errors['player3.nick'] = 'O Jogador 3 precisa ser diferente do Jogador 2.';
  }

  // Prevent duplicate game IDs within the same trio
  if (capId && p2Id && capId.toLowerCase() === p2Id.toLowerCase()) {
    errors['player2.gameId'] = 'ID duplicado com o capitão.';
  }
  if (capId && p3Id && capId.toLowerCase() === p3Id.toLowerCase()) {
    errors['player3.gameId'] = 'ID duplicado com o capitão.';
  }
  if (p2Id && p3Id && p2Id.toLowerCase() === p3Id.toLowerCase()) {
    errors['player3.gameId'] = 'ID duplicado com o Jogador 2.';
  }

  if (!input.clanConfirmed) {
    errors.clanConfirmed =
      'Confirme que todos os 3 integrantes do trio pertencem ao clã.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sanitizeRegistrationInput(
  input: RegistrationInput,
): RegistrationInput {
  return {
    teamName: normalizeText(input.teamName),
    clanTag: normalizeText(input.clanTag),
    captain: {
      nick: normalizeText(input.captain.nick),
      gameId: normalizeText(input.captain.gameId),
      whatsapp: formatBrazilianPhone(input.captain.whatsapp),
    },
    player2: {
      nick: normalizeText(input.player2.nick),
      gameId: normalizeText(input.player2.gameId),
    },
    player3: {
      nick: normalizeText(input.player3.nick),
      gameId: normalizeText(input.player3.gameId),
    },
    clanConfirmed: Boolean(input.clanConfirmed),
  };
}

export function assignSlotNumbers(
  teams: TeamRegistration[],
): TeamRegistration[] {
  return teams.map((team, index) => ({
    ...team,
    slotNumber: index + 1,
  }));
}

export function toPublicTeam(team: TeamRegistration): PublicTeamRegistration {
  return {
    id: team.id,
    slotNumber: team.slotNumber,
    code: team.code,
    teamName: team.teamName,
    clanTag: team.clanTag,
    captainNick: team.captain.nick,
    captainGameId: team.captain.gameId,
    player2: team.player2,
    player3: team.player3,
    createdAt: team.createdAt,
  };
}

export function buildOrganizerWhatsAppMessage(
  team: TeamRegistration,
  stats: SlotStats,
): string {
  const lines = [
    'INSCRIÇÃO CONFIRMADA — TORNEIO STORM',
    `Vaga: #${String(team.slotNumber).padStart(2, '0')}/${String(stats.totalSlots).padStart(2, '0')} (${stats.remainingSlots} vagas restantes)`,
    `Código: ${team.code}`,
    '',
    `Time: ${team.teamName} [${team.clanTag}]`,
    `Capitão: ${team.captain.nick} (ID: ${team.captain.gameId})`,
    `WhatsApp do Capitão: ${team.captain.whatsapp}`,
    `Jogador 2: ${team.player2.nick} (ID: ${team.player2.gameId})`,
    `Jogador 3: ${team.player3.nick} (ID: ${team.player3.gameId})`,
    '',
    'Regra do Clã: Confirmado pelo capitão que todos os 3 integrantes pertencem oficialmente ao clã.',
  ];
  return lines.join('\n');
}

export function buildOrganizerWhatsAppUrl(
  team: TeamRegistration,
  stats: SlotStats,
): string {
  const text = buildOrganizerWhatsAppMessage(team, stats);
  return `https://wa.me/${ORGANIZER_WHATSAPP_E164}?text=${encodeURIComponent(text)}`;
}

export function buildFullRosterWhatsAppMessage(
  teams: PublicTeamRegistration[],
  stats: SlotStats,
): string {
  const header = [
    'LISTA ATUALIZADA — TORNEIO STORM (TRIOS DO CLÃ)',
    `Vagas preenchidas: ${stats.filledSlots}/${stats.totalSlots} · Restantes: ${stats.remainingSlots}`,
    '',
  ];

  if (teams.length === 0) {
    return [...header, 'Nenhum time inscrito até o momento.'].join('\n');
  }

  const teamLines = teams.map(
    (t) =>
      `#${String(t.slotNumber).padStart(2, '0')} ${t.teamName} [${t.clanTag}] (${t.code})\n` +
      `   Cap: ${t.captainNick} (${t.captainGameId}) | J2: ${t.player2.nick} (${t.player2.gameId}) | J3: ${t.player3.nick} (${t.player3.gameId})`,
  );

  return [...header, ...teamLines].join('\n');
}
