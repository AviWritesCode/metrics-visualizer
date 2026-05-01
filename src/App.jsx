import React, { useState, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine, 
  Cell 
} from 'recharts';
import { ClipboardPaste, AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';

const METRIC_CONFIG = {
  'AHT (s)': { goal: 391, isLowerBetter: true, color: '#f97316' }, // Orange
  'Compliance %': { goal: 98, isLowerBetter: false, color: '#2563eb' }, // Blue
  'BTP %': { goal: 89, isLowerBetter: false, color: '#7c3aed' }, // Violet
  'MSAT %': { goal: 92, isLowerBetter: false, color: '#10b981' } // Emerald
};

export default function App() {
  const [rawData, setRawData] = useState('');
  const [parsedData, setParsedData] = useState([]);
  const [activeMetric, setActiveMetric] = useState('AHT (s)');
  const [error, setError] = useState('');

  const handlePaste = (e) => {
    const text = e.target.value;
    setRawData(text);
    
    if (!text.trim()) {
      setParsedData([]);
      setError('');
      return;
    }

    try {
      const rows = text.trim().split('\n');
      if (rows.length < 2) throw new Error("Please paste both the header row and the agent rows.");

      const headers = rows[0].split('\t').map(h => h.trim());
      const nameIndex = headers.indexOf('Employee Name');
      
      if (nameIndex === -1) throw new Error("Could not find 'Employee Name' column. Make sure you copy the header row.");

      const extracted = rows.slice(1).map(row => {
        const cells = row.split('\t');
        const agentData = { name: cells[nameIndex]?.trim() || 'Unknown' };
        
        Object.keys(METRIC_CONFIG).forEach(metric => {
          const mIndex = headers.indexOf(metric);
          if (mIndex !== -1 && cells[mIndex]) {
            // Remove % signs or any non-numeric characters except decimals
            const cleanValue = cells[mIndex].replace(/[^0-9.]/g, '');
            agentData[metric] = parseFloat(cleanValue) || 0;
          } else {
            agentData[metric] = 0;
          }
        });
        return agentData;
      }).filter(agent => agent.name !== 'Unknown' && agent.name !== 'Team Totals:');

      setParsedData(extracted);
      setError('');
    } catch (err) {
      setError(err.message);
      setParsedData([]);
    }
  };

  const metricConfig = METRIC_CONFIG[activeMetric];

  const chartData = useMemo(() => {
    return parsedData.map(agent => ({
      name: agent.name.split(' ')[0], // Use first name for cleaner X-axis
      fullName: agent.name,
      value: agent[activeMetric],
      isFailing: metricConfig.isLowerBetter 
        ? agent[activeMetric] > metricConfig.goal 
        : agent[activeMetric] < metricConfig.goal
    }));
  }, [parsedData, activeMetric, metricConfig]);

  const failingAgents = chartData.filter(d => d.isFailing);

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header & Input Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <TrendingUp size={24} strokeWidth={2} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Metrics Visualizer</h1>
          </div>
          
          <p className="text-slate-600 mb-4">
            Copy the rows directly from your AgentView tracker (including the header row) and paste them below to instantly generate presentation charts.
          </p>

          <textarea
            className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-mono"
            placeholder="Paste Excel data here..."
            value={rawData}
            onChange={handlePaste}
          />
          {error && <p className="text-red-500 text-sm mt-2 flex items-center gap-1"><AlertCircle size={16} /> {error}</p>}
        </div>

        {/* Dashboard Section */}
        {parsedData.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 animate-in fade-in duration-300">
            
            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div className="flex gap-2">
                {Object.keys(METRIC_CONFIG).map(metric => (
                  <button
                    key={metric}
                    onClick={() => setActiveMetric(metric)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      activeMetric === metric 
                        ? 'bg-slate-900 text-white shadow-md' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {metric}
                  </button>
                ))}
              </div>
              <div className="bg-slate-100 px-4 py-2 rounded-lg flex items-center gap-2">
                <span className="text-sm text-slate-500 font-medium">Goal:</span>
                <span className="text-sm font-bold text-slate-900">
                  {metricConfig.isLowerBetter ? '< ' : '> '}
                  {metricConfig.goal}
                </span>
              </div>
            </div>

            {/* Chart */}
            <div className="h-96 w-full mb-8">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    domain={[
                      0, 
                      activeMetric === 'AHT (s)' ? dataMax => Math.max(dataMax * 1.1, metricConfig.goal * 1.1) : 100
                    ]}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '0.75rem', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <ReferenceLine 
                    y={metricConfig.goal} 
                    stroke="#0f172a" 
                    strokeDasharray="4 4" 
                    strokeWidth={2}
                    label={{ position: 'top', value: 'Target', fill: '#0f172a', fontSize: 12, fontWeight: 'bold' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={60}>
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isFailing ? '#ef4444' : metricConfig.color} 
                        className="transition-all duration-300"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Action Items Panel */}
            <div className="bg-slate-50 rounded-xl p-6 border border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Coaching Opportunities: {activeMetric}</h3>
              {failingAgents.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {failingAgents.map(agent => (
                    <div key={agent.name} className="flex items-center gap-3 bg-white p-3 rounded-lg border border-red-100 shadow-sm">
                      <AlertCircle className="text-red-500 shrink-0" size={20} />
                      <div>
                        <p className="text-sm font-bold text-slate-900">{agent.fullName}</p>
                        <p className="text-xs text-red-600 font-medium">
                          Current: {agent.value} {activeMetric.includes('%') ? '%' : 's'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-4 rounded-lg">
                  <CheckCircle2 size={20} />
                  <p className="text-sm font-bold">All selected agents are meeting the {activeMetric} goal!</p>
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
