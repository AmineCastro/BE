
import React, { useMemo, useState } from 'react';
import { AllocationRecord, StockPrevisionnel } from '../types';
import { STOCK_REAL_DATA } from '../data/stockData';
import { AlertTriangle, TrendingDown, Search, Filter, CheckCircle2, Factory, RotateCcw } from 'lucide-react';
import MultiSelect from './MultiSelect';

interface EnlevementsDashboardProps {
  data: AllocationRecord[];
}

const EnlevementsDashboard: React.FC<EnlevementsDashboardProps> = ({ data }) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    marcheFP: [] as string[],
    essence: [] as string[]
  });

  const filterOptions = useMemo(() => {
    return {
      marcheFP: Array.from(new Set(STOCK_REAL_DATA.map(s => s.marcheFP))).sort(),
      essence: Array.from(new Set(STOCK_REAL_DATA.map(s => s.essence))).sort(),
    };
  }, []);

  const nonRespectsSSP = useMemo(() => {
    return data.filter(d => 
      d.pepiniereSSP && 
      d.pepiniereEnlevementReel && 
      d.pepiniereSSP.trim().toUpperCase() !== d.pepiniereEnlevementReel.trim().toUpperCase()
    );
  }, [data]);

  const stockAnalyse = useMemo(() => {
    const consommations = new Map<string, number>();
    data.forEach(d => {
      if (d.marcheFP && d.essenceModifiee) {
        const key = `${d.marcheFP.trim().toUpperCase()}_${d.essenceModifiee.trim().toUpperCase()}`;
        consommations.set(key, (consommations.get(key) || 0) + d.nombrePlantsReel);
      }
    });

    return STOCK_REAL_DATA.map(s => {
      const key = `${s.marcheFP.trim().toUpperCase()}_${s.essence.trim().toUpperCase()}`;
      const consomme = consommations.get(key) || 0;
      const reste = s.quantiteInitiale - consomme;
      return { ...s, consomme, reste };
    }).filter(s => {
      const matchesMarche = filters.marcheFP.length === 0 || filters.marcheFP.includes(s.marcheFP);
      const matchesEssence = filters.essence.length === 0 || filters.essence.includes(s.essence);
      return matchesMarche && matchesEssence;
    });
  }, [data, filters]);

  const stockGrouped = useMemo((): Record<string, Array<StockPrevisionnel & { consomme: number; reste: number }>> => {
    const groups: Record<string, Array<StockPrevisionnel & { consomme: number; reste: number }>> = {};
    stockAnalyse.forEach(s => {
      if (!groups[s.marcheFP]) groups[s.marcheFP] = [];
      groups[s.marcheFP].push(s);
    });
    return groups;
  }, [stockAnalyse]);

  const resetFilters = () => setFilters({ marcheFP: [], essence: [] });

  return (
    <div className="space-y-10 pb-20">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">État des Enlèvements & Stocks</h2>
          <p className="text-slate-400 font-medium text-lg mt-2">Comparaison entre Marchés de Fourniture (FP) et Sorties Réelles.</p>
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${
            showFilters ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Filter size={16} />
          Filtres {(filters.marcheFP.length + filters.essence.length) > 0 && `(${filters.marcheFP.length + filters.essence.length})`}
        </button>
      </header>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-6 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
            <MultiSelect label="Marchés de Fourniture (FP)" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />
            <div className="flex items-end gap-2">
              <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
              <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0" title="Réinitialiser">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {nonRespectsSSP.length > 0 && (
        <section className="bg-white rounded-[2rem] border border-red-100 shadow-xl overflow-hidden">
          <div className="p-6 bg-red-50 flex items-center justify-between border-b border-red-100">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle size={20} />
              <h3 className="font-black uppercase italic tracking-tight">Anomalies de provenance (SSP)</h3>
            </div>
            <span className="bg-red-600 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase">{nonRespectsSSP.length} Anomalies détectées</span>
          </div>
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="sticky top-0 bg-white border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-black text-slate-400 uppercase">Marché Plantation</th>
                  <th className="px-6 py-3 font-black text-slate-400 uppercase">Périmètre</th>
                  <th className="px-6 py-3 font-black text-slate-400 uppercase">SSP Prévue</th>
                  <th className="px-6 py-3 font-black text-red-500 uppercase">Récupéré chez</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {nonRespectsSSP.map(d => (
                  <tr key={d.id} className="hover:bg-red-50/30">
                    <td className="px-6 py-3 font-bold">{d.marchePlantation}</td>
                    <td className="px-6 py-3 text-slate-500">{d.perimetre}</td>
                    <td className="px-6 py-3 bg-slate-50 font-bold italic">{d.pepiniereSSP}</td>
                    <td className="px-6 py-3 font-black text-red-700">{d.pepiniereEnlevementReel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(Object.entries(stockGrouped) as [string, Array<StockPrevisionnel & { consomme: number; reste: number }>][]).map(([marche, essences]) => (
          <div key={marche} className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-lg transition-all">
            <div className="p-6 bg-slate-900 text-white">
              <div className="flex items-center gap-2 text-emerald-400 mb-1">
                <Factory size={14} />
                <span className="text-[9px] font-black uppercase tracking-widest">Marché de Fourniture</span>
              </div>
              <h3 className="text-lg font-black italic uppercase tracking-tighter leading-tight">{marche}</h3>
            </div>
            <div className="p-6 space-y-6 flex-1">
              {essences.map((e, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between items-end">
                    <p className="text-[11px] font-black text-slate-700 uppercase">{e.essence}</p>
                    <div className="text-right">
                      <p className="text-[9px] font-bold text-slate-400 uppercase">Reste</p>
                      <p className={`text-sm font-black ${e.reste < 0 ? 'text-red-500' : 'text-emerald-600'}`}>{e.reste.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-1000 ${e.reste < 0 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (e.consomme / e.quantiteInitiale) * 100)}%` }}></div>
                  </div>
                  <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                    <span>Sorti: {e.consomme.toLocaleString()}</span>
                    <span>Init: {e.quantiteInitiale.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-emerald-950 p-10 rounded-[3rem] text-white flex flex-col md:flex-row justify-between items-center gap-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/20 blur-[120px] -mr-32 -mt-32"></div>
        <div className="relative z-10 max-w-lg">
          <CheckCircle2 size={48} className="text-emerald-400 mb-6" />
          <h3 className="text-3xl font-black italic uppercase tracking-tighter leading-none mb-4">Vision Globale des Stocks</h3>
          <p className="text-emerald-100/60 font-medium text-sm leading-relaxed">Le système compare automatiquement les prévisions de vos PDF avec les saisies réelles.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 relative z-10">
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-md">
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Total Prévisionnel</p>
            <p className="text-2xl font-black">{STOCK_REAL_DATA.reduce((a,b) => a + b.quantiteInitiale, 0).toLocaleString()}</p>
          </div>
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-md">
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Enlevé à date</p>
            <p className="text-2xl font-black">{data.reduce((a,b) => a + b.nombrePlantsReel, 0).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnlevementsDashboard;
