
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import AllocationTable from './components/AllocationTable';
import EnlevementsDashboard from './components/EnlevementsDashboard';
import PepinieresStatus from './components/PepinieresStatus';
import PivotTable from './components/PivotTable';
import ProgramToggle from './components/ProgramToggle';
import { ViewType, AllocationRecord, ProgramGroup } from './types';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { UserCircle, ArrowRight, Loader2, CloudCheck, DatabaseZap, RefreshCcw, XCircle, Database } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('pivot');
  const [activeGroup, setActiveGroup] = useState<ProgramGroup>('all');
  const [data, setData] = useState<AllocationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [loadError, setLoadError] = useState<{message: string, details?: string, hint?: string} | null>(null);

  const transformRecord = (dbRow: any): AllocationRecord => {
    let group = (dbRow.programgroup ?? dbRow.program_group ?? 'regulier').toString().toLowerCase();
    if (group.includes('subv')) group = 'subvention';
    else if (group.includes('regu')) group = 'regulier';
    else group = 'regulier';

    return {
      id: dbRow.id,
      type: dbRow.type ?? '',
      programme: dbRow.programme ?? '',
      perimetre: dbRow.perimetre ?? '',
      essenceModifiee: dbRow.essencemodifiee ?? dbRow.essence_modifiee ?? '',
      nombreAjuste: Number(dbRow.nombreajuste ?? dbRow.nombre_ajuste ?? 0),
      supConcernee: Number(dbRow.supconcernee ?? dbRow.upconcerne ?? dbRow.sup_concernee ?? 0),
      plantationPar: dbRow.plantationpar ?? dbRow.plantation_par ?? '',
      draenf: dbRow.draenf ?? '',
      dpanef: dbRow.dpanef ?? '',
      marchePlantation: dbRow.marcheplantation ?? dbRow.marche_plantation ?? '',
      etatFinale: dbRow.etatfinale ?? dbRow.etat_finale ?? '',
      marcheFP: dbRow.marchefp ?? dbRow.marche_fp ?? '',
      pepiniereSSP: dbRow.pepinieressp ?? dbRow.pepiniere_ssp ?? '',
      pepiniereEnlevementReel: dbRow.pepiniereenlevementreel ?? dbRow.pepiniere_enlevement_reel ?? '',
      nombrePlantsReel: Number(dbRow.nombreplantsreel ?? dbRow.nombre_plants_reel ?? 0),
      pourcentageRealisation: Number(dbRow.pourcentagerealisation ?? dbRow.pourcentage_realisation ?? 0),
      dateEnlevement: dbRow.dateenlevement ?? dbRow.date_enlevement ?? '',
      emetteurBE: dbRow.emetteurbe ?? dbRow.emetteur_be ?? '',
      observationDraenf: dbRow.observationdraenf ?? dbRow.observation_draenf ?? '',
      programGroup: group as ProgramGroup
    };
  };

  const fetchData = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      const { data: dbData, error } = await supabase
        .from('allocations')
        .select('*')
        .order('id', { ascending: true });

      if (error) {
        setLoadError({ message: error.message, details: error.details, hint: error.hint });
      } else {
        const transformed = (dbData || []).map(transformRecord);
        setData(transformed);
      }
    } catch (err: any) {
      setLoadError({ message: err.message || "Erreur réseau" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredData = activeGroup === 'all' 
    ? data 
    : data.filter(item => item.programGroup === activeGroup);

  const handleImportRecords = async (records: any[]) => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsSyncing(true);
    try {
      const dbRecords = records.map(r => ({
        type: r.type,
        programme: r.programme,
        perimetre: r.perimetre,
        essencemodifiee: r.essenceModifiee,
        nombreajuste: r.nombreAjuste,
        supconcernee: r.supConcernee,
        plantationpar: r.plantationPar,
        draenf: r.draenf,
        dpanef: r.dpanef,
        marcheplantation: r.marchePlantation,
        etatfinale: r.etatFinale,
        marchefp: r.marcheFP,
        pepinieressp: r.pepiniereSSP,
        programgroup: r.programGroup === 'all' ? 'regulier' : r.programGroup,
        observationdraenf: r.observationDraenf
      }));

      const { data: inserted, error } = await supabase
        .from('allocations')
        .insert(dbRecords)
        .select();

      if (error) throw error;
      if (inserted) {
        const transformedInserted = inserted.map(transformRecord);
        setData(prev => [...transformedInserted, ...prev]);
      }
    } catch (error: any) {
      alert(`Erreur d'importation: ${error.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateRecord = async (updated: AllocationRecord) => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsSyncing(true);
    try {
      // Mapping strict vers les noms de colonnes de la DB
      const dbUpdate: any = {
        pepiniereenlevementreel: updated.pepiniereEnlevementReel,
        nombreplantsreel: Number(updated.nombrePlantsReel),
        nombreajuste: Number(updated.nombreAjuste),
        supconcernee: Number(updated.supConcernee),
        pourcentagerealisation: Number(updated.pourcentageRealisation),
        dateenlevement: updated.dateEnlevement || null, // Format HH:MM requis pour type TIME
        emetteurbe: updated.emetteurBE,
        observationdraenf: updated.observationDraenf
      };
      
      const { error } = await supabase
        .from('allocations')
        .update(dbUpdate)
        .eq('id', updated.id);
      
      if (error) throw error;
      setData(prev => prev.map(item => item.id === updated.id ? updated : item));
    } catch (error: any) {
      alert(`Erreur de mise à jour: ${error.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    if (!window.confirm('Supprimer définitivement du Cloud ?')) return;
    setIsSyncing(true);
    try {
      const { error } = await supabase.from('allocations').delete().eq('id', id);
      if (error) throw error;
      setData(data.filter(item => item.id !== id));
    } catch (error: any) {
      alert(`Erreur de suppression: ${error.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const renderView = () => {
    if (!isSupabaseConfigured) return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <DatabaseZap className="text-red-500 mb-6" size={48} />
        <h2 className="text-2xl font-black italic uppercase">Configuration Supabase absente</h2>
      </div>
    );
    
    if (loadError) return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <XCircle className="text-amber-500 mb-6" size={48} />
        <h2 className="text-2xl font-black uppercase italic mb-4">Erreur de chargement</h2>
        <p className="text-slate-500 mb-8">{loadError.message}</p>
        <button onClick={fetchData} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center gap-2">
          <RefreshCcw size={18} /> Réessayer
        </button>
      </div>
    );

    if (isLoading) return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="animate-spin text-slate-300" size={48} />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Chargement des données Cloud...</p>
      </div>
    );

    switch (currentView) {
      case 'dashboard': return <Dashboard data={filteredData} activeGroup={activeGroup} />;
      case 'pepinieres': return <PepinieresStatus data={filteredData} />;
      case 'pivot': return <PivotTable data={filteredData} />;
      case 'table': return <AllocationTable data={filteredData} activeGroup={activeGroup} onImport={handleImportRecords} onUpdate={handleUpdateRecord} onDelete={handleDeleteRecord} />;
      case 'enlevements': return <EnlevementsDashboard data={filteredData} />;
      default: return <Dashboard data={filteredData} activeGroup={activeGroup} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-white font-sans antialiased text-slate-900">
      <Sidebar 
        currentView={currentView} 
        setView={setCurrentView} 
        isCollapsed={isSidebarCollapsed} 
        setIsCollapsed={setIsSidebarCollapsed} 
      />
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-24 bg-white border-b border-slate-100 px-10 flex items-center justify-between shrink-0 sticky top-0 z-10">
          <div className="flex-1 overflow-hidden mr-4">
            <div className="flex items-center gap-3 text-slate-400 text-[10px] font-black uppercase tracking-[0.3em] mb-1">
              <span>Royaume du Maroc</span><ArrowRight size={10} /><span>Eaux et Forêts</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic truncate">
              {currentView === 'table' ? 'Gestion des Affectations' : 
               currentView === 'enlevements' ? 'État des Enlèvements' : 
               currentView === 'pepinieres' ? 'État des Pépinières' : 
               currentView === 'pivot' ? 'Analyse Pivot (TCD)' : 
               'Silvaplan Maroc'}
            </h1>
          </div>
          <div className="flex items-center gap-8 shrink-0">
            {currentView !== 'enlevements' && currentView !== 'pepinieres' && <ProgramToggle activeGroup={activeGroup} onChange={setActiveGroup} />}
            <div className="flex items-center gap-4 border-l border-slate-100 pl-8">
              <div className="flex flex-col items-end mr-2">
                <div className={`flex items-center gap-1.5 ${filteredData.length > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  <Database size={14} />
                  <span className="text-[12px] font-black">{filteredData.length} LIGNES AFFICHÉES</span>
                </div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Sur {data.length} total cloud</span>
              </div>
              
              {isSyncing && <CloudCheck className="text-emerald-500 animate-pulse" size={20} />}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200"><UserCircle size={24} className="text-slate-500" /></div>
              </div>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-6 md:p-10 bg-[#f9fafb]/30">
          <div className="max-w-full">
            {renderView()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
