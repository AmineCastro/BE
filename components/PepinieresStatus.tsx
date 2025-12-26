
import React, { useMemo, useState, useEffect } from 'react';
import { AllocationRecord } from '../types';
import { Warehouse, ArrowUpRight, Clock, MapPin, Inbox, Filter, RotateCcw } from 'lucide-react';
import MultiSelect from './MultiSelect';

interface PepinieresStatusProps {
  data: AllocationRecord[];
}

interface PepiniereStats {
  nom: string;
  totalPrevu: number;
  totalReel: number;
  totalReserve: number;
  marches: Set<string>;
  essences: Set<string>;
  draenf: string;
  dpanef: string;
}

const PepinieresStatus: React.FC<PepinieresStatusProps> = ({ data }) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    draenf: [] as string[],
    dpanef: [] as string[],
    essence: [] as string[],
    marche: [] as string[]
  });

  const filterOptions = useMemo(() => {
    const draenfOptions = Array.from(new Set(data.map(d => d.draenf).filter(Boolean))).sort();
    
    const dataForDpanef = filters.draenf.length > 0
      ? data.filter(d => filters.draenf.includes(d.draenf))
      : data;

    return {
      draenf: draenfOptions,
      dpanef: Array.from(new Set(dataForDpanef.map(d => d.dpanef).filter(Boolean))).sort(),
      essence: Array.from(new Set(data.map(d => d.essenceModifiee).filter(Boolean))).sort(),
      marche: Array.from(new Set(data.map(d => d.marchePlantation).filter(Boolean))).sort(),
    };
  }, [data, filters.draenf]);

  // Nettoyage automatique des DPANEF orphelines
  useEffect(() => {
    if (filters.dpanef.length > 0) {
      const validDpanefs = new Set(filterOptions.dpanef);
      const cleaned = filters.dpanef.filter(d => validDpanefs.has(d));
      if (cleaned.length !== filters.dpanef.length) {
        setFilters(prev => ({ ...prev, dpanef: cleaned }));
      }
    }
  }, [filters.draenf, filterOptions.dpanef]);

  const filteredRawData = data.filter(item => {
    const matchesDraenf = filters.draenf.length === 0 || filters.draenf.includes(item.draenf);
    const matchesDpanef = filters.dpanef.length === 0 || filters.dpanef.includes(item.dpanef);
    const matchesEssence = filters.essence.length === 0 || filters.essence.includes(item.essenceModifiee);
    const matchesMarche = filters.marche.length === 0 || filters.marche.includes(item.marchePlantation);
    return matchesDraenf && matchesDpanef && matchesEssence && matchesMarche;
  });

  const stats = useMemo(() => {
    const map = new Map<string, PepiniereStats>();
    filteredRawData.forEach(d => {
      const pepi = d.pepiniereSSP || 'NON SPÉCIFIÉ';
      if (!map.has(pepi)) {
        map.set(pepi, {
          nom: pepi,
          totalPrevu: 0,
          totalReel: 0,
          totalReserve: 0,
          marches: new Set(),
          essences: new Set(),
          draenf: d.draenf,
          dpanef: d.dpanef
        });
      }
      const s = map.get(pepi)!;
      s.totalPrevu += d.nombreAjuste;
      s.totalReel += d.nombrePlantsReel;
      if (d.marchePlantation) s.marches.add(d.marchePlantation);
      if (d.essenceModifiee) s.essences.add(d.essenceModifiee);
    });

    return Array.from(map.values()).map(s => ({
      ...s,
      totalReserve: Math.max(0, s.totalPrevu - s.totalReel)
    })).sort((a, b) => b.totalReserve - a.totalReserve);
  }, [filteredRawData]);

  const totalGlobalReserve = stats.reduce((acc, curr) => acc + curr.totalReserve, 0);
  const resetFilters = () => setFilters({ draenf: [], dpanef: [], essence: [], marche: [] });

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">État des Pépinières (SSP)</h2>
          <p className="text-slate-400 font-medium text-lg mt-2 italic">Suivi des réservations et des reliquats par pépinière source.</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${
              showFilters ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Filter size={16} />
            Filtres {(filters.draenf.length + filters.dpanef.length + filters.essence.length + filters.marche.length) > 0 && `(${filters.draenf.length + filters.dpanef.length + filters.essence.length + filters.marche.length})`}
          </button>
          <div className="bg-amber-500 text-white px-8 py-4 rounded-[2rem] shadow-xl shadow-amber-200 flex items-center gap-4">
            <Clock size={24} className="animate-pulse" />
            <div className="text-right">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80">Stock Global Courant</p>
              <p className="text-2xl font-black leading-none">{totalGlobalReserve.toLocaleString()}</p>
            </div>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-xl space-y-6 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <MultiSelect label="Régions (DRANEF)" options={filterOptions.draenf} selected={filters.draenf} onChange={v => setFilters({...filters, draenf: v})} />
            <MultiSelect 
              label="Provinces (DPANEF)" 
              options={filterOptions.dpanef} 
              selected={filters.dpanef} 
              onChange={v => setFilters({...filters, dpanef: v})} 
              placeholder={filters.draenf.length > 0 ? "Filtré" : "Tous"}
            />
            <MultiSelect label="Marché Plantation" options={filterOptions.marche} selected={filters.marche} onChange={v => setFilters({...filters, marche: v})} />
            <div className="flex items-end gap-2">
              <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
              <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0" title="Réinitialiser">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {stats.map((p, idx) => {
          const taux = p.totalPrevu > 0 ? (p.totalReel / p.totalPrevu) * 100 : 0;
          const isFull = taux >= 100;
          return (
            <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col hover:shadow-2xl transition-all duration-500 group relative">
              {isFull && (
                <div className="absolute top-4 right-4 z-10">
                  <div className="bg-emerald-500 text-white p-2 rounded-full shadow-lg"><ArrowUpRight size={16} /></div>
                </div>
              )}
              <div className="p-8 bg-slate-50/50 border-b border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-white rounded-2xl shadow-sm text-slate-900"><Warehouse size={24} /></div>
                  <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${isFull ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {isFull ? 'Vidage Complet' : `${taux.toFixed(1)}% Récupéré`}
                  </div>
                </div>
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tight mb-1">{p.nom}</h3>
                <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest">
                  <MapPin size={12} />
                  {p.draenf} - Affecté à {p.marches.size} Marchés
                </div>
              </div>
              <div className="p-8 space-y-6 flex-1">
                <div className="space-y-4">
                  <div className="bg-slate-900 text-white p-6 rounded-3xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><Inbox size={48} /></div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Stock Courant</p>
                    <p className="text-3xl font-black tabular-nums tracking-tighter text-amber-400">{p.totalReserve.toLocaleString()}</p>
                    <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">Plants bloqués en pépinière</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Stock Initial</p>
                      <p className="text-sm font-black text-slate-900 tabular-nums">{p.totalPrevu.toLocaleString()}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Déjà Sortis</p>
                      <p className="text-sm font-black text-emerald-600 tabular-nums">{p.totalReel.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ratio de Livraison</span>
                    <span className="text-xs font-black text-slate-900">{taux.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5">
                    <div className={`h-full rounded-full transition-all duration-1000 ease-out ${isFull ? 'bg-emerald-500' : 'bg-slate-900'}`} style={{ width: `${Math.min(100, taux)}%` }}></div>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Répartition par Essence</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(p.essences).map((e, i) => (
                      <span key={i} className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-bold text-slate-600">{e}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-8 py-4 bg-slate-900 text-white flex justify-between items-center group-hover:bg-black transition-colors">
                <span className="text-[9px] font-black uppercase tracking-widest">Suivi détaillé pépinière</span>
                <div className="flex items-center gap-1 text-amber-400 text-[10px] font-bold uppercase"><span>Reliquat</span><ArrowUpRight size={14} /></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PepinieresStatus;
