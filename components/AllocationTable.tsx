
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { AllocationRecord, ProgramGroup } from '../types';
import { Search, Trash2, Edit3, X, Save, UploadCloud, Loader2, Database, Filter, RotateCcw, Zap, Check } from 'lucide-react';
import * as XLSX from 'https://esm.sh/xlsx@0.18.5';
import MultiSelect from './MultiSelect';
import StatsOverview from './StatsOverview';
import { REGIONS_ADMIN_LIST } from '../constants';

interface AllocationTableProps {
  data: AllocationRecord[];
  activeGroup: ProgramGroup;
  onImport: (records: any[]) => Promise<void>;
  onUpdate: (updatedRecord: AllocationRecord) => void;
  onDelete: (id: string) => void;
}

interface FilterState {
  draenf: string[];
  dpanef: string[];
  essence: string[];
  etat: string[];
  pepiniere: string[];
  marchePlantation: string[];
  type: string[];
  programme: string[];
}

const AllocationTable: React.FC<AllocationTableProps> = ({ data, activeGroup, onImport, onUpdate, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<AllocationRecord | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    draenf: [],
    dpanef: [],
    essence: [],
    etat: [],
    pepiniere: [],
    marchePlantation: [],
    type: [],
    programme: []
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Liste unique des pépinières pour les suggestions (auto-complétion)
  const allNurseries = useMemo(() => {
    const names = new Set<string>();
    data.forEach(d => {
      if (d.pepiniereSSP) names.add(d.pepiniereSSP.trim().toUpperCase());
      if (d.pepiniereEnlevementReel) names.add(d.pepiniereEnlevementReel.trim().toUpperCase());
    });
    return Array.from(names).sort();
  }, [data]);

  const filterOptions = useMemo(() => {
    const draenfOptions = Array.from(new Set(data.map(d => d.draenf).filter(Boolean))).sort();
    const dataForDpanef = filters.draenf.length > 0 
      ? data.filter(d => filters.draenf.includes(d.draenf))
      : data;

    return {
      draenf: draenfOptions,
      dpanef: Array.from(new Set(dataForDpanef.map(d => d.dpanef).filter(Boolean))).sort(),
      essence: Array.from(new Set(data.map(d => d.essenceModifiee).filter(Boolean))).sort(),
      etat: Array.from(new Set(data.map(d => d.etatFinale).filter(Boolean))).sort(),
      pepiniere: Array.from(new Set(data.map(d => d.pepiniereSSP).filter(Boolean))).sort(),
      marchePlantation: Array.from(new Set(data.map(d => d.marchePlantation).filter(Boolean))).sort(),
      type: Array.from(new Set(data.map(d => d.type).filter(Boolean))).sort(),
      programme: Array.from(new Set(data.map(d => d.programme).filter(Boolean))).sort(),
    };
  }, [data, filters.draenf]);

  useEffect(() => {
    if (filters.dpanef.length > 0) {
      const validDpanefs = new Set(filterOptions.dpanef);
      const cleanedDpanefs = filters.dpanef.filter(d => validDpanefs.has(d));
      if (cleanedDpanefs.length !== filters.dpanef.length) {
        setFilters(prev => ({ ...prev, dpanef: cleanedDpanefs }));
      }
    }
  }, [filters.draenf, filterOptions.dpanef]);

  const filteredData = data.filter(item => {
    const matchesSearch = 
      (item.perimetre?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (item.draenf?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (item.marchePlantation?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesDraenf = filters.draenf.length === 0 || filters.draenf.includes(item.draenf);
    const matchesDpanef = filters.dpanef.length === 0 || filters.dpanef.includes(item.dpanef);
    const matchesEssence = filters.essence.length === 0 || filters.essence.includes(item.essenceModifiee);
    const matchesEtat = filters.etat.length === 0 || filters.etat.includes(item.etatFinale);
    const matchesPepiniere = filters.pepiniere.length === 0 || filters.pepiniere.includes(item.pepiniereSSP);
    const matchesMarche = filters.marchePlantation.length === 0 || filters.marchePlantation.includes(item.marchePlantation);
    const matchesType = filters.type.length === 0 || filters.type.includes(item.type);
    const matchesProgramme = filters.programme.length === 0 || filters.programme.includes(item.programme);

    return matchesSearch && matchesDraenf && matchesDpanef && matchesEssence && matchesEtat && matchesPepiniere && matchesMarche && matchesType && matchesProgramme;
  });

  const resetFilters = () => {
    setFilters({ draenf: [], dpanef: [], essence: [], etat: [], pepiniere: [], marchePlantation: [], type: [], programme: [] });
    setSearchTerm('');
  };

  const handleEditChange = (field: keyof AllocationRecord, value: any) => {
    if (!editForm) return;
    let processedValue = value;
    if (field === 'nombrePlantsReel' || field === 'nombreAjuste') {
      processedValue = value === '' ? 0 : parseFloat(value);
      if (isNaN(processedValue)) processedValue = 0;
    }
    const updatedForm = { ...editForm, [field]: processedValue };
    if (field === 'nombrePlantsReel' || field === 'nombreAjuste') {
      updatedForm.pourcentageRealisation = updatedForm.nombreAjuste > 0 
        ? (Number(updatedForm.nombrePlantsReel) / updatedForm.nombreAjuste) * 100 
        : 0;
    }
    setEditForm(updatedForm);
  };

  // Fonction pour synchroniser Pépi Réelle avec Pépi SSP
  const syncNursery = () => {
    if (editForm) {
      handleEditChange('pepiniereEnlevementReel', editForm.pepiniereSSP);
    }
  };

  const parseExcelNumber = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    if (typeof val === 'number') return val;
    const cleanStr = String(val).replace(/\s/g, '').replace(',', '.');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const bstr = event.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const jsonData = XLSX.utils.sheet_to_json(ws);
        const mappedData = jsonData.map((row: any) => ({
          type: row.type || 'Programme Régulier',
          programme: row.programme || 'PNDF',
          perimetre: row.perimetre || '',
          essenceModifiee: row.essencemodifiee || row.essence || '',
          nombreAjuste: parseExcelNumber(row.nombreajuste || row.nombre_ajuste),
          supConcernee: parseExcelNumber(row.supconcernee || row.upconcerne || row.sup_concernee),
          plantationPar: row.plantationpar || '',
          draenf: row.draenf || '',
          dpanef: row.dpanef || '',
          marchePlantation: row.marcheplantation || '',
          etatFinale: row.etatfinale || '',
          marcheFP: row.marchefp || '',
          pepiniereSSP: row.pepinieressp || '',
          observationDraenf: row.observationdraenf || '',
          programGroup: activeGroup === 'all' ? 'regulier' : activeGroup,
          pepiniereEnlevementReel: '',
          nombrePlantsReel: 0,
          pourcentageRealisation: 0,
          dateEnlevement: '',
          emetteurBE: ''
        }));
        await onImport(mappedData);
      } catch (error: any) {
        alert(`ERREUR : ${error.message}`);
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const activeFilterCount = Object.values(filters).flat().length;

  return (
    <div className="space-y-8">
      <StatsOverview data={filteredData} />

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3 flex-1 w-full max-w-2xl">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Rechercher par périmètre, région ou marché..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-900 outline-none font-medium transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border ${
              showFilters ? 'bg-slate-900 text-white border-slate-900 shadow-xl' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Filter size={16} />
            Filtres {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>
        </div>
        
        <div className="flex items-center gap-2">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls, .csv" className="hidden" />
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-wider hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-lg shadow-emerald-100"
          >
            {isImporting ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
            Importer Excel
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-2xl space-y-6 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <MultiSelect label="Type d'Opération" options={filterOptions.type} selected={filters.type} onChange={v => setFilters({...filters, type: v})} />
            <MultiSelect label="Programme" options={filterOptions.programme} selected={filters.programme} onChange={v => setFilters({...filters, programme: v})} />
            <MultiSelect label="Régions (DRANEF)" options={filterOptions.draenf} selected={filters.draenf} onChange={v => setFilters({...filters, draenf: v})} />
            <MultiSelect 
              label="Provinces (DPANEF)" 
              options={filterOptions.dpanef} 
              selected={filters.dpanef} 
              onChange={v => setFilters({...filters, dpanef: v})} 
              placeholder={filters.draenf.length > 0 ? "Filtré par Région" : "Choisir Région d'abord"}
            />
            
            <MultiSelect label="Marché Plantation" options={filterOptions.marchePlantation} selected={filters.marchePlantation} onChange={v => setFilters({...filters, marchePlantation: v})} />
            <MultiSelect label="Pépinière SSP" options={filterOptions.pepiniere} selected={filters.pepiniere} onChange={v => setFilters({...filters, pepiniere: v})} />
            <MultiSelect label="Essences" options={filterOptions.essence} selected={filters.essence} onChange={v => setFilters({...filters, essence: v})} />
            
            <div className="flex items-end gap-2">
              <MultiSelect label="États" options={filterOptions.etat} selected={filters.etat} onChange={v => setFilters({...filters, etat: v})} />
              <button onClick={resetFilters} className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors shrink-0" title="Réinitialiser">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          {/* DataList pour les suggestions de pépinières */}
          <datalist id="nurseries-list">
            {allNurseries.map(n => <option key={n} value={n} />)}
          </datalist>

          <table className="w-full text-left text-[11px] border-collapse min-w-[2800px]">
            <thead>
              <tr className="bg-slate-900 border-b border-slate-800">
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Type</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Programme</th>
                <th className="px-4 py-5 font-black text-white uppercase tracking-widest border-r border-slate-800 bg-slate-800">Périmètre</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Essence</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest text-right border-r border-slate-800">Ha (Sup)</th>
                <th className="px-4 py-5 font-black text-amber-400 uppercase tracking-widest border-r border-slate-800">DRANEF</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">DPANEF</th>
                <th className="px-4 py-5 font-black text-emerald-500 uppercase tracking-widest border-r border-slate-800">Marché Plant.</th>
                <th className="px-4 py-5 font-black text-white uppercase tracking-widest text-center border-r border-slate-800">Etat</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Marché FP</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest border-r border-slate-800">Pépi SSP</th>
                <th className="px-4 py-5 font-black text-blue-400 uppercase tracking-widest border-r border-slate-800 bg-slate-800/50">Pépi Réel</th>
                <th className="px-4 py-5 font-black text-emerald-400 uppercase tracking-widest text-right border-r border-slate-800 bg-slate-800/50">Nb Ajusté</th>
                <th className="px-4 py-5 font-black text-blue-400 uppercase tracking-widest text-right border-r border-slate-800 bg-slate-800/50">Nb Réel</th>
                <th className="px-4 py-5 font-black text-blue-400 uppercase tracking-widest text-center border-r border-slate-800 bg-slate-800/50">%</th>
                <th className="px-4 py-5 font-black text-blue-400 uppercase tracking-widest border-r border-slate-800 bg-slate-800/50">Heure Enlèv.</th>
                <th className="px-4 py-5 font-black text-blue-400 uppercase tracking-widest border-r border-slate-800 bg-slate-800/50">DRANEF bénéficiaire</th>
                <th className="px-4 py-5 font-black text-red-400 uppercase tracking-widest">Obs. DRANEF</th>
                <th className="px-4 py-5 font-black text-slate-400 uppercase tracking-widest text-center sticky right-0 z-10 bg-slate-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map((row) => {
                const isEditing = editingId === row.id;
                const d = isEditing && editForm ? editForm : row;
                return (
                  <tr key={row.id} className={`group ${isEditing ? 'bg-slate-900 text-white shadow-inner' : 'hover:bg-slate-50/70 transition-colors'}`}>
                    <td className="px-4 py-3 font-bold text-slate-400 border-r border-slate-50">{d.type}</td>
                    <td className="px-4 py-3 text-slate-500 border-r border-slate-50">{d.programme}</td>
                    <td className="px-4 py-3 font-black text-slate-900 border-r border-slate-50 bg-slate-50/30">{d.perimetre}</td>
                    <td className="px-4 py-3 font-bold text-slate-600 border-r border-slate-50">{d.essenceModifiee}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-400 border-r border-slate-50">
                      {isEditing ? (
                        <input type="number" step="0.01" className="bg-slate-800 text-white px-2 py-1 rounded w-16 text-right border border-slate-700 text-[10px]" value={d.supConcernee} onChange={e => handleEditChange('supConcernee', e.target.value)} />
                      ) : d.supConcernee}
                    </td>
                    <td className="px-4 py-3 font-black text-amber-700 border-r border-slate-50">{d.draenf}</td>
                    <td className="px-4 py-3 text-slate-500 border-r border-slate-50">{d.dpanef}</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600 border-r border-slate-50">{d.marchePlantation}</td>
                    <td className="px-4 py-3 text-center border-r border-slate-50">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-900 font-black border border-slate-200">{d.etatFinale}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono border-r border-slate-50">{d.marcheFP}</td>
                    <td className="px-4 py-3 text-slate-500 border-r border-slate-50 font-bold">{d.pepiniereSSP}</td>
                    
                    <td className="px-4 py-3 bg-blue-50/20 border-r border-slate-50">
                      {isEditing ? (
                        <div className="flex gap-1 items-center">
                          <input 
                            list="nurseries-list"
                            className="bg-slate-800 text-white px-2 py-1 rounded flex-1 border border-slate-700 text-[10px] outline-none" 
                            value={d.pepiniereEnlevementReel} 
                            onChange={e => handleEditChange('pepiniereEnlevementReel', e.target.value)}
                            placeholder="Choisir ou saisir..."
                          />
                          <button 
                            onClick={syncNursery}
                            title="Identique à SSP (Prévu)"
                            className="p-1.5 bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors"
                          >
                            <Zap size={10} fill="currentColor" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className={`font-black ${d.pepiniereEnlevementReel ? 'text-blue-800' : 'text-slate-300 italic'}`}>
                            {d.pepiniereEnlevementReel || 'Non saisi'}
                          </span>
                          {d.pepiniereEnlevementReel && d.pepiniereEnlevementReel.toUpperCase() === d.pepiniereSSP.toUpperCase() && (
                            <Check size={10} className="text-emerald-500" />
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right bg-blue-50/20 border-r border-slate-50">
                      {isEditing ? (
                        <input type="number" className="bg-slate-800 text-white px-2 py-1 rounded w-20 text-right border border-slate-700 text-[10px]" value={d.nombreAjuste} onChange={e => handleEditChange('nombreAjuste', e.target.value)} />
                      ) : <span className="font-black text-emerald-700">{d.nombreAjuste?.toLocaleString()}</span>}
                    </td>
                    <td className="px-4 py-3 text-right bg-blue-50/20 border-r border-slate-50">
                      {isEditing ? (
                        <input type="number" className="bg-slate-800 text-white px-2 py-1 rounded w-20 text-right border border-slate-700 text-[10px]" value={d.nombrePlantsReel} onChange={e => handleEditChange('nombrePlantsReel', e.target.value)} />
                      ) : <span className="font-black text-blue-900">{d.nombrePlantsReel?.toLocaleString()}</span>}
                    </td>
                    <td className="px-4 py-3 text-center bg-blue-50/20 border-r border-slate-50">
                      <span className={`font-black px-2 py-0.5 rounded text-[9px] ${d.pourcentageRealisation >= 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {d.pourcentageRealisation?.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 bg-blue-50/20 border-r border-slate-50">
                      {isEditing ? (
                        <input type="time" className="bg-slate-800 text-white px-2 py-1 rounded text-[10px] border border-slate-700" value={d.dateEnlevement} onChange={e => handleEditChange('dateEnlevement', e.target.value)} />
                      ) : <span className="text-slate-500 font-bold">{d.dateEnlevement}</span>}
                    </td>
                    <td className="px-4 py-3 bg-blue-50/20 border-r border-slate-50">
                      {isEditing ? (
                        <select 
                          className="bg-slate-800 text-white px-2 py-1 rounded w-full border border-slate-700 text-[10px] outline-none" 
                          value={d.emetteurBE} 
                          onChange={e => handleEditChange('emetteurBE', e.target.value)}
                        >
                          <option value="">Sélectionner une région</option>
                          {REGIONS_ADMIN_LIST.map(region => (
                            <option key={region} value={region}>{region}</option>
                          ))}
                        </select>
                      ) : <span className="text-slate-600 font-bold">{d.emetteurBE}</span>}
                    </td>
                    <td className="px-4 py-3 text-red-700 font-bold italic">
                       {isEditing ? (
                        <textarea className="bg-slate-800 text-white px-2 py-1 rounded w-full border border-slate-700 text-[10px] h-8 resize-none" value={d.observationDraenf} onChange={e => handleEditChange('observationDraenf', e.target.value)} />
                      ) : d.observationDraenf}
                    </td>
                    <td className="px-4 py-3 text-center sticky right-0 z-10 bg-white group-hover:bg-slate-100 transition-colors">
                      {isEditing ? (
                        <div className="flex gap-1 justify-center">
                          <button onClick={() => {onUpdate(d); setEditingId(null);}} className="p-1.5 bg-emerald-500 text-white rounded hover:bg-emerald-600 shadow-lg"><Save size={14}/></button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 bg-slate-700 text-white rounded hover:bg-slate-800"><X size={14}/></button>
                        </div>
                      ) : (
                        <div className="flex gap-1 justify-center opacity-100 md:opacity-0 group-hover:opacity-100">
                          <button onClick={() => { setEditingId(row.id); setEditForm({...row}); }} className="p-2 text-slate-400 hover:text-slate-900"><Edit3 size={14}/></button>
                          {/* Fix: Using 'onDelete' prop instead of the undefined 'handleDeleteRecord' function. */}
                          <button onClick={() => onDelete(row.id)} className="p-2 text-slate-300 hover:text-red-500"><Trash2 size={14}/></button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredData.length === 0 && (
             <div className="p-24 text-center">
               <Database size={48} className="mx-auto text-slate-200 mb-4" />
               <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Aucun résultat pour ces filtres</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllocationTable;
