import { useState, useEffect } from 'react';
import { Plus, MapPin, Trash2, Edit, Camera, Navigation, Building2, Route } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { getZones, createZone, updateZone, deleteZone } from '../services/api';

// Fix pour les icônes Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Données des villes du Maroc
const MOROCCAN_CITIES = [
  { name: 'Casablanca', lat: 33.5731, lng: -7.5898 },
  { name: 'Rabat', lat: 34.0209, lng: -6.8416 },
  { name: 'Fès', lat: 34.0331, lng: -5.0003 },
  { name: 'Marrakech', lat: 31.6295, lng: -7.9811 },
  { name: 'Tanger', lat: 35.7595, lng: -5.8340 },
  { name: 'Agadir', lat: 30.4278, lng: -9.5981 },
  { name: 'Meknès', lat: 33.8935, lng: -5.5473 },
  { name: 'Oujda', lat: 34.6867, lng: -1.9114 },
  { name: 'Kenitra', lat: 34.2610, lng: -6.5802 },
  { name: 'Tétouan', lat: 35.5889, lng: -5.3626 },
  { name: 'Safi', lat: 32.2994, lng: -9.2372 },
  { name: 'El Jadida', lat: 33.2316, lng: -8.5007 },
  { name: 'Nador', lat: 35.1681, lng: -2.9331 },
  { name: 'Beni Mellal', lat: 32.3372, lng: -6.3498 },
  { name: 'Khouribga', lat: 32.8811, lng: -6.9063 },
];

// Données des rues principales par ville
const CITY_STREETS = {
  'Casablanca': [
    { name: 'Boulevard Mohammed V', lat: 33.5939, lng: -7.6187 },
    { name: 'Avenue Hassan II', lat: 33.5886, lng: -7.6114 },
    { name: 'Boulevard d\'Anfa', lat: 33.5841, lng: -7.6398 },
    { name: 'Rue Prince Moulay Abdellah', lat: 33.5954, lng: -7.6199 },
    { name: 'Boulevard Zerktouni', lat: 33.5780, lng: -7.6287 },
  ],
  'Rabat': [
    { name: 'Avenue Mohammed V', lat: 34.0209, lng: -6.8335 },
    { name: 'Avenue Hassan II', lat: 34.0203, lng: -6.8326 },
    { name: 'Avenue Allal Ben Abdellah', lat: 34.0225, lng: -6.8354 },
    { name: 'Rue Souika', lat: 34.0247, lng: -6.8321 },
    { name: 'Avenue John Kennedy', lat: 33.9902, lng: -6.8498 },
  ],
  'Fès': [
    { name: 'Avenue Hassan II', lat: 34.0378, lng: -4.9981 },
    { name: 'Boulevard Moulay Youssef', lat: 34.0351, lng: -5.0021 },
    { name: 'Avenue des FAR', lat: 34.0340, lng: -5.0103 },
    { name: 'Rue Talaa Kebira', lat: 34.0642, lng: -4.9778 },
    { name: 'Boulevard Mohammed V', lat: 34.0368, lng: -5.0014 },
  ],
  'Marrakech': [
    { name: 'Avenue Mohammed V', lat: 31.6340, lng: -7.9898 },
    { name: 'Avenue Mohammed VI', lat: 31.6129, lng: -8.0085 },
    { name: 'Avenue Hassan II', lat: 31.6316, lng: -7.9928 },
    { name: 'Rue Bab Agnaou', lat: 31.6208, lng: -7.9897 },
    { name: 'Boulevard Mohamed Zerktouni', lat: 31.6295, lng: -8.0089 },
  ],
  'Tanger': [
    { name: 'Boulevard Pasteur', lat: 35.7693, lng: -5.8339 },
    { name: 'Avenue Mohammed V', lat: 35.7710, lng: -5.8115 },
    { name: 'Boulevard Mohammed VI', lat: 35.7478, lng: -5.8127 },
    { name: 'Rue de la Liberté', lat: 35.7683, lng: -5.8095 },
    { name: 'Avenue des FAR', lat: 35.7581, lng: -5.8339 },
  ],
  'Agadir': [
    { name: 'Boulevard Mohammed V', lat: 30.4202, lng: -9.5982 },
    { name: 'Avenue Hassan II', lat: 30.4186, lng: -9.5969 },
    { name: 'Boulevard du 20 Août', lat: 30.4278, lng: -9.6015 },
    { name: 'Avenue Mohamed VI', lat: 30.4215, lng: -9.5888 },
    { name: 'Rue de la Foire', lat: 30.4301, lng: -9.6032 },
  ],
};

// Composant pour gérer les clics sur la carte
function LocationMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  return position === null ? null : <Marker position={position} />;
}

export default function Zones() {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [mapPosition, setMapPosition] = useState(null);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [showStreetDropdown, setShowStreetDropdown] = useState(false);
  const [selectedCity, setSelectedCity] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    latitude: null,
    longitude: null,
    cleanliness_level: 50
  });

  useEffect(() => {
    loadZones();
    // Initialiser la carte sur le Maroc par défaut (Casablanca)
    setMapPosition({ lat: 33.5731, lng: -7.5898 });
  }, []);

  const loadZones = async () => {
    try {
      setLoading(true);
      const data = await getZones();
      setZones(data);
    } catch (error) {
      console.error('Erreur chargement zones:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setMapPosition({ lat: latitude, lng: longitude });
          setFormData(prev => ({ ...prev, latitude, longitude }));
        },
        (error) => {
          console.error('Erreur géolocalisation:', error);
          setMapPosition({ lat: 48.8566, lng: 2.3522 });
        }
      );
    } else {
      setMapPosition({ lat: 48.8566, lng: 2.3522 });
    }
  };

  useEffect(() => {
    if (mapPosition) {
      setFormData(prev => ({
        ...prev,
        latitude: mapPosition.lat,
        longitude: mapPosition.lng
      }));
    }
  }, [mapPosition]);

  const handleCitySelect = (city) => {
    setSelectedCity(city.name);
    setMapPosition({ lat: city.lat, lng: city.lng });
    setFormData(prev => ({
      ...prev,
      name: city.name,
      latitude: city.lat,
      longitude: city.lng
    }));
    setShowCityDropdown(false);
  };

  const handleStreetSelect = (street) => {
    setMapPosition({ lat: street.lat, lng: street.lng });
    setFormData(prev => ({
      ...prev,
      name: street.name,
      latitude: street.lat,
      longitude: street.lng
    }));
    setShowStreetDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingZone) {
        await updateZone(editingZone.id, formData);
      } else {
        await createZone(formData);
      }
      setShowModal(false);
      setEditingZone(null);
      setMapPosition(null);
      setFormData({ name: '', description: '', latitude: null, longitude: null, cleanliness_level: 50 });
      loadZones();
    } catch (error) {
      console.error('Erreur sauvegarde zone:', error);
    }
  };

  const handleEdit = (zone) => {
    setEditingZone(zone);
    setFormData({
      name: zone.name,
      description: zone.description || '',
      latitude: zone.latitude,
      longitude: zone.longitude,
      cleanliness_level: zone.cleanliness_level || 50
    });
    if (zone.latitude && zone.longitude) {
      setMapPosition({ lat: zone.latitude, lng: zone.longitude });
    }
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this zone?')) {
      try {
        await deleteZone(id);
        loadZones();
      } catch (error) {
        console.error('Erreur suppression zone:', error);
      }
    }
  };

  const getCleanlinessColor = (level) => {
    if (level >= 80) return 'text-green-400 bg-green-500/20 border-green-500/30';
    if (level >= 60) return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
    return 'text-red-400 bg-red-500/20 border-red-500/30';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Zone Management</h1>
          <p className="text-gray-400 mt-1">Manage your surveillance zones with GPS location</p>
        </div>
        <button
          onClick={() => {
            setEditingZone(null);
            setFormData({ name: '', description: '', latitude: null, longitude: null, cleanliness_level: 50 });
            setMapPosition(null);
            getCurrentLocation();
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-blue-500/50 transition font-semibold"
        >
          <Plus size={20} />
          New Zone
        </button>
      </div>

      {/* Boutons Villes et Rues du Maroc + Carte permanente */}
      <div className="mb-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <div className="flex gap-3 mb-4 relative z-[1000]">
          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => {
                setShowCityDropdown(!showCityDropdown);
                setShowStreetDropdown(false);
              }}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition font-semibold flex items-center justify-center gap-2"
            >
              <Building2 size={20} />
              Moroccan Cities
            </button>
            
            {showCityDropdown && (
              <div className="absolute z-[1001] mt-2 w-full bg-slate-800 border border-white/10 rounded-lg shadow-2xl max-h-60 overflow-y-auto">
                {MOROCCAN_CITIES.map((city, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCitySelect(city)}
                    className="w-full text-left px-4 py-3 hover:bg-slate-700 text-white transition flex items-center gap-2 border-b border-white/5 last:border-b-0"
                  >
                    <MapPin size={16} className="text-green-400" />
                    <span className="font-medium">{city.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => {
                if (!selectedCity) {
                  alert('⚠️ Please select a city first');
                  return;
                }
                if (!CITY_STREETS[selectedCity]) {
                  alert('⚠️ No streets available for this city');
                  return;
                }
                setShowStreetDropdown(!showStreetDropdown);
                setShowCityDropdown(false);
              }}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition font-semibold flex items-center justify-center gap-2"
            >
              <Route size={20} />
              Streets of {selectedCity || 'the city'}
            </button>
            
            {showStreetDropdown && selectedCity && CITY_STREETS[selectedCity] && (
              <div className="absolute z-[1001] mt-2 w-full bg-slate-800 border border-white/10 rounded-lg shadow-2xl max-h-60 overflow-y-auto">
                {CITY_STREETS[selectedCity].map((street, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleStreetSelect(street)}
                    className="w-full text-left px-4 py-3 hover:bg-slate-700 text-white transition flex items-center gap-2 border-b border-white/5 last:border-b-0"
                  >
                    <Route size={16} className="text-purple-400" />
                    <span className="font-medium">{street.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={getCurrentLocation}
            className="bg-blue-500/20 text-blue-400 px-6 py-3 rounded-xl border border-blue-500/30 hover:bg-blue-500/30 transition font-semibold flex items-center gap-2"
          >
            <Navigation size={20} />
            My Location
          </button>
        </div>

        {/* Carte permanente */}
        <div className="h-96 rounded-xl overflow-hidden border border-white/20 relative z-0">
          <MapContainer
            center={mapPosition ? [mapPosition.lat, mapPosition.lng] : [33.5731, -7.5898]}
            zoom={mapPosition ? 13 : 6}
            style={{ height: '100%', width: '100%', zIndex: 0 }}
            key={mapPosition ? `${mapPosition.lat}-${mapPosition.lng}` : 'default'}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            <LocationMarker position={mapPosition} setPosition={setMapPosition} />
          </MapContainer>
        </div>
        
        {mapPosition && (
          <div className="mt-4 flex items-center justify-between bg-white/5 rounded-lg p-3 border border-white/10">
            <div className="flex items-center gap-2 text-gray-300">
              <MapPin size={16} className="text-blue-400" />
              <span className="text-sm font-mono">
                {mapPosition.lat.toFixed(6)}, {mapPosition.lng.toFixed(6)}
              </span>
            </div>
            {formData.name && (
              <span className="text-sm text-gray-400">
                📍 {formData.name}
              </span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      ) : zones.length === 0 ? (
        <div className="text-center py-12 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10">
          <MapPin size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-gray-300 mb-6">No zones configured</p>
          
          {/* Carte interactive */}
          <div className="max-w-4xl mx-auto mb-6 rounded-xl overflow-hidden border border-white/20" style={{ height: '400px' }}>
            <MapContainer
              center={[48.8566, 2.3522]}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            </MapContainer>
          </div>
          
          <button
            onClick={() => {
              getCurrentLocation();
              setShowModal(true);
            }}
            className="mt-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-xl hover:shadow-lg hover:shadow-blue-500/50 transition font-semibold"
          >
            Create your first zone
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 hover:border-blue-500/50 transition hover:shadow-lg hover:shadow-blue-500/20"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-500/20 p-3 rounded-xl border border-blue-500/30">
                    <MapPin className="text-blue-400" size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-white">{zone.name}</h3>
                    <p className="text-sm text-gray-400">{zone.cameras?.length || 0} cameras</p>
                  </div>
                </div>
              </div>

              {zone.description && (
                <p className="text-gray-300 text-sm mb-4">{zone.description}</p>
              )}

              {zone.latitude && zone.longitude && (
                <div className="mb-4 flex items-center gap-2 text-xs text-gray-400">
                  <Navigation size={14} />
                  <span>{zone.latitude.toFixed(4)}, {zone.longitude.toFixed(4)}</span>
                </div>
              )}

              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-400">Cleanliness Score</span>
                  <span className={"text-sm font-bold px-3 py-1 rounded-lg border " + getCleanlinessColor(zone.cleanliness_level || 0)}>
                    {zone.cleanliness_level || 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className={(zone.cleanliness_level || 0) >= 80 ? 'h-2 rounded-full transition-all bg-green-500' : (zone.cleanliness_level || 0) >= 60 ? 'h-2 rounded-full transition-all bg-yellow-500' : 'h-2 rounded-full transition-all bg-red-500'}
                    style={{ width: (zone.cleanliness_level || 0) + '%' }}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(zone)}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-500/20 text-blue-400 px-4 py-2 rounded-lg hover:bg-blue-500/30 transition border border-blue-500/30"
                >
                  <Edit size={16} />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(zone.id)}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-500/20 text-red-400 px-4 py-2 rounded-lg hover:bg-red-500/30 transition border border-red-500/30"
                >
                  <Trash2 size={16} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-2xl border border-white/10 p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4 text-white">
              {editingZone ? 'Edit Zone' : 'New Zone'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Zone name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                  rows="3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  GPS Coordinates
                </label>
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center">
                  <MapPin size={24} className="mx-auto text-blue-400 mb-2" />
                  {mapPosition ? (
                    <div>
                      <p className="text-sm text-blue-300 mb-2">
                        ✓ Position selected on map
                      </p>
                      <p className="text-xs text-gray-300 font-mono bg-white/5 rounded px-3 py-2 inline-block">
                        📍 {mapPosition.lat.toFixed(6)}, {mapPosition.lng.toFixed(6)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">
                      Use the buttons at the top of the page to select a location
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingZone(null);
                    setMapPosition(null);
                  }}
                  className="flex-1 px-4 py-3 bg-white/5 border border-white/10 text-gray-300 rounded-lg hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition font-semibold"
                >
                  {editingZone ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
