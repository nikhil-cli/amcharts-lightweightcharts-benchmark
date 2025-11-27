import { useState } from 'react';
import TabLightFull from './tabs/TabLightFull';
import TabLightLoad from './tabs/TabLightLoad';
import TabAmChartsLoad from './tabs/TabAmChartsLoad';
import './App.css';

type Tab = 'light-full' | 'light-load' | 'amcharts-load';

const HELP_SEEN_KEY = 'chart-benchmark-help-seen';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('light-full');
  // Show help expanded for first-time users
  const hasSeenHelp = localStorage.getItem(HELP_SEEN_KEY) === 'true';
  const [helpExpanded, setHelpExpanded] = useState(!hasSeenHelp);

  return (
    <div className="app">
      <nav className="nav">
        <button
          className={activeTab === 'light-full' ? 'active' : ''}
          onClick={() => setActiveTab('light-full')}
        >
          Lightweight Charts – Full Features
        </button>
        <button
          className={activeTab === 'light-load' ? 'active' : ''}
          onClick={() => setActiveTab('light-load')}
        >
          Lightweight Charts – Load Test
        </button>
        <button
          className={activeTab === 'amcharts-load' ? 'active' : ''}
          onClick={() => setActiveTab('amcharts-load')}
        >
          amCharts – Load Test
        </button>
      </nav>
      <div 
        className={`help-note ${helpExpanded ? 'expanded' : ''}`}
        onClick={() => {
          const newExpanded = !helpExpanded;
          setHelpExpanded(newExpanded);
          // Mark as seen when user collapses it
          if (!newExpanded) {
            localStorage.setItem(HELP_SEEN_KEY, 'true');
          }
        }}
      >
        <div className="help-note-header">
          <strong>How to Use</strong>
          <span className="help-note-toggle">{helpExpanded ? '−' : '+'}</span>
        </div>
        {helpExpanded && (
          <div className="help-note-content">
            <p>This app compares <strong>Lightweight Charts</strong> vs <strong>amCharts</strong> performance.</p>
            <p><strong>Default comparison:</strong> 100 charts with indicators (Lightweight Charts) vs 50 charts without indicators (amCharts).</p>
            <ul>
              <li>Change chart count and observe FPS differences</li>
              <li>Check Chrome DevTools → Memory tab for heap usage</li>
              <li>Compare performance metrics between both libraries</li>
              <li>Play around with different chart counts (10-500)</li>
            </ul>
          </div>
        )}
      </div>
      <main className="main">
        {activeTab === 'light-full' && <TabLightFull key="light-full" />}
        {activeTab === 'light-load' && <TabLightLoad key="light-load" />}
        {activeTab === 'amcharts-load' && <TabAmChartsLoad key="amcharts-load" />}
      </main>
    </div>
  );
}

export default App;

