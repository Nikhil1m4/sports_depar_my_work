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

  return (
    <div className="setup-container glass-panel">
      {/* Header */}
      <div className="setup-header">
        <div className="setup-icon-wrap">
          <Users size={28} />
        </div>
        <h2 className="setup-title">Board Setup</h2>
        <p className="setup-subtitle">Configure your pyramid and add players to get started.</p>
      </div>

      {/* Row Configuration */}
      <div className="setup-section">
        <label className="setup-label">
          <Hash size={16} />
          Target Number of Rows
        </label>
        <div className="row-config">
          <input
            id="target-rows-input"
            type="number"
            className="setup-input row-input"
            value={targetRows}
            onChange={handleRowChange}
            min={2}
            max={10}
          />
          <div className="capacity-badge">
            <span className="capacity-number">{capacity}</span>
            <span className="capacity-label">players needed</span>
          </div>
        </div>
      </div>

      {/* Add Player Form */}
      <div className="setup-section">
        <label className="setup-label">
          <UserPlus size={16} />
          Add Player
        </label>
        <form onSubmit={handleAddPlayer} className="add-player-form">
          <input
            id="player-name-input"
            type="text"
            className="setup-input"
            placeholder="Player Name"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            disabled={isFull}
          />
          <input
            id="player-score-input"
            type="number"
            className="setup-input score-input"
            placeholder="Score (0–100)"
            value={playerScore}
            onChange={(e) => setPlayerScore(e.target.value)}
            min={0}
            max={100}
            disabled={isFull}
          />
          <button
            id="add-player-btn"
            type="submit"
            className="btn-primary btn-add"
            disabled={isFull}
          >
            <UserPlus size={16} /> Add
          </button>
        </form>
        {error && <div className="error-message">{error}</div>}
      </div>

      {/* Staging List */}
      <div className="setup-section">
        <div className="staging-header">
          <label className="setup-label">
            <Star size={16} />
            Player Roster
          </label>
          <span className="player-count-badge">
            {setupPlayers.length} / {capacity}
          </span>
        </div>

        {setupPlayers.length === 0 ? (
          <div className="staging-empty">
            <p>No players added yet. Start adding players above.</p>
          </div>
        ) : (
          <div className="staging-list">
            {setupPlayers.map((player, idx) => (
              <div key={player.playerId} className="staging-player-card">
                <span className="staging-index">{idx + 1}</span>
                <span className="staging-name">{player.name}</span>
                <span className="staging-score-badge">{player.score}</span>
                <button
                  className="btn-remove"
                  onClick={() => handleRemovePlayer(player.playerId)}
                  title="Remove player"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generate Button */}
      <button
        id="generate-board-btn"
        className={`btn-generate ${canGenerate ? 'ready' : ''}`}
        onClick={handleGenerate}
        disabled={!canGenerate}
      >
        <Zap size={18} />
        {canGenerate
          ? 'Generate Board'
          : `Add ${capacity - setupPlayers.length} more player${capacity - setupPlayers.length !== 1 ? 's' : ''}`}
      </button>
    </div>
  );
}
