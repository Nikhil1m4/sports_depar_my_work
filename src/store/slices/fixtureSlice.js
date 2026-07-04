import { createSlice } from '@reduxjs/toolkit';
import { isValidChallenge } from '../../utils/pyramidLogic';

// ─── Initial State ───────────────────────────────────────────────────────────
const initialState = {
  /** Current UI phase: 'setup' | 'board' */
  phase: 'setup',

  /** Target pyramid rows (determines capacity via triangular number). */
  targetRows: 4,

  /** Staging list used during the setup phase. */
  setupPlayers: [],

  /**
   * Pyramid standings — the live board.
   * Each entry: { id, name, rank, score, status: 'available' | 'in_match' }
   */
  pyramidStandings: [],

  /**
   * Pending challenges awaiting admin resolution.
   * Each entry: { id, challengerId, challengerName, defenderId, defenderName, date, venue, createdAt, status: 'PENDING' }
   */
  pendingChallenges: [],

  /**
   * Completed/resolved matches (history log).
   * Each entry: { ...challenge fields, result: 'CHALLENGER_WON' | 'DEFENDER_WON' | 'REJECTED', resolvedAt }
   */
  completedMatches: [],
};

// ─── Slice ───────────────────────────────────────────────────────────────────
const fixtureSlice = createSlice({
  name: 'fixtures',
  initialState,
  reducers: {
    // ── Setup Phase ────────────────────────────────────────────────────────
    setTargetRows: (state, action) => {
      state.targetRows = action.payload;
    },

    addSetupPlayer: (state, action) => {
      const { name, score } = action.payload;
      state.setupPlayers.push({
        playerId: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        score,
      });
    },

    removeSetupPlayer: (state, action) => {
      state.setupPlayers = state.setupPlayers.filter(
        (p) => p.playerId !== action.payload
      );
    },

    generateBoard: (state) => {
      // Sort by score descending — highest score earns rank 1.
      const sorted = [...state.setupPlayers].sort((a, b) => b.score - a.score);
      state.pyramidStandings = sorted.map((player, index) => ({
        id: player.playerId,
        name: player.name,
        rank: index + 1,
        score: player.score,
        status: 'available',
      }));
      state.phase = 'board';
      state.pendingChallenges = [];
      state.completedMatches = [];
      state.setupPlayers = [];
    },

    // ── Board Phase — Challenge System ─────────────────────────────────────
    issueChallenge: (state, action) => {
      const { challengerId, defenderId, date, venue } = action.payload;

      const challenger = state.pyramidStandings.find((p) => p.id === challengerId);
      const defender = state.pyramidStandings.find((p) => p.id === defenderId);

      if (!challenger || !defender) return;
      if (!isValidChallenge(challenger.rank, defender.rank)) return;
      if (challenger.status !== 'available' || defender.status !== 'available') return;

      // Generate unique ID and timestamp
      const challengeId = `chal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      state.pendingChallenges.push({
        id: challengeId,
        challengerId,
        challengerName: challenger.name,
        challengerRank: challenger.rank,
        defenderId,
        defenderName: defender.name,
        defenderRank: defender.rank,
        date: date || new Date().toISOString().split('T')[0],
        venue: venue || 'TBD',
        createdAt: new Date().toISOString(),
        status: 'PENDING',
      });

      // Mark both players as in_match
      challenger.status = 'in_match';
      defender.status = 'in_match';
    },

    resolveChallenge: (state, action) => {
      const { challengeId, status } = action.payload;
      const challengeIndex = state.pendingChallenges.findIndex(
        (c) => c.id === challengeId
      );

      if (challengeIndex === -1) return;

      const challenge = state.pendingChallenges[challengeIndex];

      // If challenger won → swap ranks
      if (status === 'CHALLENGER_WON') {
        const challenger = state.pyramidStandings.find(
          (p) => p.id === challenge.challengerId
        );
        const defender = state.pyramidStandings.find(
          (p) => p.id === challenge.defenderId
        );

        if (challenger && defender) {
          const tempRank = challenger.rank;
          challenger.rank = defender.rank;
          defender.rank = tempRank;

          // Re-sort by rank
          state.pyramidStandings.sort((a, b) => a.rank - b.rank);
        }
      }

      // Reset both players to available
      const challenger = state.pyramidStandings.find(
        (p) => p.id === challenge.challengerId
      );
      const defender = state.pyramidStandings.find(
        (p) => p.id === challenge.defenderId
      );
      if (challenger) challenger.status = 'available';
      if (defender) defender.status = 'available';

      // Move from pending → completed with result appended
      state.completedMatches.push({
        ...challenge,
        result: status,
        resolvedAt: new Date().toISOString(),
      });

      // Remove from pending
      state.pendingChallenges.splice(challengeIndex, 1);
    },

    // ── Reset ──────────────────────────────────────────────────────────────
    resetBoard: () => {
      return { ...initialState };
    },
  },
});

export const {
  setTargetRows,
  addSetupPlayer,
  removeSetupPlayer,
  generateBoard,
  issueChallenge,
  resolveChallenge,
  resetBoard,
} = fixtureSlice.actions;

export default fixtureSlice.reducer;
