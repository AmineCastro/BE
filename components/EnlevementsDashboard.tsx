
import React, { useMemo, useState } from 'react';
import { AllocationRecord, StockPrevisionnel } from '../types';
import { STOCK_REAL_DATA } from '../data/stockData';
import { AlertTriangle, TrendingDown, Search, Filter, CheckCircle2, Factory, RotateCcw, Warehouse, Truck, BarChart3 } from 'lucide-react';
import MultiSelect from './MultiSelect';

interface EnlevementsDashboardProps {
  data: AllocationRecord[];
}

const EnlevementsDashboard: React.FC<EnlevementsDashboardProps> = ({ data }) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    pepiniereReelle: [] as string[],
    marcheFP: [] as string[],
    essence: [] as string[]
  });

  const normalize = (s: string) => (s || '').trim().toUpperCase();

  const filterOptions = useMemo(() => {
    return {
      pepiniereReelle: Array.from(new Set(data.map(d => normalize(d.pepiniereEnlevementReel)).filter(Boolean))).sort(),
      marcheFP: Array.from(new Set(STOCK_REAL_DATA.map(s => normalize(s.marcheFP)))).sort(),
      essence: Array.from(new Set(STOCK_REAL_DATA.map(s => normalize(s.essence)))).sort(),
    };
  }, [data]);

  const stockAnalyse = useMemo(() => {
    const consommations = new Map<string, number>();
    
    data.forEach(d => {
      if (d.marcheFP && d.essenceModifiee) {
        const key = `${normalize(d.marcheFP)}_${normalize(d.essenceModifiee)}`;
        consommations.set(key, (consommations.get(key) || 0) + (Number(d.nombrePlantsReel) || 0));
      }
    });

    return STOCK_REAL_DATA.map(s => {
      const mKey = normalize(s.marcheFP);
      const eKey = normalize(s.essence);
      const consomme = consommations.get(`${mKey}_${eKey}`) || 0;
      const reste = s.quantiteInitiale - consomme;
      const taux = s.quantiteInitiale > 0 ? (consomme / s.quantiteInitiale) * 100 : 0;

      return { ...s, consomme, reste, taux };
    }).filter(s => {
      const matchesMarche = filters.marcheFP.length === 0 || filters.marcheFP.includes(normalize(s.marcheFP));
      const matchesEssence = filters.essence.length === 0 || filters.essence.includes(normalize(s.essence));
      return matchesMarche && matchesEssence;
    });
  }, [data, filters]);

  const pepiRealAnalysis = useMemo(() => {
    const map = new Map<string, any>();
    
    data.forEach(d => {
      if (!d.pepiniereEnlevementReel) return;
      const p = normalize(d.pepiniereEnlevementReel);
      if (!map.has(p)) {
        map.set(p, { nom: p, totalSorti: 0, essences: new Map() });
      }
      const pData = map.get(p);
      pData.totalSorti += (Number(d.nombrePlantsReel) || 0);
      
      const ess = normalize(d.essenceModifiee);
      pData.essences.set(ess, (pData.essences.get(ess) || 0) + (Number(d.nombrePlantsReel) || 0));
    });

    return Array.from(map.values())
      .filter(p => filters.pepiniereReelle.length === 0 || filters.pepiniereReelle.includes(p.nom))
      .sort((a, b) => b.totalSorti - a.totalSorti);
  }, [data, filters.pepiniereReelle]);

  const resetFilters = () => setFilters({ pepiniereReelle: [], marcheFP: [], essence: [] });

  return (
    <div className="space-y-10 pb-20">
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div className="flex gap-4 items-center">
          <div className="p-4 bg-slate-900 text-white rounded-[1.5rem] shadow-xl">
             <Truck size={32} />
          </div>
          <div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Analyse des Enlèvements Réels</h2>
            <p className="text-slate-400 font-medium text-lg mt-2 italic">Suivi des sorties physiques déclarées en pépinière.</p>
          </div>
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${
            showFilters ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Filter size={16} />
          Filtres {(filters.marcheFP.length + filters.essence.length + filters.pepiniereReelle.length) > 0 && `(${filters.marcheFP.length + filters.essence.length + filters.pepiniereReelle.length})`}
        </button>
      </header>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-6 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <MultiSelect label="Pépinières de Sortie (Déclarées)" options={filterOptions.pepiniereReelle} selected={filters.pepiniereReelle} onChange={v => setFilters({...filters, pepiniereReelle: v})} />
            <MultiSelect label="Marchés de Fourniture (FP)" options={filterOptions.marcheFP} selected={filters.marcheFP} onChange={v => setFilters({...filters, marcheFP: v})} />
            <div className="flex items-end gap-2">
              <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
              <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Résumé par Pépinière Réelle */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {pepiRealAnalysis.map((pepi, idx) => (
          <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-2xl transition-all duration-500">
            <div className="p-8 bg-slate-50/50 border-b border-slate-100">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-white rounded-2xl shadow-sm text-slate-900"><Warehouse size={24} /></div>
                <div className="text-right">
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Sortie Réelle (N)</p>
                   <p className="text-2xl font-black text-slate-900 leading-none">{pepi.totalSorti.toLocaleString()}</p>
                </div>
              </div>
              <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight">{pepi.nom}</h3>
            </div>
            <div className="p-8 space-y-3 flex-1">
               {Array.from(pepi.essences.entries()).map(([ess, vol]: [string, any], eIdx) => (
                 <div key={eIdx} className="flex items-center justify-between p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-600">{ess}</span>
                    <span className="text-sm font-black text-slate-900 tabular-nums">{vol.toLocaleString()}</span>
                 </div>
               ))}
            </div>
          </div>
        ))}
      </section>

      {/* Comparaison détaillée avec Stocks FP */}
      <div className="space-y-6">
        <div className="flex items-center gap-3">
           <Factory className="text-slate-400" size={20} />
           <h3 className="text-lg font-black uppercase italic text-slate-900">Consommation des Marchés FP</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stockAnalyse.map((s, idx) => {
            const isCritical = s.reste < s.quantiteInitiale * 0.1;
            return (
              <div key={idx} className={`bg-white p-6 rounded-[2rem] border transition-all ${isCritical ? 'border-red-200' : 'border-slate-100'}`}>
                <h4 className="text-[11px] font-black text-slate-900 uppercase truncate mb-1">{s.marcheFP}</h4>
                <p className="text-[10px] font-bold text-slate-400 mb-6">{s.essence}</p>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-end">
                    <div className="text-left">
                       <p className="text-[8px] font-black text-slate-400 uppercase">Reste théorique</p>
                       <p className={`text-xl font-black tabular-nums ${isCritical ? 'text-red-600' : 'text-slate-900'}`}>{s.reste.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-[8px] font-black text-slate-400 uppercase">Sorties</p>
                       <p className="text-xs font-black text-slate-600">{s.taux.toFixed(1)}%</p>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-700 ${isCritical ? 'bg-red-500' : 'bg-slate-900'}`} 
                      style={{ width: `${Math.min(100, s.taux)}%` }} 
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EnlevementsDashboard;
