import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Trophy, Clock, Calendar, MapPin, ListOrdered, History, X } from 'lucide-react';
import { getTier } from '../utils/pyramidLogic';

export default function PyramidHistory() {
  const pyramidStandings = useSelector((state) => state.fixtures.pyramidStandings);
  const completedMatches = useSelector((state) => state.fixtures.completedMatches);
  const [activeTab, setActiveTab] = useState('ranks');

  // Sort standings by rank for the table
  const sortedStandings = [...pyramidStandings].sort((a, b) => a.rank - b.rank);

  // Reverse chronological order for match history
  const sortedMatches = [...completedMatches].reverse();

  const getRankClass = (rank) => {
    if (rank === 1) return 'rank-1';
    if (rank === 2) return 'rank-2';
    if (rank === 3) return 'rank-3';
    return 'rank-default';
  };

  const getResultLabel = (result) => {
    switch (result) {
      case 'CHALLENGER_WON': return 'Challenger Won';
      case 'DEFENDER_WON': return 'Defender Won';
      case 'REJECTED': return 'Rejected';
      default: return result;
    }
  };

  const getResultBadgeClass = (result) => {
    switch (result) {
      case 'CHALLENGER_WON': return 'challenger-won';
      case 'DEFENDER_WON': return 'defender-won';
      case 'REJECTED': return 'rejected';
      default: return '';
    }
  };

  const getResultIconClass = (result) => {
    switch (result) {
      case 'CHALLENGER_WON': return 'result-challenger-won';
      case 'DEFENDER_WON': return 'result-defender-won';
      case 'REJECTED': return 'result-rejected';
      default: return '';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const buildMatchNarrative = (match) => {
    if (match.result === 'CHALLENGER_WON') {
      return (
        <>
          Challenger <strong className="challenger-highlight">{match.challengerName}</strong>{' '}
          defeated Defender <strong className="defender-highlight">{match.defenderName}</strong>
        </>
      );
    }
    if (match.result === 'DEFENDER_WON') {
      return (
        <>
          Defender <strong className="defender-highlight">{match.defenderName}</strong>{' '}
          held off Challenger <strong className="challenger-highlight">{match.challengerName}</strong>
        </>
      );
    }
    return (
      <>
        Challenge from <strong className="challenger-highlight">{match.challengerName}</strong>{' '}
        to <strong className="defender-highlight">{match.defenderName}</strong> was rejected
      </>
    );
  };

  if (!pyramidStandings || pyramidStandings.length === 0) {
    return null;
  }

  return (
    <div className="history-container glass-panel">
      {/* Inner Tab Navigation */}
      <div className="history-tab-nav">
        <button
          className={`history-tab-btn ${activeTab === 'ranks' ? 'active' : ''}`}
          onClick={() => setActiveTab('ranks')}
        >
          <ListOrdered size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
          Current Ranks
        </button>
        <button
          className={`history-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
          Match History
          {completedMatches.length > 0 && (
            <span style={{
              marginLeft: 6,
              background: 'rgba(59,130,246,0.15)',
              color: '#60a5fa',
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.1rem 0.5rem',
              borderRadius: '100px',
              fontFamily: 'monospace',
            }}>
              {completedMatches.length}
            </span>
          )}
        </button>
      </div>

      {/* Section A: Current Ranks */}
      {activeTab === 'ranks' && (
        <div>
          <table className="ranks-table">
            <thead>
              <tr>
                <th style={{ width: '70px' }}>Rank</th>
                <th>Player</th>
                <th style={{ width: '80px' }}>Tier</th>
                <th style={{ width: '80px' }}>Score</th>
                <th style={{ width: '100px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedStandings.map((player) => (
                <tr key={player.id}>
                  <td>
                    <div className={`rank-number ${getRankClass(player.rank)}`}>
                      {player.rank}
                    </div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{player.name}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                    Tier {getTier(player.rank)}
                  </td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                    {player.score}
                  </td>
                  <td>
                    <div className={`status-indicator ${player.status}`} style={{ justifyContent: 'flex-start', borderTop: 'none', paddingTop: 0 }}>
                      <span className="status-dot"></span>
                      {player.status === 'available' ? 'Available' : 'In Match'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Section B: Match History */}
      {activeTab === 'history' && (
        <div>
          {sortedMatches.length === 0 ? (
            <div className="empty-history">
              <div className="empty-history-icon">📜</div>
              <p>No completed matches yet. Resolve some challenges to see history here.</p>
            </div>
          ) : (
            <div className="match-feed">
              {sortedMatches.map((match) => (
                <div key={match.id + '_' + match.resolvedAt} className="match-history-card">
                  {/* Result Icon */}
                  <div className={`match-result-icon ${getResultIconClass(match.result)}`}>
                    {match.result === 'REJECTED' ? (
                      <X size={18} />
                    ) : (
                      <Trophy size={18} />
                    )}
                  </div>

                  {/* Details */}
                  <div className="match-details">
                    <div className="match-summary">
                      {buildMatchNarrative(match)}
                    </div>
                    <div className="match-date-venue">
                      <span>
                        <Calendar size={11} />
                        {formatDate(match.date)}
                      </span>
                      <span>
                        <MapPin size={11} />
                        {match.venue}
                      </span>
                    </div>
                  </div>

                  {/* Result Badge */}
                  <span className={`result-badge ${getResultBadgeClass(match.result)}`}>
                    {getResultLabel(match.result)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
