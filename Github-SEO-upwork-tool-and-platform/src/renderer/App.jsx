import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Sidebar    from './components/Sidebar.jsx';
import Dashboard  from './pages/Dashboard.jsx';
import UpworkJobs from './pages/UpworkJobs.jsx';
import Logs       from './pages/Logs.jsx';
import Settings   from './pages/Settings.jsx';

export default function App() {
  return (
    <HashRouter>
      <div className="h-screen w-screen overflow-hidden flex bg-neutral-950 text-neutral-100">
        <Sidebar />
        <main className="flex-1 h-full overflow-hidden">
          <div className="h-full w-full overflow-auto">
            <Routes>
              <Route path="/"         element={<Dashboard />}  />
              <Route path="/upwork"   element={<UpworkJobs />} />
              <Route path="/logs"     element={<Logs />}       />
              <Route path="/settings" element={<Settings />}   />
            </Routes>
          </div>
        </main>
      </div>
    </HashRouter>
  );
}
