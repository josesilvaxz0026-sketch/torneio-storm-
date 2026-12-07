import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TEAMS,
  ORGANIZER_WHATSAPP_E164,
  assignSlotNumbers,
  buildFullRosterWhatsAppMessage,
  buildOrganizerWhatsAppMessage,
  buildOrganizerWhatsAppUrl,
  formatBrazilianPhone,
  getSlotStats,
  sanitizeRegistrationInput,
  validateRegistrationInput,
  type RegistrationInput,
  type TeamRegistration,
} from './tournament';

function makeValidInput(overrides: Partial<RegistrationInput> = {}): RegistrationInput {
  return {
    teamName: 'Trovão Alfa',
    clanTag: 'STORM',
    captain: {
      nick: 'CapRelampago',
      gameId: 'ID-101',
      whatsapp: '21988887777',
    },
    player2: {
      nick: 'VentoForte',
      gameId: 'ID-102',
    },
    player3: {
      nick: 'RaioSul',
      gameId: 'ID-103',
    },
    clanConfirmed: true,
    ...overrides,
  };
}

test('getSlotStats computes filled, remaining, full flag, and percentage accurately', () => {
  assert.deepEqual(getSlotStats(0), {
    totalSlots: 8,
    filledSlots: 0,
    remainingSlots: 8,
    isFull: false,
    fillPercentage: 0,
  });

  assert.deepEqual(getSlotStats(5), {
    totalSlots: 8,
    filledSlots: 5,
    remainingSlots: 3,
    isFull: false,
    fillPercentage: 63,
  });

  assert.deepEqual(getSlotStats(8), {
    totalSlots: 8,
    filledSlots: 8,
    remainingSlots: 0,
    isFull: true,
    fillPercentage: 100,
  });

  // Clamps out-of-range counts safely
  assert.equal(getSlotStats(12).remainingSlots, 0);
  assert.equal(getSlotStats(-2).filledSlots, 0);
});

test('validateRegistrationInput accepts a valid clan trio when slots are available', () => {
  const result = validateRegistrationInput(makeValidInput(), []);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.formError, undefined);
});

test('validateRegistrationInput rejects missing clan confirmation', () => {
  const result = validateRegistrationInput(
    makeValidInput({ clanConfirmed: false }),
    [],
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.clanConfirmed);
});

test('validateRegistrationInput rejects duplicate team names regardless of case/spacing', () => {
  const result = validateRegistrationInput(
    makeValidInput({ teamName: '  trovão   alfa ' }),
    [{ teamName: 'Trovão Alfa' }],
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.teamName);
});

test('validateRegistrationInput rejects duplicate player nicks or game IDs within the trio', () => {
  const dupNick = validateRegistrationInput(
    makeValidInput({
      player2: { nick: 'CapRelampago', gameId: 'ID-202' },
    }),
    [],
  );
  assert.equal(dupNick.valid, false);
  assert.ok(dupNick.errors['player2.nick']);

  const dupId = validateRegistrationInput(
    makeValidInput({
      player3: { nick: 'OutroPlayer', gameId: 'ID-102' },
    }),
    [],
  );
  assert.equal(dupId.valid, false);
  assert.ok(dupId.errors['player3.gameId']);
});

test('validateRegistrationInput rejects invalid WhatsApp phone numbers', () => {
  const result = validateRegistrationInput(
    makeValidInput({
      captain: { nick: 'Cap', gameId: 'ID-1', whatsapp: '12345' },
    }),
    [],
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors['captain.whatsapp']);
});

test('validateRegistrationInput blocks registration when all 8 slots are filled', () => {
  const eightTeams = Array.from({ length: MAX_TEAMS }, (_, idx) => ({
    teamName: `Time ${idx + 1}`,
  }));
  const result = validateRegistrationInput(makeValidInput(), eightTeams);
  assert.equal(result.valid, false);
  assert.ok(result.formError);
});

test('formatBrazilianPhone formats 11-digit and 10-digit numbers cleanly', () => {
  assert.equal(formatBrazilianPhone('21979669281'), '(21) 97966-9281');
  assert.equal(formatBrazilianPhone('+55 (21) 97966-9281'), '(21) 97966-9281');
  assert.equal(formatBrazilianPhone('2133445566'), '(21) 3344-5566');
});

test('buildOrganizerWhatsAppUrl targets 5521979669281 with encoded team and clan confirmation', () => {
  const sanitized = sanitizeRegistrationInput(makeValidInput());
  const registration: TeamRegistration = {
    id: 'reg-1',
    slotNumber: 1,
    code: 'STM-01',
    teamName: sanitized.teamName,
    clanTag: sanitized.clanTag,
    captain: sanitized.captain,
    player2: sanitized.player2,
    player3: sanitized.player3,
    clanConfirmed: true,
    createdAt: '2026-12-07T16:00:00.000Z',
  };
  const stats = getSlotStats(1);
  const msg = buildOrganizerWhatsAppMessage(registration, stats);
  const url = buildOrganizerWhatsAppUrl(registration, stats);

  assert.ok(url.startsWith(`https://wa.me/${ORGANIZER_WHATSAPP_E164}?text=`));
  assert.ok(msg.includes('TORNEIO STORM'));
  assert.ok(msg.includes('Trovão Alfa'));
  assert.ok(msg.includes('CapRelampago'));
  assert.ok(msg.includes('VentoForte'));
  assert.ok(msg.includes('RaioSul'));
  assert.ok(msg.includes('#01/08'));
  assert.ok(msg.includes('7 vagas restantes'));
  assert.ok(msg.includes('pertencem oficialmente ao clã'));
});

test('assignSlotNumbers re-indexes slots sequentially after team removal', () => {
  const makeTeam = (id: string, slot: number): TeamRegistration => ({
    id,
    slotNumber: slot,
    code: `STM-0${slot}`,
    teamName: `Time ${id}`,
    clanTag: 'STM',
    captain: { nick: `Cap${id}`, gameId: `C${id}`, whatsapp: '(21) 99999-0000' },
    player2: { nick: `P2${id}`, gameId: `2${id}` },
    player3: { nick: `P3${id}`, gameId: `3${id}` },
    clanConfirmed: true,
    createdAt: '2026-12-07T16:00:00.000Z',
  });

  const reindexed = assignSlotNumbers([makeTeam('a', 1), makeTeam('c', 3)]);
  assert.equal(reindexed[0].slotNumber, 1);
  assert.equal(reindexed[1].slotNumber, 2);
});

test('buildFullRosterWhatsAppMessage lists remaining slots and teams', () => {
  const msg = buildFullRosterWhatsAppMessage([], getSlotStats(0));
  assert.ok(msg.includes('0/8'));
  assert.ok(msg.includes('Restantes: 8'));
});

test('validateRegistrationInput allows editing a team even when 8 slots are occupied', () => {
  const sevenOtherTeams = Array.from({ length: MAX_TEAMS - 1 }, (_, idx) => ({
    teamName: `Time ${idx + 1}`,
  }));
  const result = validateRegistrationInput(
    makeValidInput({ teamName: 'Time Editado' }),
    sevenOtherTeams,
  );
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
});

