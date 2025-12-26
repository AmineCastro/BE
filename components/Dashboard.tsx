
import React from 'react';
import { AllocationRecord, ProgramGroup } from '../types';
import { 
  TreePine, 
  Target, 
  Layers,
  LayoutGrid,
  Maximize2,
  Database
} from 'lucide-react';

interface DashboardProps {
  data: AllocationRecord[];
  activeGroup: ProgramGroup;
}

const Dashboard: React.FC<DashboardProps> = ({ data, activeGroup }) => {
  // Calculs simplifiés
  const totalPrevu = data.reduce((acc, curr) => acc + curr.nombreAjuste, 0);
  const totalReel = data.reduce((acc, curr) => acc + curr.nombrePlantsReel, 0);
  const tauxExecution = totalPrevu > 0 ? (totalReel / totalPrevu) * 100 : 0;

  return (
    <div className="flex flex-col items-center justify-center min-h-[75vh] animate-in fade-in duration-1000">
      
      {/* Container Central Zen */}
      <div className="max-w-3xl w-full text-center space-y-12">
        
        {/* Header Minimaliste */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-3 px-4 py-2 bg-slate-50 border border-slate-100 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            <Database size={12} />
            Système Silvaplan • {activeGroup}
          </div>
          <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
            Tableau <span className="text-slate-200">Vide</span>
          </h2>
          <p className="text-slate-400 font-medium text-lg italic max-w-lg mx-auto">
            La console d'analyse est prête. En attente d'agrégation de données ou de sélection de paramètres spécifiques.
          </p>
        </div>

        {/* Grille de KPIs Ultra-Clean */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-1 px-4">
          <div className="p-10 border-r border-slate-100">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">Plants Affectés</p>
            <h3 className="text-3xl font-black text-slate-900 tabular-nums">{totalPrevu.toLocaleString()}</h3>
          </div>
          <div className="p-10 border-r border-slate-100">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">Réalisation</p>
            <h3 className="text-3xl font-black text-slate-900 tabular-nums">{totalReel.toLocaleString()}</h3>
          </div>
          <div className="p-10">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2">Exécution</p>
            <h3 className="text-3xl font-black text-emerald-500 tabular-nums">{tauxExecution.toFixed(1)}%</h3>
          </div>
        </div>

        {/* Bouton d'Action Minimaliste */}
        <div className="pt-8">
           <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full border border-slate-100 flex items-center justify-center text-slate-200 animate-pulse">
                 <Maximize2 size={24} />
              </div>
              <span className="text-[11px] font-black text-slate-300 uppercase tracking-[0.3em]">Prêt pour l'importation</span>
           </div>
        </div>

      </div>

      {/* Décoration de fond très subtile */}
      <div className="fixed bottom-0 right-0 p-12 opacity-[0.02] pointer-events-none">
         <TreePine size={400} />
      </div>
    </div>
  );
};

export default Dashboard;
