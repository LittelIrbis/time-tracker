import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from '../features/navigation/Sidebar';
import { DashboardPage } from '../pages/DashboardPage';
import { StatisticsPage } from '../pages/StatisticsPage';
import { TasksPage } from '../pages/TasksPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { TagsPage } from '../pages/TagsPage';


function App() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <BrowserRouter>
      <div style={{ display: 'flex', height: '100vh', background: 'var(--color-bg-main)' }}>
        
        <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />

        {/* Убрали padding и overflow у main, так как теперь Layout управляет этим */}
        <main style={{ flex: 1, overflow: 'hidden' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/statistics" element={<StatisticsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/tags" element={<TagsPage />} />
          </Routes>
        </main>

      </div>
    </BrowserRouter>
  );
}

export default App;