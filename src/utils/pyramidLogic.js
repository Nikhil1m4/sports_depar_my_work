/**
 * Pyramid Logic Utilities
 * -----------------------
 * Pure functions that encode the rules of the pyramid ranking system.
 * These are decoupled from React and can be reused server-side later.
 */

/**
 * Determine which tier a given rank falls on.
 * Tier 1 = rank 1, Tier 2 = ranks 2-3, Tier 3 = ranks 4-6, etc.
 */
export const getTier = (rank) => {
  if (!rank || rank < 1) return 0;
  return Math.ceil((-1 + Math.sqrt(1 + 8 * rank)) / 2);
};

/**
 * Calculate the total player capacity for a given number of rows.
 * Uses the triangular number formula: rows * (rows + 1) / 2
 * e.g., 4 rows → 10 slots, 5 rows → 15 slots.
 */
export const calculateCapacity = (rows) => {
  if (!rows || rows < 1) return 0;
  return (rows * (rows + 1)) / 2;
};

/**
 * Check whether a rank-based challenge is structurally valid.
 * Rule: Challenger must be lower-ranked (higher number) than defender,
 * and the defender must be in the same tier or exactly one tier above.
 */
export const isValidChallenge = (challengerRank, defenderRank) => {
  if (!challengerRank || !defenderRank) return false;
  if (challengerRank <= defenderRank) return false;

  const challengerTier = getTier(challengerRank);
  const defenderTier = getTier(defenderRank);

  return defenderTier === challengerTier || defenderTier === challengerTier - 1;
};

/**
 * Full eligibility check for issuing a challenge.
 * Validates both structural rules AND player availability status.
 *
 * @param {object} challenger  - Player object from pyramidBoard
 * @param {object} defender    - Player object from pyramidBoard
 * @returns {{ valid: boolean, reason: string | null }}
 */
export const canChallenge = (challenger, defender) => {
  if (!challenger || !defender) {
    return { valid: false, reason: 'Both players must be selected.' };
  }

  if (challenger.playerId === defender.playerId) {
    return { valid: false, reason: 'A player cannot challenge themselves.' };
  }

  if (challenger.status !== 'available') {
    return { valid: false, reason: `${challenger.name} is currently in a match.` };
  }

  if (defender.status !== 'available') {
    return { valid: false, reason: `${defender.name} is currently in a match.` };
  }

  if (!isValidChallenge(challenger.currentRank, defender.currentRank)) {
    return {
      valid: false,
      reason: 'Invalid challenge: you can only target someone in your tier or exactly one tier above.',
    };
  }

  return { valid: true, reason: null };
};
