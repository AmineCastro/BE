
import React from 'react';
import { LayoutDashboard, Table, ClipboardCheck, TreePine, Warehouse, Grid3X3, ChevronLeft, ChevronRight, Truck } from 'lucide-react';
import { ViewType } from '../types';

interface SidebarProps {
  currentView: ViewType;
  setView: (view: ViewType) => void;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, isCollapsed, setIsCollapsed }) => {
  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={20} /> },
    { id: 'pivot', label: 'Analyse Pivot (TCD)', icon: <Grid3X3 size={20} /> },
    { id: 'pepinieres', label: 'État Pépinières (SSP)', icon: <Warehouse size={20} /> },
    { id: 'enlevements', label: 'Enlèvements Réels', icon: <Truck size={20} /> },
    { id: 'table', label: 'Base de Données', icon: <Table size={20} /> },
  ];

  return (
    <aside 
      className={`bg-white text-slate-600 h-screen sticky top-0 flex flex-col border-r border-slate-100 transition-all duration-300 ease-in-out z-50 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className={`p-6 flex items-center gap-3 overflow-hidden ${isCollapsed ? 'justify-center' : ''}`}>
        <div className="bg-emerald-900 p-2 rounded-lg shrink-0">
          <TreePine className="text-white" size={24} />
        </div>
        {!isCollapsed && (
          <div className="animate-in fade-in duration-500">
            <h1 className="font-extrabold text-xl tracking-tighter text-slate-900">SILVAPLAN</h1>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Maroc Forest</span>
          </div>
        )}
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-6">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewType)}
            title={isCollapsed ? item.label : undefined}
            className={`w-full flex items-center rounded-xl transition-all font-semibold text-sm h-12 ${
              isCollapsed ? 'justify-center px-0' : 'gap-3 px-4'
            } ${
              currentView === item.id 
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                : 'hover:bg-slate-50 text-slate-500 hover:text-slate-900'
            }`}
          >
            <span className="shrink-0">{item.icon}</span>
            {!isCollapsed && <span className="truncate animate-in slide-in-from-left-2 duration-300">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="p-4 space-y-4">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-center p-3 bg-slate-50 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-slate-100"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
