import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { Sidebar } from '../features/navigation/Sidebar';
import { DashboardPage } from '../pages/DashboardPage';
import { StatisticsPage } from '../pages/StatisticsPage';
import { RecordsPage } from '../pages/RecordsPage';
import { TasksPage } from '../pages/TasksPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { TagsPage } from '../pages/TagsPage';
import { SettingsPage } from '../pages/SettingsPage';

import { TimerProvider } from '../features/timer/TimerContext';


function App() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
     <TimerProvider>
      <BrowserRouter>
        <div style={{ display: 'flex', height: '100vh', background: 'var(--color-bg-main)' }}>
          
          <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />

          <main style={{ flex: 1, overflow: 'hidden' }}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/statistics" element={<StatisticsPage />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/tags" element={<TagsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </main>

        </div>
      </BrowserRouter>
    </TimerProvider>
  );
}

export default App;
