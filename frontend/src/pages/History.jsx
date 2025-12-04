import { useState, useEffect } from 'react';
import { Clock, MapPin, Video, Filter, Download, Search, Calendar, TrendingUp, Eye, Trash2, Camera, AlertCircle, CheckCircle, Activity, Zap } from 'lucide-react';
import { getDetections, getZones, getCameras } from '../services/api';
import { formatDate } from '../utils/helpers';

export default function History() {
  const [detections, setDetections] = useState([]);
  const [zones, setZones] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    zone_id: 'all',
    camera_id: 'all',
    start_date: '',
    end_date: '',
    min_confidence: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [detectionsData, zonesData, camerasData] = await Promise.all([
        getDetections(),
        getZones(),
        getCameras()
      ]);
      setDetections(detectionsData);
      setZones(zonesData);
      setCameras(camerasData);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...detections];

    if (filters.zone_id !== 'all') {
      const zoneCameras = cameras.filter(c => c.zone_id === parseInt(filters.zone_id)).map(c => c.id);
      filtered = filtered.filter(d => zoneCameras.includes(d.camera_id));
    }

    if (filters.camera_id !== 'all') {
      filtered = filtered.filter(d => d.camera_id === parseInt(filters.camera_id));
    }

    if (filters.start_date) {
      const startDate = new Date(filters.start_date);
      filtered = filtered.filter(d => new Date(d.timestamp) >= startDate);
    }

    if (filters.end_date) {
      const endDate = new Date(filters.end_date);
      endDate.setHours(23, 59, 59);
      filtered = filtered.filter(d => new Date(d.timestamp) <= endDate);
    }

    if (filters.min_confidence > 0) {
      filtered = filtered.filter(d => (d.confidence_avg || 0) >= filters.min_confidence);
    }

    return filtered;
  };

  const filteredDetections = applyFilters();

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Time', 'Zone', 'Camera', 'Detections', 'Confidence'];
    const rows = filteredDetections.map(detection => {
      const camera = cameras.find(c => c.id === detection.camera_id);
      const zone = zones.find(z => z.id === camera?.zone_id);
      const date = new Date(detection.timestamp);
      return [
        date.toLocaleDateString('fr-FR'),
        date.toLocaleTimeString('fr-FR'),
        zone?.name || 'N/A',
        camera?.name || 'N/A',
        detection.detections_count,
        `${((detection.confidence_avg || 0) * 100).toFixed(1)}%`
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `detections_${new Date().toISOString()}.csv`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      {/* Ultra-Premium Header */}
      <div className="mb-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl blur-xl opacity-60 group-hover:opacity-100 transition-opacity animate-pulse"></div>
              <div className="relative p-5 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 shadow-2xl">
                <Clock className="w-12 h-12 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-6xl font-black bg-gradient-to-r from-indigo-300 via-purple-300 to-pink-300 text-transparent bg-clip-text tracking-tight">
                Premium History
              </h1>
              <div className="flex items-center gap-3 mt-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <p className="text-gray-300 text-lg font-medium">
                  All your real-time detections
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={exportToCSV}
            className="group flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white rounded-xl hover:shadow-2xl hover:shadow-emerald-500/50 transition-all duration-300 font-bold text-lg hover:scale-105"
          >
            <Download className="w-5 h-5 group-hover:animate-bounce" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {/* Total Detections */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-900/40 via-blue-800/30 to-blue-900/40 backdrop-blur-xl rounded-2xl border border-blue-500/40 p-6 hover:shadow-2xl hover:shadow-blue-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/0 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <Trash2 className="w-6 h-6 text-white" />
              </div>
              <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-4xl font-black text-white mb-2">{filteredDetections.length}</div>
            <div className="text-blue-200 text-sm font-semibold uppercase">Total Detections</div>
          </div>
        </div>

        {/* Zones */}
        <div className="relative overflow-hidden bg-gradient-to-br from-purple-900/40 via-purple-800/30 to-purple-900/40 backdrop-blur-xl rounded-2xl border border-purple-500/40 p-6 hover:shadow-2xl hover:shadow-purple-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/0 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <MapPin className="w-6 h-6 text-white" />
              </div>
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <div className="text-4xl font-black text-white mb-2">{zones.length}</div>
            <div className="text-purple-200 text-sm font-semibold uppercase">Active Zones</div>
          </div>
        </div>

        {/* Cameras */}
        <div className="relative overflow-hidden bg-gradient-to-br from-pink-900/40 via-pink-800/30 to-pink-900/40 backdrop-blur-xl rounded-2xl border border-pink-500/40 p-6 hover:shadow-2xl hover:shadow-pink-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500/0 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-pink-400 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <Zap className="w-5 h-5 text-pink-400" />
            </div>
            <div className="text-4xl font-black text-white mb-2">{cameras.length}</div>
            <div className="text-pink-200 text-sm font-semibold uppercase">Cameras</div>
          </div>
        </div>

        {/* Average Confidence */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900/40 via-emerald-800/30 to-emerald-900/40 backdrop-blur-xl rounded-2xl border border-emerald-500/40 p-6 hover:shadow-2xl hover:shadow-emerald-500/40 hover:scale-105 transition-all duration-300 group cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/0 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-4xl font-black text-white mb-2">
              {filteredDetections.length > 0 
                ? ((filteredDetections.reduce((acc, d) => acc + (d.confidence_avg || 0), 0) / filteredDetections.length) * 100).toFixed(0)
                : 0}%
            </div>
            <div className="text-emerald-200 text-sm font-semibold uppercase">Avg. Confidence</div>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-gray-700/50 p-8 mb-8 hover:shadow-2xl hover:shadow-gray-700/30 transition-all duration-300">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
        <div className="relative">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <Filter className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-white">Advanced Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Zone
              </label>
              <select
                value={filters.zone_id}
                onChange={(e) => setFilters({ ...filters, zone_id: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all hover:border-indigo-500/50"
              >
                <option value="all">All zones</option>
                {zones.map(zone => (
                  <option key={zone.id} value={zone.id}>{zone.name}</option>
                ))}
              </select>
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Camera
              </label>
              <select
                value={filters.camera_id}
                onChange={(e) => setFilters({ ...filters, camera_id: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all hover:border-purple-500/50"
              >
                <option value="all">All cameras</option>
                {cameras.map(camera => (
                  <option key={camera.id} value={camera.id}>{camera.name}</option>
                ))}
              </select>
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Start Date
              </label>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all hover:border-pink-500/50"
              />
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                End Date
              </label>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all hover:border-emerald-500/50"
              />
            </div>

            <div className="group">
              <label className="block text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Confidence: {(filters.min_confidence * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={filters.min_confidence}
                onChange={(e) => setFilters({ ...filters, min_confidence: parseFloat(e.target.value) })}
                className="w-full h-3 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-6 flex items-center gap-3 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 backdrop-blur-sm px-6 py-4 rounded-2xl border border-indigo-500/30">
        <Search className="w-5 h-5 text-indigo-400" />
        <span className="text-white font-bold text-lg">
          {filteredDetections.length} detection(s) found
        </span>
      </div>

      {/* Detections Table */}
      {loading ? (
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-500 mx-auto mb-4"></div>
            <p className="text-gray-400 text-lg">Loading detections...</p>
          </div>
        </div>
      ) : filteredDetections.length === 0 ? (
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-gray-700/50 p-12 text-center">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5"></div>
          <div className="relative">
            <AlertCircle className="w-20 h-20 mx-auto text-gray-500 mb-6" />
            <p className="text-2xl font-bold text-white mb-2">No detections found</p>
            <p className="text-gray-400">Try modifying your search filters</p>
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden bg-gradient-to-br from-gray-800/60 via-gray-900/40 to-gray-800/60 backdrop-blur-2xl rounded-3xl border border-gray-700/50 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-indigo-900/50 to-purple-900/50 border-b border-gray-700">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-indigo-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Date & Time
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-purple-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Zone
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-pink-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      Camera
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-blue-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      Detections
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Confidence
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-amber-300 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Image
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/50">
                {filteredDetections.map((detection, index) => {
                  const camera = cameras.find(c => c.id === detection.camera_id);
                  const zone = zones.find(z => z.id === camera?.zone_id);
                  const confidence = detection.confidence_avg || 0;
                  return (
                    <tr 
                      key={detection.id} 
                      className="hover:bg-gradient-to-r hover:from-indigo-900/20 hover:to-purple-900/20 transition-all duration-300 group"
                    >
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 rounded-lg flex items-center justify-center border border-indigo-500/30 group-hover:scale-110 transition-transform">
                            <Clock className="w-5 h-5 text-indigo-400" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {new Date(detection.timestamp).toLocaleDateString('fr-FR')}
                            </div>
                            <div className="text-xs text-gray-400">
                              {new Date(detection.timestamp).toLocaleTimeString('fr-FR')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                          <span className="text-sm font-medium text-white">
                            {zone?.name || 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Video className="w-4 h-4 text-pink-400" />
                          <span className="text-sm font-medium text-white">
                            {camera?.name || 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-300 border border-blue-500/30">
                          <Trash2 className="w-4 h-4" />
                          {detection.detections_count} objet(s)
                        </span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="relative w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
                                confidence >= 0.8 
                                  ? 'bg-gradient-to-r from-emerald-500 to-green-500' 
                                  : confidence >= 0.6 
                                  ? 'bg-gradient-to-r from-yellow-500 to-amber-500' 
                                  : 'bg-gradient-to-r from-red-500 to-orange-500'
                              }`}
                              style={{ width: `${confidence * 100}%` }}
                            ></div>
                          </div>
                          <span className={`text-sm font-bold ${
                            confidence >= 0.8 
                              ? 'text-emerald-400' 
                              : confidence >= 0.6 
                              ? 'text-yellow-400' 
                              : 'text-red-400'
                          }`}>
                            {(confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        {detection.image_path ? (
                          <a 
                            href={`http://localhost:8000${detection.image_path}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 rounded-xl border border-amber-500/30 hover:shadow-lg hover:shadow-amber-500/30 hover:scale-105 transition-all duration-300 font-semibold text-sm"
                          >
                            <Eye className="w-4 h-4" />
                            Voir
                          </a>
                        ) : (
                          <span className="text-gray-500 text-sm">N/A</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
