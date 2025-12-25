
import React from 'react';
import { AllocationRecord, ProgramGroup } from '../types';
import StatsOverview from './StatsOverview';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { TrendingUp } from 'lucide-react';

interface DashboardProps {
  data: AllocationRecord[];
  activeGroup: ProgramGroup;
}

const Dashboard: React.FC<DashboardProps> = ({ data, activeGroup }) => {
  const draenfMap: Record<string, number> = {};
  data.forEach(item => {
    draenfMap[item.draenf] = (draenfMap[item.draenf] || 0) + item.nombreAjuste;
  });
  const draenfChartData = Object.entries(draenfMap).map(([name, value]) => ({ name, value }));

  const essenceMap: Record<string, number> = {};
  data.forEach(item => {
    essenceMap[item.essenceModifiee] = (essenceMap[item.essenceModifiee] || 0) + item.nombreAjuste;
  });
  const essenceChartData = Object.entries(essenceMap).map(([name, value]) => ({ name, value }));

  const COLORS = ['#0f172a', '#334155', '#475569', '#64748b', '#94a3b8', '#cbd5e1'];

  const isEmpty = data.length === 0;

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">
            {activeGroup === 'regulier' ? 'Performance Régulière' : 'Suivi Subventions'}
          </h2>
          <p className="text-slate-400 font-medium text-lg mt-2">Vue consolidée basée sur les nouveaux paramètres de péréquation.</p>
        </div>
      </div>

      <StatsOverview data={data} />

      {isEmpty ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[2rem] p-20 text-center">
           <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-8 text-slate-300">
             <TrendingUp size={40} />
           </div>
           <h3 className="text-2xl font-black text-slate-900 mb-2 uppercase tracking-tight">Aucun plant affecté</h3>
           <p className="text-slate-500 max-w-sm mx-auto font-medium">
             Les indicateurs s'activeront après connexion à la base de données de production.
           </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-10">Volume par Région (DRAENF)</h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={draenfChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 700 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #f1f5f9', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="value" barSize={40} radius={[6, 6, 0, 0]}>
                    {draenfChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-10">Mix des Essences</h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={essenceChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {essenceChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
