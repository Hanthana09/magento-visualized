import { NavLink, Route, Routes } from 'react-router-dom';
import { EavExplorer } from './EavExplorer';
import { PluginChainTool } from './Playground';

/** The Playground tab: one route per tool. */
export function PlaygroundShell() {
  return (
    <div className="playground">
      <nav className="pg-tools" aria-label="Playground tools">
        <NavLink to="/playground" end className={({ isActive }) => `pg-tool-link ${isActive ? 'current' : ''}`}>
          Plugin chain
        </NavLink>
        <NavLink to="/playground/eav" className={({ isActive }) => `pg-tool-link ${isActive ? 'current' : ''}`}>
          EAV explorer
        </NavLink>
      </nav>
      <Routes>
        <Route index element={<PluginChainTool />} />
        <Route path="eav" element={<EavExplorer />} />
      </Routes>
    </div>
  );
}
