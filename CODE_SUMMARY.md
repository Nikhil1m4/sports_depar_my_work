# Pyramid Fixture Implementation - Code Summary

This document outlines the current state of the pyramid fixture implementation within the `eng` project workspace. 

**Important Note for Migration:** The current implementation is entirely client-side. The fixture generation and logic are handled via React state and Redux, meaning there are currently **no** Mongoose schemas/models or backend routes/controllers in the codebase. The logic that will need to be migrated to your MERN backend (Node.js/Express + MongoDB Atlas) is currently housed in the Redux slice (`fixtureSlice.js`) and the utility logic file (`pyramidLogic.js`).

---

## 1. Directory Structure

Tree view of the core frontend directory structure (`eng`):

```text
eng/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Badges.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── StatCard.jsx
│   │   ├── PyramidAdmin.jsx
│   │   ├── PyramidBoard.jsx
│   │   ├── PyramidHistory.jsx
│   │   └── SetupScreen.jsx
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Facilities.jsx
│   │   ├── Fixtures.jsx
│   │   ├── NotFound.jsx
│   │   ├── Settings.jsx
│   │   ├── Standings.jsx
│   │   ├── Teams.jsx
│   │   ├── TournamentDetail.jsx
│   │   └── Tournaments.jsx
│   ├── store/
│   │   ├── slices/
│   │   │   ├── facilitySlice.js
│   │   │   ├── fixtureSlice.js
│   │   │   ├── teamSlice.js
│   │   │   ├── tournamentSlice.js
│   │   │   └── uiSlice.js
│   │   └── store.js
│   ├── styles/
│   │   └── index.css
│   ├── utils/
│   │   ├── mockData.js
│   │   └── pyramidLogic.js
│   ├── App.css
│   ├── App.jsx
│   └── main.jsx
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

---

## 2. Mongoose Schemas & Models

*Currently, no Mongoose schemas or models exist in the repository.* 

To migrate this to MongoDB Atlas, you will likely need to create schemas based on the state currently stored in Redux (`fixtureSlice.js`), such as:
- **Player Schema:** Needs fields for `name`, `score`, `rank`, and `status` (`available` | `in_match`).
- **Challenge/Match Schema:** Needs fields for `challengerId`, `defenderId`, `date`, `venue`, `status` (`PENDING`, `CHALLENGER_WON`, etc.).

---

## 3. Backend Routes & Controllers (Current Logic)

*Currently, no backend API routes or controllers exist.* 

The fixture generation and resolution logic is handled entirely on the client-side. When sharing with another AI to build the backend, provide these two files as they contain the core business rules that need to be ported to your Node.js/Express controllers:

### `eng/src/utils/pyramidLogic.js`
```javascript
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
```

### `eng/src/store/slices/fixtureSlice.js`
*(Snippets of the state and reducers handling the logic)*
```javascript
import { createSlice } from '@reduxjs/toolkit';
import { isValidChallenge } from '../../utils/pyramidLogic';

// ─── Initial State ───────────────────────────────────────────────────────────
const initialState = {
  phase: 'setup',
  targetRows: 4,
  setupPlayers: [],
  pyramidStandings: [],
  pendingChallenges: [],
  completedMatches: [],
};

// ─── Slice ───────────────────────────────────────────────────────────────────
const fixtureSlice = createSlice({
  name: 'fixtures',
  initialState,
  reducers: {
    // ... [Setup reducers hidden for brevity] ...
    generateBoard: (state) => {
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
    issueChallenge: (state, action) => {
      const { challengerId, defenderId, date, venue } = action.payload;
      const challenger = state.pyramidStandings.find((p) => p.id === challengerId);
      const defender = state.pyramidStandings.find((p) => p.id === defenderId);

      if (!challenger || !defender) return;
      if (!isValidChallenge(challenger.rank, defender.rank)) return;
      if (challenger.status !== 'available' || defender.status !== 'available') return;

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

      challenger.status = 'in_match';
      defender.status = 'in_match';
    },
    resolveChallenge: (state, action) => {
      const { challengeId, status } = action.payload;
      const challengeIndex = state.pendingChallenges.findIndex(c => c.id === challengeId);
      if (challengeIndex === -1) return;
      const challenge = state.pendingChallenges[challengeIndex];

      if (status === 'CHALLENGER_WON') {
        const challenger = state.pyramidStandings.find(p => p.id === challenge.challengerId);
        const defender = state.pyramidStandings.find(p => p.id === challenge.defenderId);

        if (challenger && defender) {
          const tempRank = challenger.rank;
          challenger.rank = defender.rank;
          defender.rank = tempRank;
          state.pyramidStandings.sort((a, b) => a.rank - b.rank);
        }
      }

      const challenger = state.pyramidStandings.find(p => p.id === challenge.challengerId);
      const defender = state.pyramidStandings.find(p => p.id === challenge.defenderId);
      if (challenger) challenger.status = 'available';
      if (defender) defender.status = 'available';

      state.completedMatches.push({
        ...challenge,
        result: status,
        resolvedAt: new Date().toISOString(),
      });
      state.pendingChallenges.splice(challengeIndex, 1);
    },
  },
});

export const { generateBoard, issueChallenge, resolveChallenge } = fixtureSlice.actions;
export default fixtureSlice.reducer;
```

---

## 4. Core React Components

### `eng/src/components/SetupScreen.jsx`
Handles the initial setup, row configuration, and capacity for the pyramid board.
```jsx
import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Users, UserPlus, Trash2, Zap, Hash, Star } from 'lucide-react';
import {
  setTargetRows,
  addSetupPlayer,
  removeSetupPlayer,
  generateBoard,
} from '../store/slices/fixtureSlice';
import { calculateCapacity } from '../utils/pyramidLogic';

export default function SetupScreen() {
  const dispatch = useDispatch();
  const targetRows = useSelector((state) => state.fixtures.targetRows);
  const setupPlayers = useSelector((state) => state.fixtures.setupPlayers);

  const [playerName, setPlayerName] = useState('');
  const [playerScore, setPlayerScore] = useState('');
  const [error, setError] = useState('');

  const capacity = calculateCapacity(targetRows);
  const isFull = setupPlayers.length >= capacity;
  const canGenerate = setupPlayers.length === capacity;

  const handleRowChange = (e) => {
    const val = Math.max(2, Math.min(10, Number(e.target.value) || 2));
    dispatch(setTargetRows(val));
  };

  const handleAddPlayer = (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setError('Player name is required.');
      return;
    }

    const scoreNum = Number(playerScore);
    if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      setError('Score must be a number between 0 and 100.');
      return;
    }

    if (isFull) {
      setError(`Board is full (${capacity} players).`);
      return;
    }

    dispatch(addSetupPlayer({ name: trimmedName, score: scoreNum }));
    setPlayerName('');
    setPlayerScore('');
  };

  const handleRemovePlayer = (playerId) => {
    dispatch(removeSetupPlayer(playerId));
  };

  const handleGenerate = () => {
    if (canGenerate) {
      dispatch(generateBoard());
    }
  };

  // ... [Render method returning the form UI hidden for brevity] ...
}
```

### `eng/src/components/PyramidBoard.jsx`
Displays the active pyramid hierarchy and provides the form to issue valid challenges.
```jsx
import React, { useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Swords, Calendar, MapPin } from 'lucide-react';
import { issueChallenge } from '../store/slices/fixtureSlice';
import { getTier, canChallenge } from '../utils/pyramidLogic';

const VENUES = ['Indoor Stadium 1', 'Indoor Stadium 2', 'Lake Side Floor', 'Open Arena Mat'];

export default function PyramidBoard() {
  const dispatch = useDispatch();
  const pyramidStandings = useSelector((state) => state.fixtures.pyramidStandings);

  const [challengerId, setChallengerId] = useState('');
  const [defenderId, setDefenderId] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [venue, setVenue] = useState('');
  const [error, setError] = useState('');

  // Group players into tiers for the visual pyramid layout
  const tiers = useMemo(() => {
    const grouped = {};
    pyramidStandings.forEach((player) => {
      const tier = getTier(player.rank);
      if (!grouped[tier]) grouped[tier] = [];
      grouped[tier].push(player);
    });
    return Object.entries(grouped).sort(([a], [b]) => Number(a) - Number(b));
  }, [pyramidStandings]);

  // Only "available" players should be selectable for new challenges
  const availablePlayers = useMemo(
    () => pyramidStandings.filter((p) => p.status === 'available'),
    [pyramidStandings]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!challengerId || !defenderId || !matchDate || !venue) {
      setError('Please fill all challenge fields.');
      return;
    }

    const challenger = pyramidStandings.find((p) => p.id === challengerId);
    const defender = pyramidStandings.find((p) => p.id === defenderId);

    const result = canChallenge(
      { ...challenger, playerId: challenger.id, currentRank: challenger.rank },
      { ...defender, playerId: defender.id, currentRank: defender.rank }
    );

    if (!result.valid) {
      setError(result.reason);
      return;
    }

    dispatch(issueChallenge({ challengerId: challenger.id, defenderId: defender.id, date: matchDate, venue }));
    setChallengerId(''); setDefenderId(''); setMatchDate(''); setVenue('');
  };

  // ... [Render method displaying the tiered visual pyramid and challenge form hidden for brevity] ...
}
```

---

## 5. Required Dependencies

From `package.json`, the frontend implementation relies on the following key dependencies to function:

- **React (`^19.2.6`)** & **React DOM (`^19.2.6`)**: Core UI rendering.
- **Redux Toolkit (`^2.12.0`)** & **React Redux (`^9.3.0`)**: State management and business logic storage (currently acting as a mock backend).
- **Lucide React (`^1.21.0`)**: UI Icons.
- **Tailwind CSS (`^4.3.1`)** & **@tailwindcss/vite (`^4.3.1`)**: Styling the pyramid panels and board interface.
- **Clsx (`^2.1.1`)**: Utility for conditionally constructing CSS classes.
