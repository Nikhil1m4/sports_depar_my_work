import React, { useState } from 'react';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { store } from './store/store';
import { resetBoard } from './store/slices/fixtureSlice';
import SetupScreen from './components/SetupScreen';
import PyramidBoard from './components/PyramidBoard';
import PyramidAdmin from './components/PyramidAdmin';
import PyramidHistory from './components/PyramidHistory';
import { RotateCcw, Swords, ShieldAlert, History } from 'lucide-react';
import './App.css';

function AppContent() {
  const dispatch = useDispatch();
  const phase = useSelector((state) => state.fixtures.phase);
  const pendingCount = useSelector((state) => state.fixtures.pendingChallenges.length);
  const [activeTab, setActiveTab] = useState('board');

  const handleReset = () => {
    dispatch(resetBoard());
    setActiveTab('board');
  };

  return (
    <div className="app-layout">
      <header className="app-header">
        <h1>Pyramid Engine</h1>
        <p>
          {phase === 'setup'
            ? 'Configure your board and add players'
            : 'Interactive tournament management'}
        </p>
        {phase === 'board' && (
          <div className="header-actions">
            <button className="btn-reset" onClick={handleReset}>
              <RotateCcw size={16} /> Reset Board
            </button>
          </div>
        )}
      </header>

      <main className="main-content">
        {phase === 'setup' ? (
          <SetupScreen />
        ) : (
          <>
            {/* Tab Navigation */}
            <nav className="tab-nav" role="tablist" aria-label="Pyramid views">
              <button
                className={`tab-btn ${activeTab === 'board' ? 'active' : ''}`}
                onClick={() => setActiveTab('board')}
                role="tab"
                aria-selected={activeTab === 'board'}
                id="tab-board"
              >
                <Swords size={16} /> Board
              </button>
              <button
                className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin')}
                role="tab"
                aria-selected={activeTab === 'admin'}
                id="tab-admin"
              >
                <ShieldAlert size={16} /> Admin
                {pendingCount > 0 && (
                  <span className="tab-badge">{pendingCount}</span>
                )}
              </button>
              <button
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
                role="tab"
                aria-selected={activeTab === 'history'}
                id="tab-history"
              >
                <History size={16} /> History
              </button>
            </nav>

            {/* Tab Content */}
            {activeTab === 'board' && <PyramidBoard />}
            {activeTab === 'admin' && <PyramidAdmin />}
            {activeTab === 'history' && <PyramidHistory />}
          </>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
