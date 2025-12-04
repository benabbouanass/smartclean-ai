import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, Plus, Trash2, Edit, Play, Pause, MapPin, Camera as CameraIcon, Wifi, Usb, Globe, Settings, Zap, Image, Activity, AlertTriangle } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { getCameras, getZones, createCamera, updateCamera, deleteCamera, startCamera, stopCamera } from '../services/api';

// Fix pour les icônes Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Types de caméras prédéfinis
const CAMERA_TYPES = [
  { 
    id: 'rtsp', 
    name: 'RTSP/IP Camera', 
    icon: Wifi,
    color: 'blue',
    example: 'rtsp://admin:password@192.168.1.100:554/stream'
  },
  { 
    id: 'usb', 
    name: 'USB Webcam', 
    icon: Usb,
    color: 'green',
    example: '0' 
  },
  { 
    id: 'http', 
    name: 'HTTP/MJPEG Stream', 
    icon: Globe,
    color: 'purple',
    example: 'http://192.168.1.100:8080/video'
  },
  { 
    id: 'public', 
    name: 'Public Camera', 
    icon: CameraIcon,
    color: 'orange',
    example: 'http://example.com/stream.mjpg'
  }
];

// URLs de caméras publiques de test
const PUBLIC_CAMERAS = [
  { name: 'Test Camera 1', url: 'http://pendelcam.kip.uni-heidelberg.de/mjpg/video.mjpg' },
  { name: 'Test Camera 2', url: 'http://webcam.idefix.net/mjpg/video.mjpg' },
  { name: 'Local Webcam (0)', url: '0' },
  { name: 'Local Webcam (1)', url: '1' },
];

// Résolutions standard
const RESOLUTIONS = [
  { name: 'HD 720p', value: '1280x720' },
  { name: 'Full HD 1080p', value: '1920x1080' },
  { name: '2K', value: '2560x1440' },
  { name: '4K', value: '3840x2160' },
  { name: 'Custom', value: 'custom' }
];

// FPS prédéfinis
const FPS_OPTIONS = [5, 10, 15, 20, 25, 30];

// Composant pour gérer les clics sur la carte
function LocationMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  return position === null ? null : <Marker position={position} />;
}

export default function Cameras() {
  const navigate = useNavigate();
  const [cameras, setCameras] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCamera, setEditingCamera] = useState(null);
  const [filterZone, setFilterZone] = useState('all');
  const [selectedType, setSelectedType] = useState(null);
  const [showPublicCams, setShowPublicCams] = useState(false);
  const [mapPosition, setMapPosition] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    zone_id: '',
    rtsp_url: '',
    threshold: 0.5,
    sensitivity: 0.7,
    fps: 10,
    resolution: '1280x720',
    latitude: null,
    longitude: null
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [camerasData, zonesData] = await Promise.all([
        getCameras(),
        getZones()
      ]);
      setCameras(camerasData);
      setZones(zonesData);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        name: formData.name,
        zone_id: parseInt(formData.zone_id),
        stream_url: formData.rtsp_url, // Mapper rtsp_url vers stream_url
        stream_type: "rtsp",
        detection_threshold: parseFloat(formData.threshold),
        sensitivity: parseFloat(formData.sensitivity),
        fps: parseInt(formData.fps),
        resolution: formData.resolution,
        latitude: formData.latitude,
        longitude: formData.longitude
      };
      
      if (editingCamera) {
        await updateCamera(editingCamera.id, data);
      } else {
        await createCamera(data);
      }
      setShowModal(false);
      setEditingCamera(null);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Erreur sauvegarde caméra:', error);
      console.error('Détails:', error.response?.data);
      alert('Erreur lors de la sauvegarde de la caméra: ' + (error.response?.data?.detail || error.message));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      zone_id: '',
      rtsp_url: '',
      threshold: 0.5,
      sensitivity: 0.7,
      fps: 10,
      resolution: '1280x720',
      latitude: null,
      longitude: null
    });
    setSelectedType(null);
    setMapPosition(null);
  };

  const handleTypeSelect = (type) => {
    setSelectedType(type.id);
    setFormData(prev => ({
      ...prev,
      name: prev.name || `${type.name} - ${zones.find(z => z.id === parseInt(prev.zone_id))?.name || 'Zone'}`,
      rtsp_url: type.example
    }));
  };

  const handlePublicCamSelect = (cam) => {
    setFormData(prev => ({
      ...prev,
      name: prev.name || cam.name,
      rtsp_url: cam.url
    }));
    setShowPublicCams(false);
  };

  const handleEdit = (camera) => {
    setEditingCamera(camera);
    setFormData({
      name: camera.name,
      zone_id: camera.zone_id.toString(),
      rtsp_url: camera.rtsp_url,
      threshold: camera.threshold || 0.5,
      sensitivity: camera.sensitivity || 0.5
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this camera?')) {
      try {
        await deleteCamera(id);
        loadData();
      } catch (error) {
        console.error('Erreur suppression caméra:', error);
      }
    }
  };

  const handleToggleCamera = async (camera) => {
    try {
      if (camera.status === 'active') {
        await stopCamera(camera.id);
      } else {
        await startCamera(camera.id);
      }
      loadData();
    } catch (error) {
      console.error('Erreur toggle caméra:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-400';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'inactive': return 'Inactif';
      case 'error': return 'Erreur';
      default: return 'Inconnu';
    }
  };

  const filteredCameras = filterZone === 'all' 
    ? cameras 
    : cameras.filter(cam => cam.zone_id === parseInt(filterZone));

  return (
    <div className="p-6 space-y-6">
      {/* Header Premium */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
              <Video className="w-7 h-7 text-white" />
            </div>
            Smart Cameras
          </h1>
          <p className="text-gray-400 mt-2 text-lg">
            📹 Advanced management of your surveillance network
          </p>
        </div>
        <button
          onClick={() => {
            setEditingCamera(null);
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition font-semibold"
        >
          <Plus size={20} />
          Add Camera
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-600/20 to-green-900/20 backdrop-blur-sm rounded-xl border border-green-500/30 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-300 text-sm font-medium">Active</p>
              <p className="text-2xl font-bold text-white">{cameras.filter(c => c.status === 'active').length}</p>
            </div>
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-green-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-orange-600/20 to-orange-900/20 backdrop-blur-sm rounded-xl border border-orange-500/30 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-300 text-sm font-medium">Inactive</p>
              <p className="text-2xl font-bold text-white">{cameras.filter(c => c.status === 'inactive').length}</p>
            </div>
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <Pause className="w-5 h-5 text-orange-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-red-600/20 to-red-900/20 backdrop-blur-sm rounded-xl border border-red-500/30 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-300 text-sm font-medium">Errors</p>
              <p className="text-2xl font-bold text-white">{cameras.filter(c => c.status === 'error').length}</p>
            </div>
            <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-900/20 backdrop-blur-sm rounded-xl border border-blue-500/30 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-300 text-sm font-medium">Total</p>
              <p className="text-2xl font-bold text-white">{cameras.length}</p>
            </div>
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Video className="w-5 h-5 text-blue-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters Premium */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-gray-300">
          <Settings className="w-5 h-5" />
          <span className="font-medium">Filter by zone:</span>
        </div>
        <select
          value={filterZone}
          onChange={(e) => setFilterZone(e.target.value)}
          className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none"
        >
          <option value="all">🌍 Toutes les zones</option>
          {zones.map(zone => (
            <option key={zone.id} value={zone.id}>📍 {zone.name}</option>
          ))}
        </select>
        <div className="text-sm text-gray-400">
          {filteredCameras.length} camera{filteredCameras.length > 1 ? 's' : ''} found
        </div>
      </div>

      {/* Cameras Grid */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : filteredCameras.length === 0 ? (
        <div className="text-center py-16 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
          <div className="w-24 h-24 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Video size={48} className="text-purple-400" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">No cameras configured</h3>
          <p className="text-gray-400 mb-6">Start by adding your first surveillance camera</p>
          <button
            onClick={() => setShowModal(true)}
            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition font-semibold"
          >
            <Plus size={20} className="inline mr-2" />
            Add camera
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCameras.map((camera) => {
            const zone = zones.find(z => z.id === camera.zone_id);
            const statusColors = {
              active: 'from-green-600/20 to-green-900/20 border-green-500/30',
              inactive: 'from-gray-600/20 to-gray-900/20 border-gray-500/30',
              error: 'from-red-600/20 to-red-900/20 border-red-500/30'
            };
            const statusIcons = {
              active: <Activity className="w-3 h-3" />,
              inactive: <Pause className="w-3 h-3" />,
              error: <AlertTriangle className="w-3 h-3" />
            };
            return (
              <div
                key={camera.id}
                className={`relative overflow-hidden bg-gradient-to-br ${statusColors[camera.status] || statusColors.inactive} backdrop-blur-sm rounded-2xl border p-6 hover:shadow-2xl transition-all duration-300 group`}
              >
                {/* Animated Background */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
                
                <div className="relative">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                        <Video className="text-white" size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg text-white truncate">{camera.name}</h3>
                        <div className="flex items-center gap-1 text-sm text-gray-400">
                          <MapPin size={14} />
                          {zone?.name || 'Zone inconnue'}
                        </div>
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${
                      camera.status === 'active' ? 'bg-green-500/20 text-green-400' :
                      camera.status === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {statusIcons[camera.status]}
                      {getStatusText(camera.status)}
                    </div>
                  </div>

                  {/* Preview Placeholder Premium */}
                  <div 
                    className="relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl h-44 mb-4 flex items-center justify-center cursor-pointer hover:from-slate-700 hover:to-slate-800 transition-all overflow-hidden group/preview border border-white/10"
                    onClick={() => navigate(`/camera/${camera.id}`)}
                  >
                    <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-pink-500/10 group-hover/preview:from-purple-500/20 group-hover/preview:to-pink-500/20 transition-all"></div>
                    <div className="relative text-center">
                      <Video size={56} className="text-gray-600 group-hover/preview:text-gray-500 transition-all mx-auto mb-2" />
                      <p className="text-xs text-gray-500 group-hover/preview:text-gray-400 transition-all">Cliquez pour voir le flux</p>
                    </div>
                  </div>

                  {/* Stats Premium */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <p className="text-xs text-gray-400 mb-1">Seuil</p>
                      <p className="font-bold text-white">{(camera.threshold * 100).toFixed(0)}%</p>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <p className="text-xs text-gray-400 mb-1">Sensibilité</p>
                      <p className="font-bold text-white">{(camera.sensitivity * 100).toFixed(0)}%</p>
                    </div>
                    <div className="bg-white/5 p-3 rounded-lg border border-white/10">
                      <p className="text-xs text-gray-400 mb-1">FPS</p>
                      <p className="font-bold text-white">{camera.fps || 10}</p>
                    </div>
                  </div>

                  {/* Actions Premium */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleToggleCamera(camera)}
                      className={`flex items-center justify-center gap-1 px-3 py-2 rounded-lg transition-all font-medium text-sm ${
                        camera.status === 'active' 
                          ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 border border-yellow-500/30'
                          : 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30'
                      }`}
                    >
                      {camera.status === 'active' ? <Pause size={16} /> : <Play size={16} />}
                      {camera.status === 'active' ? 'Stop' : 'Start'}
                    </button>
                    <button
                      onClick={() => handleEdit(camera)}
                      className="flex items-center justify-center gap-1 px-3 py-2 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg transition-all font-medium text-sm"
                    >
                      <Edit size={16} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(camera.id)}
                      className="flex items-center justify-center gap-1 px-3 py-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 rounded-lg transition-all font-medium text-sm"
                    >
                      <Trash2 size={16} />
                      Del
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Premium */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 rounded-2xl border border-white/10 p-6 w-full max-w-4xl my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6 text-white">
              {editingCamera ? '✏️ Edit Camera' : '➕ New Premium Camera'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Étape 1: Type de caméra */}
              {!editingCamera && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    📹 Camera Type
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {CAMERA_TYPES.map((type) => {
                      const Icon = type.icon;
                      const isSelected = selectedType === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => handleTypeSelect(type)}
                          className={`p-4 rounded-xl border-2 transition ${
                            isSelected
                              ? `border-${type.color}-500 bg-${type.color}-500/20`
                              : 'border-white/10 bg-white/5 hover:bg-white/10'
                          }`}
                        >
                          <Icon size={24} className={`mx-auto mb-2 text-${type.color}-400`} />
                          <p className="text-xs text-white font-medium">{type.name}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Caméras publiques de test */}
              {!editingCamera && selectedType && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowPublicCams(!showPublicCams)}
                    className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-2"
                  >
                    <Globe size={14} />
                    Utiliser une caméra de test
                  </button>
                  {showPublicCams && (
                    <div className="mt-2 bg-white/5 rounded-lg border border-white/10 p-3 space-y-2">
                      {PUBLIC_CAMERAS.map((cam, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePublicCamSelect(cam)}
                          className="w-full text-left px-3 py-2 bg-white/5 hover:bg-white/10 rounded text-sm text-gray-300 transition"
                        >
                          {cam.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Nom */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Nom de la caméra *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    placeholder="Ex: Caméra Entrée Principale"
                  />
                </div>

                {/* Zone */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Zone *
                  </label>
                  <select
                    required
                    value={formData.zone_id}
                    onChange={(e) => setFormData({ ...formData, zone_id: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  >
                    <option value="">Select a zone</option>
                    {zones.map(zone => (
                      <option key={zone.id} value={zone.id}>{zone.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* URL Stream */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Stream URL *
                </label>
                <input
                  type="text"
                  required
                  value={formData.rtsp_url}
                  onChange={(e) => setFormData({ ...formData, rtsp_url: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none font-mono text-sm"
                  placeholder="rtsp://username:password@ip:port/stream"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Format: RTSP, HTTP, MJPEG or webcam number (0, 1, 2...)
                </p>
              </div>

              {/* Paramètres Avancés */}
              <div className="bg-white/5 rounded-xl border border-white/10 p-4">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Settings size={20} />
                  Detection Settings
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Résolution */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Image size={14} className="inline mr-1" />
                      Resolution
                    </label>
                    <select
                      value={formData.resolution}
                      onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 outline-none"
                    >
                      {RESOLUTIONS.map(res => (
                        <option key={res.value} value={res.value}>{res.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* FPS */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Zap size={14} className="inline mr-1" />
                      FPS (Frames/sec)
                    </label>
                    <select
                      value={formData.fps}
                      onChange={(e) => setFormData({ ...formData, fps: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 outline-none"
                    >
                      {FPS_OPTIONS.map(fps => (
                        <option key={fps} value={fps}>{fps} FPS</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                  {/* Seuil de confiance */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Confidence threshold: <span className="text-blue-400 font-bold">{(formData.threshold * 100).toFixed(0)}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={formData.threshold}
                      onChange={(e) => setFormData({ ...formData, threshold: parseFloat(e.target.value) })}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Higher = more accurate detections but fewer
                    </p>
                  </div>

                  {/* Sensibilité */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Sensitivity: <span className="text-green-400 font-bold">{(formData.sensitivity * 100).toFixed(0)}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={formData.sensitivity}
                      onChange={(e) => setFormData({ ...formData, sensitivity: parseFloat(e.target.value) })}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-green-500"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Higher = more sensitive detection but risk of false positives
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingCamera(null);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-3 bg-white/5 border border-white/10 text-gray-300 rounded-lg hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition font-semibold"
                >
                  {editingCamera ? '✓ Update' : '✓ Create Camera'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
