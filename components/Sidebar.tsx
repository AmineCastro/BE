
import React from 'react';
import { LayoutDashboard, Table, ClipboardCheck, TreePine, Warehouse, Settings, AlertCircle } from 'lucide-react';
import { ViewType } from '../types';

interface SidebarProps {
  currentView: ViewType;
  setView: (view: ViewType) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={20} /> },
    { id: 'pepinieres', label: 'État Pépinières', icon: <Warehouse size={20} /> },
    { id: 'enlevements', label: 'Suivi Stocks FP', icon: <ClipboardCheck size={20} /> },
    { id: 'table', label: 'Base de Données', icon: <Table size={20} /> },
  ];

  return (
    <aside className="w-64 bg-white text-slate-600 h-screen sticky top-0 flex flex-col border-r border-slate-100">
      <div className="p-8 flex items-center gap-3">
        <div className="bg-emerald-900 p-2 rounded-lg">
          <TreePine className="text-white" size={24} />
        </div>
        <div>
          <h1 className="font-extrabold text-xl tracking-tighter text-slate-900">SILVAPLAN</h1>
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Maroc Forest</span>
        </div>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-6">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewType)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold text-sm ${
              currentView === item.id 
                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200' 
                : 'hover:bg-slate-50 text-slate-500 hover:text-slate-900'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 space-y-4">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Statut Cloud</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
            <span className="text-xs font-bold text-slate-700">Supabase OK</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
