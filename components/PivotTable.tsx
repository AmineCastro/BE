
import React, { useState, useMemo, useEffect } from 'react';
import { AllocationRecord } from '../types';
import { Grid3X3, FileSpreadsheet, Settings2, BarChart2, Layers, Filter, RotateCcw } from 'lucide-react';
import * as XLSX from 'https://esm.sh/xlsx@0.18.5';
import MultiSelect from './MultiSelect';

interface PivotTableProps {
  data: AllocationRecord[];
}

type DimensionKey = keyof AllocationRecord;

const DIMENSIONS: { key: DimensionKey; label: string }[] = [
  { key: 'draenf', label: 'Région (DRANEF)' },
  { key: 'dpanef', label: 'Province (DPANEF)' },
  { key: 'perimetre', label: 'Périmètre' },
  { key: 'essenceModifiee', label: 'Essence' },
  { key: 'pepiniereSSP', label: 'Pépinière SSP' },
  { key: 'pepiniereEnlevementReel', label: 'Pépi Réel' },
  { key: 'dateEnlevement', label: 'Heure Enlèv.' },
  { key: 'emetteurBE', label: 'DRANEF bénéficiaire' },
  { key: 'type', label: 'Type d\'opération' },
  { key: 'programme', label: 'Programme' },
  { key: 'etatFinale', label: 'État Final' },
  { key: 'marchePlantation', label: 'Marché Plantation' },
];

const METRICS = [
  { key: 'nombreAjuste', label: 'Nb Plants Prévus' },
  { key: 'nombrePlantsReel', label: 'Nb Plants Réels (N)' },
  { key: 'supConcernee', label: 'Superficie (Ha)' },
];

const DRANEF_THEMES: Record<string, { bg: string; border: string; text: string; lightBg: string }> = {
  'MOYEN ATLAS': { bg: 'bg-emerald-50/40', border: 'border-l-emerald-500', text: 'text-emerald-900', lightBg: 'bg-emerald-500/10' },
  'NORD-OUEST': { bg: 'bg-blue-50/40', border: 'border-l-blue-500', text: 'text-blue-900', lightBg: 'bg-blue-500/10' },
  'SUD-OUEST': { bg: 'bg-amber-50/40', border: 'border-l-amber-500', text: 'text-amber-900', lightBg: 'bg-amber-500/10' },
  'ORIENTAL': { bg: 'bg-orange-50/40', border: 'border-l-orange-500', text: 'text-orange-900', lightBg: 'bg-orange-500/10' },
  'RIF': { bg: 'bg-teal-50/40', border: 'border-l-teal-500', text: 'text-teal-900', lightBg: 'bg-teal-500/10' },
  'ATLAS SAHARIEN': { bg: 'bg-rose-50/40', border: 'border-l-rose-500', text: 'text-rose-900', lightBg: 'bg-rose-500/10' },
};

const PivotTable: React.FC<PivotTableProps> = ({ data }) => {
  const [selectedRows, setSelectedRows] = useState<DimensionKey[]>(['draenf', 'dpanef', 'perimetre']);
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(['nombreAjuste', 'nombrePlantsReel']);
  
  const [filters, setFilters] = useState({
    programme: [] as string[],
    type: [] as string[],
    etatFinale: [] as string[],
    draenf: [] as string[],
    dpanef: [] as string[],
    essenceModifiee: [] as string[]
  });

  // Normalisation utilitaire pour le regroupement
  const normalize = (val: any) => String(val || 'INCONNU').trim().toUpperCase();

  const filterOptions = useMemo(() => {
    const draenfOptions = Array.from(new Set(data.map(d => normalize(d.draenf)))).sort();
    
    const dataForDpanef = filters.draenf.length > 0 
      ? data.filter(d => filters.draenf.includes(normalize(d.draenf)))
      : data;

    return {
      programme: Array.from(new Set(data.map(d => normalize(d.programme)))).sort(),
      type: Array.from(new Set(data.map(d => normalize(d.type)))).sort(),
      etatFinale: Array.from(new Set(data.map(d => normalize(d.etatFinale)))).sort(),
      draenf: draenfOptions,
      dpanef: Array.from(new Set(dataForDpanef.map(d => normalize(d.dpanef)))).sort(),
      essenceModifiee: Array.from(new Set(data.map(d => normalize(d.essenceModifiee)))).sort(),
    };
  }, [data, filters.draenf]);

  useEffect(() => {
    if (filters.dpanef.length > 0) {
      const valid = new Set(filterOptions.dpanef);
      const cleaned = filters.dpanef.filter(d => valid.has(d));
      if (cleaned.length !== filters.dpanef.length) {
        setFilters(prev => ({ ...prev, dpanef: cleaned }));
      }
    }
  }, [filters.draenf, filterOptions.dpanef]);

  const filteredInputData = useMemo(() => {
    return data.filter(item => {
      const matchesProg = filters.programme.length === 0 || filters.programme.includes(normalize(item.programme));
      const matchesType = filters.type.length === 0 || filters.type.includes(normalize(item.type));
      const matchesEtat = filters.etatFinale.length === 0 || filters.etatFinale.includes(normalize(item.etatFinale));
      const matchesDraenf = filters.draenf.length === 0 || filters.draenf.includes(normalize(item.draenf));
      const matchesDpanef = filters.dpanef.length === 0 || filters.dpanef.includes(normalize(item.dpanef));
      const matchesEssence = filters.essenceModifiee.length === 0 || filters.essenceModifiee.includes(normalize(item.essenceModifiee));
      return matchesProg && matchesType && matchesEtat && matchesDraenf && matchesDpanef && matchesEssence;
    });
  }, [data, filters]);

  const pivotData = useMemo(() => {
    if (selectedRows.length === 0) return [];

    const grouped: Record<string, any> = {};

    filteredInputData.forEach(item => {
      // On unifie ici en convertissant systématiquement en Majuscules + Trim
      const keys = selectedRows.map(dim => normalize(item[dim]));
      const compositeKey = keys.join(' | ');

      if (!grouped[compositeKey]) {
        grouped[compositeKey] = {
          _keys: keys,
          nombreAjuste: 0,
          nombrePlantsReel: 0,
          supConcernee: 0,
        };
      }

      grouped[compositeKey].nombreAjuste += Number(item.nombreAjuste) || 0;
      grouped[compositeKey].nombrePlantsReel += Number(item.nombrePlantsReel) || 0;
      grouped[compositeKey].supConcernee += Number(item.supConcernee) || 0;
    });

    return Object.values(grouped).sort((a, b) => {
      for (let i = 0; i < a._keys.length; i++) {
        if (a._keys[i] < b._keys[i]) return -1;
        if (a._keys[i] > b._keys[i]) return 1;
      }
      return 0;
    });
  }, [filteredInputData, selectedRows]);

  const rowSpans = useMemo(() => {
    const spans: number[][] = Array.from({ length: pivotData.length }, () => 
      Array(selectedRows.length).fill(1)
    );
    
    for (let col = 0; col < selectedRows.length; col++) {
      let startRow = 0;
      for (let row = 1; row < pivotData.length; row++) {
        let parentsSame = true;
        for (let p = 0; p < col; p++) {
          if (pivotData[row]._keys[p] !== pivotData[startRow]._keys[p]) {
            parentsSame = false;
            break;
          }
        }
        
        if (parentsSame && pivotData[row]._keys[col] === pivotData[startRow]._keys[col]) {
          spans[startRow][col]++;
          spans[row][col] = 0;
        } else {
          startRow = row;
        }
      }
    }
    return spans;
  }, [pivotData, selectedRows]);

  const totals = useMemo(() => {
    return pivotData.reduce((acc, curr) => ({
      nombreAjuste: acc.nombreAjuste + curr.nombreAjuste,
      nombrePlantsReel: acc.nombrePlantsReel + curr.nombrePlantsReel,
      supConcernee: acc.supConcernee + curr.supConcernee,
    }), { nombreAjuste: 0, nombrePlantsReel: 0, supConcernee: 0 });
  }, [pivotData]);

  const toggleDimension = (key: DimensionKey) => {
    setSelectedRows(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const toggleMetric = (key: string) => {
    setSelectedMetrics(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const resetFilters = () => setFilters({ 
    programme: [], 
    type: [], 
    etatFinale: [], 
    draenf: [], 
    dpanef: [],
    essenceModifiee: [] 
  });

  const exportToExcel = () => {
    const exportRows = pivotData.map(row => {
      const obj: any = {};
      selectedRows.forEach((dim, idx) => {
        const dimLabel = DIMENSIONS.find(d => d.key === dim)?.label || dim;
        obj[dimLabel] = row._keys[idx];
      });
      selectedMetrics.forEach(metric => {
        const metricLabel = METRICS.find(m => m.key === metric)?.label || metric;
        obj[metricLabel] = row[metric as keyof typeof row];
      });
      return obj;
    });

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pivot Silvaplan");
    XLSX.writeFile(wb, "Silvaplan_TCD_Consolide.xlsx");
  };

  const getRowTheme = (keys: string[]) => {
    const dranefIdx = selectedRows.indexOf('draenf');
    if (dranefIdx === -1) return { bg: 'bg-white', border: 'border-l-slate-200', text: 'text-slate-900', lightBg: 'bg-slate-50' };
    const dranefVal = keys[dranefIdx];
    return DRANEF_THEMES[dranefVal] || { bg: 'bg-white', border: 'border-l-slate-200', text: 'text-slate-900', lightBg: 'bg-slate-50' };
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-4">
             <div className="p-3 bg-emerald-900 text-white rounded-2xl">
               <Filter size={24} />
             </div>
             <div>
               <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">Console de Filtrage TDC</h2>
               <p className="text-slate-400 font-medium text-xs mt-1 italic">Analyse unifiée (Majuscules forcées pour le regroupement).</p>
             </div>
           </div>
           <button onClick={resetFilters} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-black transition-colors text-[10px] font-black uppercase tracking-widest shadow-lg">
              <RotateCcw size={14} /> Réinitialiser
           </button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 pt-2">
          <MultiSelect 
            label="Région (DRANEF)" 
            options={filterOptions.draenf} 
            selected={filters.draenf} 
            onChange={v => setFilters({...filters, draenf: v})} 
          />
          <MultiSelect 
            label="Province (DPANEF)" 
            options={filterOptions.dpanef} 
            selected={filters.dpanef} 
            onChange={v => setFilters({...filters, dpanef: v})} 
            placeholder={filters.draenf.length > 0 ? "Filtré" : "Tous"}
          />
          <MultiSelect 
            label="Programme" 
            options={filterOptions.programme} 
            selected={filters.programme} 
            onChange={v => setFilters({...filters, programme: v})} 
          />
          <MultiSelect 
            label="Type d'Opération" 
            options={filterOptions.type} 
            selected={filters.type} 
            onChange={v => setFilters({...filters, type: v})} 
          />
          <MultiSelect 
            label="Essence" 
            options={filterOptions.essenceModifiee} 
            selected={filters.essenceModifiee} 
            onChange={v => setFilters({...filters, essenceModifiee: v})} 
          />
          <MultiSelect 
            label="État Final" 
            options={filterOptions.etatFinale} 
            selected={filters.etatFinale} 
            onChange={v => setFilters({...filters, etatFinale: v})} 
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 pb-20">
        <aside className="lg:w-80 space-y-6 shrink-0">
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl space-y-8 sticky top-28">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
              <Settings2 size={18} className="text-emerald-600" />
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 italic">Structure des Lignes</h3>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block">Dimensions à grouper</label>
              <div className="grid grid-cols-1 gap-1.5">
                {DIMENSIONS.map(dim => (
                  <button
                    key={dim.key}
                    onClick={() => toggleDimension(dim.key)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-[11px] font-bold transition-all border ${
                      selectedRows.includes(dim.key) 
                        ? 'bg-slate-900 text-white border-slate-900 shadow-lg' 
                        : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Layers size={14} className={selectedRows.includes(dim.key) ? 'text-emerald-400' : 'text-slate-300'} />
                      {dim.label}
                    </div>
                    {selectedRows.includes(dim.key) && (
                      <span className="bg-emerald-500 text-[8px] px-1.5 py-0.5 rounded-md ml-2 font-black">
                        {selectedRows.indexOf(dim.key) + 1}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-50">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block">Valeurs de Calcul</label>
              <div className="space-y-2">
                {METRICS.map(m => (
                  <button
                    key={m.key}
                    onClick={() => toggleMetric(m.key)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-bold transition-all border ${
                      selectedMetrics.includes(m.key)
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-100 text-slate-500 opacity-60'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center ${selectedMetrics.includes(m.key) ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300'}`}>
                      {selectedMetrics.includes(m.key) && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                    </div>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={exportToExcel}
              className="w-full mt-6 flex items-center justify-center gap-3 px-6 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
            >
              <FileSpreadsheet size={18} />
              Exporter vers Excel
            </button>
          </div>
        </aside>

        <div className="flex-1 space-y-6 overflow-hidden">
          <div className="flex justify-between items-center px-4">
             <div className="flex items-center gap-3">
               <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Rapport consolidé à jour</span>
             </div>
             <div className="bg-slate-100 px-4 py-1.5 rounded-full text-[10px] font-black text-slate-600 uppercase">
               {pivotData.length} Lignes de groupe
             </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800">
                    {selectedRows.map((dim, idx) => (
                      <th key={idx} className="px-6 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">
                        {DIMENSIONS.find(d => d.key === dim)?.label}
                      </th>
                    ))}
                    {selectedMetrics.map((metric, idx) => (
                      <th key={idx} className="px-6 py-5 font-black text-white uppercase tracking-widest text-right bg-slate-800">
                        {METRICS.find(m => m.key === metric)?.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pivotData.map((row, rIdx) => {
                    const theme = getRowTheme(row._keys);
                    return (
                      <tr key={rIdx} className={`group transition-colors ${theme.bg} hover:brightness-95`}>
                        {row._keys.map((val: string, kIdx: number) => {
                          const span = rowSpans[rIdx][kIdx];
                          if (span === 0) return null;
                          
                          const isDranefCol = selectedRows[kIdx] === 'draenf';
                          
                          return (
                            <td 
                              key={kIdx} 
                              rowSpan={span}
                              className={`px-6 py-4 align-top border-r border-slate-200/50 font-bold ${
                                isDranefCol 
                                  ? `border-l-[6px] ${theme.border} ${theme.text} text-[12px] font-black uppercase tracking-tight` 
                                  : 'text-slate-600'
                              }`}
                            >
                              <div className="sticky top-4">
                                {val}
                                {span > 1 && (
                                  <span className="block text-[8px] opacity-40 font-normal uppercase mt-1">
                                    {span} lignes groupées
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                        {selectedMetrics.map((metric, mIdx) => (
                          <td key={mIdx} className={`px-6 py-4 text-right font-black tabular-nums text-slate-900 border-r border-slate-200/50 ${theme.lightBg}`}>
                            {metric === 'supConcernee' 
                              ? row[metric].toFixed(2) 
                              : row[metric].toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-900 text-white">
                  <tr className="border-t-2 border-emerald-500">
                    <td colSpan={selectedRows.length} className="px-6 py-6 font-black uppercase italic tracking-widest text-emerald-400">TOTAL GÉNÉRAL FILTRÉ</td>
                    {selectedMetrics.map((metric, idx) => (
                      <td key={idx} className="px-6 py-6 text-right font-black text-lg tabular-nums">
                        {metric === 'supConcernee' 
                          ? totals[metric as keyof typeof totals].toFixed(2) 
                          : totals[metric as keyof typeof totals].toLocaleString()}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {pivotData.length === 0 && (
          <div className="bg-white p-24 text-center rounded-[2.5rem] border border-dashed border-slate-200 shadow-sm">
            <Filter size={48} className="mx-auto text-slate-200 mb-6" />
            <h4 className="text-xl font-black text-slate-900 uppercase italic">Aucune donnée trouvée</h4>
            <p className="text-slate-400 font-medium max-w-sm mx-auto mt-2">Vérifiez vos filtres ou modifiez la structure des lignes.</p>
          </div>
        )}
      </div>
    </div>
  </div>
  );
};

export default PivotTable;
