import { useEffect, useState } from 'react';
import { dashboardAPI } from '../services/api';
import { 
  TrendingUp, Camera, MapPin, AlertTriangle, RefreshCw, 
  Trash2, Activity, Zap, Target, BarChart3, PieChart as PieChartIcon,
  TrendingDown, CheckCircle, XCircle, Sparkles
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, RadialBarChart, RadialBar
} from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [mapData, setMapData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, timelineRes, mapRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getTimeline(7),
        dashboardAPI.getMapData(),
      ]);
      
      setStats(statsRes.data);
      setTimeline(timelineRes.data.data || []);
      setMapData(mapRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }
  
  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b'];
  
  // Prepare chart data
  const detectionsByClass = Object.entries(stats?.detections_by_class || {}).map(
    ([name, value]) => ({ name, value })
  );
  
  const detectionsByZone = Object.entries(stats?.detections_by_zone || {}).map(
    ([name, value]) => ({ name, value })
  );
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      {/* Header Premium */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-5">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl blur-xl opacity-60 group-hover:opacity-100 transition-opacity animate-pulse"></div>
            <div className="relative p-5 rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 shadow-2xl">
              <Sparkles className="w-12 h-12 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-6xl font-black bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300 text-transparent bg-clip-text tracking-tight">
              Premium Dashboard
            </h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <p className="text-gray-300 text-lg font-medium">
                Real-time intelligent detection system
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-gray-800/60 backdrop-blur-xl px-5 py-3 rounded-xl border border-gray-700/50 shadow-lg">
            <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            <span className="text-white font-bold text-lg">System Active</span>
          </div>
          <button
            onClick={loadData}
            className="group flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white rounded-xl hover:shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 font-bold text-lg hover:scale-105"
          >
            <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
            Refresh
          </button>
        </div>
      </div>
      
      {/* Stats Cards Ultra-Premium */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7 mb-10">
        {/* Zones Card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-900/40 via-blue-800/30 to-blue-900/40 backdrop-blur-xl rounded-3xl border border-blue-500/40 p-7 hover:shadow-2xl hover:shadow-blue-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500/5 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-5">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-500 rounded-2xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl transform group-hover:rotate-12 transition-transform duration-300">
                  <MapPin className="w-8 h-8 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-sm font-bold px-4 py-2 rounded-full backdrop-blur-sm">
                <TrendingUp className="w-4 h-4" />
                +12%
              </div>
            </div>
            <div className="text-5xl font-black text-white mb-3 group-hover:text-blue-300 transition-colors">{stats?.total_zones || 0}</div>
            <div className="text-blue-200 text-base font-semibold uppercase tracking-wide">Surveillance Zones</div>
            <div className="mt-4 h-2 bg-blue-950/50 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full w-3/4 group-hover:w-full transition-all duration-500"></div>
            </div>
          </div>
        </div>
        
        {/* Cameras Card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-purple-900/40 via-purple-800/30 to-purple-900/40 backdrop-blur-xl rounded-3xl border border-purple-500/40 p-7 hover:shadow-2xl hover:shadow-purple-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/5 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-5">
              <div className="relative">
                <div className="absolute inset-0 bg-purple-500 rounded-2xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-16 h-16 bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl transform group-hover:rotate-12 transition-transform duration-300">
                  <Camera className="w-8 h-8 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-sm font-bold px-4 py-2 rounded-full backdrop-blur-sm">
                <Activity className="w-4 h-4 animate-pulse" />
                {stats?.active_cameras || 0}/{stats?.total_cameras || 0}
              </div>
            </div>
            <div className="text-5xl font-black text-white mb-3 group-hover:text-purple-300 transition-colors">{stats?.total_cameras || 0}</div>
            <div className="text-purple-200 text-base font-semibold uppercase tracking-wide">Cameras Installed</div>
            <div className="mt-4 h-2 bg-purple-950/50 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full" style={{ width: `${stats?.active_cameras && stats?.total_cameras ? (stats.active_cameras / stats.total_cameras) * 100 : 0}%` }}></div>
            </div>
          </div>
        </div>
        
        {/* Detections Card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900/40 via-emerald-800/30 to-emerald-900/40 backdrop-blur-xl rounded-3xl border border-emerald-500/40 p-7 hover:shadow-2xl hover:shadow-emerald-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/0 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/5 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-5">
              <div className="relative">
                <div className="absolute inset-0 bg-emerald-500 rounded-2xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-xl transform group-hover:rotate-12 transition-transform duration-300">
                  <Trash2 className="w-8 h-8 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-2 bg-amber-500/20 text-amber-300 text-sm font-bold px-4 py-2 rounded-full backdrop-blur-sm">
                <Zap className="w-4 h-4" />
                Aujourd'hui
              </div>
            </div>
            <div className="text-5xl font-black text-white mb-3 group-hover:text-emerald-300 transition-colors">
              {stats?.total_detections_today || 0}
            </div>
            <div className="text-emerald-200 text-base font-semibold uppercase tracking-wide">Recorded Detections</div>
            <div className="mt-4 h-2 bg-emerald-950/50 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full w-4/5 group-hover:w-full transition-all duration-500"></div>
            </div>
          </div>
        </div>
        
        {/* Cleanliness Score Card */}
        <div className="relative overflow-hidden bg-gradient-to-br from-amber-900/40 via-orange-800/30 to-amber-900/40 backdrop-blur-xl rounded-3xl border border-amber-500/40 p-7 hover:shadow-2xl hover:shadow-amber-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/0 to-orange-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/5 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-5">
              <div className="relative">
                <div className="absolute inset-0 bg-amber-500 rounded-2xl blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-600 rounded-2xl flex items-center justify-center shadow-xl transform group-hover:rotate-12 transition-transform duration-300">
                  <Target className="w-8 h-8 text-white" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(stats?.avg_cleanliness_score || 100) >= 80 ? (
                  <div className="flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-sm font-bold px-4 py-2 rounded-full backdrop-blur-sm">
                    <CheckCircle className="w-4 h-4" />
                    Excellent
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-red-500/20 text-red-300 text-sm font-bold px-4 py-2 rounded-full backdrop-blur-sm">
                    <XCircle className="w-4 h-4" />
                    Attention
                  </div>
                )}
              </div>
            </div>
            <div className="text-5xl font-black text-white mb-3 group-hover:text-amber-300 transition-colors">
              {stats?.avg_cleanliness_score || 100}%
            </div>
            <div className="text-amber-200 text-base font-semibold uppercase tracking-wide">Cleanliness Score</div>
            <div className="mt-4 h-3 bg-gray-950/50 rounded-full overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500 rounded-full transition-all duration-1000 shadow-lg relative overflow-hidden"
                style={{ width: `${stats?.avg_cleanliness_score || 100}%` }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-7 mb-10">
        {/* Timeline Chart */}
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-blue-500/30 p-8 hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Timeline Activity</h3>
                  <p className="text-gray-400 text-sm mt-1">Evolution over 7 days</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-5 py-2.5 rounded-xl border border-blue-500/30 backdrop-blur-sm">
                <span className="text-blue-300 font-bold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Trend
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="colorDetections" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.9}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" opacity={0.2} />
              <XAxis 
                dataKey="date" 
                stroke="#94a3b8"
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                tickLine={{ stroke: '#334155' }}
              />
              <YAxis 
                stroke="#94a3b8" 
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                tickLine={{ stroke: '#334155' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #3b82f6',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
                }}
                labelStyle={{ color: '#fff', fontWeight: 'bold' }}
              />
              <Area 
                type="monotone" 
                dataKey="count" 
                stroke="#3b82f6" 
                strokeWidth={3}
                fill="url(#colorDetections)"
                name="Détections"
              />
            </AreaChart>
          </ResponsiveContainer>
          </div>
        </div>
        
        {/* Detections by Zone */}
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-purple-500/30 p-8 hover:shadow-2xl hover:shadow-purple-500/30 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Geographic Distribution</h3>
                  <p className="text-gray-400 text-sm mt-1">Detections by zone</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 px-5 py-2.5 rounded-xl border border-purple-500/30 backdrop-blur-sm">
                <span className="text-purple-300 font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Zones
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={detectionsByZone} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1}/>
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.8}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" opacity={0.2} />
              <XAxis 
                dataKey="name" 
                stroke="#94a3b8"
                tick={{ fill: '#cbd5e1', fontSize: 11 }}
                tickLine={{ stroke: '#475569' }}
                angle={-15}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                stroke="#94a3b8" 
                tick={{ fill: '#cbd5e1', fontSize: 12 }}
                tickLine={{ stroke: '#475569' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(30, 41, 59, 0.95)',
                  border: '1px solid #8b5cf6',
                  borderRadius: '16px',
                  boxShadow: '0 10px 25px rgba(139, 92, 246, 0.4)',
                  backdropFilter: 'blur(10px)'
                }}
                labelStyle={{ color: '#fff', fontWeight: 'bold', marginBottom: '8px' }}
                cursor={{ fill: 'rgba(139, 92, 246, 0.15)' }}
              />
              <Bar 
                dataKey="value" 
                fill="url(#barGradient)" 
                name="Détections"
                radius={[10, 10, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-7">
        {/* Class Distribution */}
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-pink-500/30 p-8 hover:shadow-2xl hover:shadow-pink-500/30 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-rose-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl flex items-center justify-center shadow-lg">
                  <PieChartIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Waste Classification</h3>
                  <p className="text-gray-400 text-sm mt-1">Distribution by type</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-pink-500/20 to-rose-500/20 px-5 py-2.5 rounded-xl border border-pink-500/30 backdrop-blur-sm">
                <span className="text-pink-300 font-bold flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Types
                </span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <PieChart>
                <Pie
                  data={detectionsByClass}
                  cx="50%"
                  cy="50%"
                  labelLine={{stroke: '#cbd5e1', strokeWidth: 2}}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                  paddingAngle={3}
                >
                  {detectionsByClass.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={COLORS[index % COLORS.length]}
                      stroke="rgba(15, 23, 42, 0.8)"
                      strokeWidth={3}
                    />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'rgba(30, 41, 59, 0.95)',
                    border: '1px solid #ec4899',
                    borderRadius: '16px',
                    boxShadow: '0 10px 25px rgba(236, 72, 153, 0.4)',
                    backdropFilter: 'blur(10px)',
                    padding: '12px'
                  }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: '14px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Top Zones */}
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-emerald-500/30 p-8 hover:shadow-2xl hover:shadow-emerald-500/30 transition-all duration-300 group">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                  <BarChart3 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Top Active Zones</h3>
                  <p className="text-gray-400 text-sm mt-1">Ranking by detections</p>
                </div>
              </div>
              <div className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 px-5 py-2.5 rounded-xl border border-emerald-500/30 backdrop-blur-sm">
                <span className="text-emerald-300 font-bold flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Top 5
                </span>
              </div>
            </div>
            <div className="space-y-5">
              {stats?.top_zones_by_detections?.slice(0, 5).map((zone, index) => {
                const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
                const colors = [
                  { gradient: 'from-yellow-400 to-amber-600', bg: 'from-yellow-500/20 to-amber-500/20', text: 'text-yellow-300' },
                  { gradient: 'from-gray-300 to-gray-500', bg: 'from-gray-500/20 to-gray-600/20', text: 'text-gray-300' },
                  { gradient: 'from-orange-400 to-orange-600', bg: 'from-orange-500/20 to-orange-600/20', text: 'text-orange-300' },
                  { gradient: 'from-blue-400 to-blue-600', bg: 'from-blue-500/20 to-blue-600/20', text: 'text-blue-300' },
                  { gradient: 'from-purple-400 to-purple-600', bg: 'from-purple-500/20 to-purple-600/20', text: 'text-purple-300' }
                ];
                const color = colors[index];
                return (
                  <div
                    key={zone.zone_id}
                    className={`relative overflow-hidden bg-gradient-to-r ${color.bg} backdrop-blur-sm rounded-2xl border border-white/20 p-5 hover:border-white/40 hover:scale-[1.02] transition-all duration-300 group/item`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 to-white/5 opacity-0 group-hover/item:opacity-100 transition-opacity"></div>
                    <div className="relative flex items-center justify-between">
                      <div className="flex items-center space-x-5 flex-1">
                        <div className="text-5xl transform group-hover/item:scale-125 group-hover/item:rotate-12 transition-transform duration-300">
                          {medals[index]}
                        </div>
                        <div className="flex-1">
                          <div className="font-black text-white text-xl mb-1">{zone.zone_name}</div>
                          <div className={`text-sm ${color.text} flex items-center gap-2 font-semibold`}>
                            <Trash2 className="w-4 h-4" />
                            {zone.count} détections
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="w-40 bg-gray-950/50 rounded-full h-4 overflow-hidden shadow-inner">
                          <div
                            className={`bg-gradient-to-r ${color.gradient} h-4 rounded-full transition-all duration-1000 shadow-lg relative overflow-hidden`}
                            style={{
                              width: `${(zone.count / stats.top_zones_by_detections[0].count) * 100}%`,
                            }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse"></div>
                          </div>
                        </div>
                        <div className={`font-black text-2xl bg-gradient-to-r ${color.gradient} bg-clip-text text-transparent min-w-[3.5rem] text-right`}>
                          {((zone.count / stats.top_zones_by_detections[0].count) * 100).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
