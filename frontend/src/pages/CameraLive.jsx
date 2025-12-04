import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Video, Activity, AlertCircle } from 'lucide-react';
import { getCameras, getZones } from '../services/api';

export default function CameraLive() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [camera, setCamera] = useState(null);
  const [zone, setZone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState({
    fps: 0,
    detections: 0,
    confidence: 0
  });
  const wsRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    loadCameraData();
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [id]);

  const loadCameraData = async () => {
    try {
      setLoading(true);
      const cameras = await getCameras();
      const cam = cameras.find(c => c.id === parseInt(id));
      if (cam) {
        setCamera(cam);
        const zones = await getZones();
        const z = zones.find(z => z.id === cam.zone_id);
        setZone(z);
      }
    } catch (error) {
      console.error('Erreur chargement caméra:', error);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    try {
      const ws = new WebSocket(`ws://localhost:8000/ws/camera/${id}`);
      
      ws.onopen = () => {
        console.log('WebSocket connecté');
        setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.frame_data && canvasRef.current) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            img.onload = () => {
              canvas.width = img.width;
              canvas.height = img.height;
              ctx.drawImage(img, 0, 0);
            };
            
            img.src = `data:image/jpeg;base64,${data.frame_data}`;
          }

          if (data.fps !== undefined) {
            setStats({
              fps: data.fps || 0,
              detections: data.detections?.length || 0,
              confidence: data.detections?.length > 0 
                ? data.detections.reduce((acc, d) => acc + d.confidence, 0) / data.detections.length 
                : 0
            });
          }
        } catch (error) {
          console.error('Erreur traitement message WebSocket:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('Erreur WebSocket:', error);
        setConnected(false);
      };

      ws.onclose = () => {
        console.log('WebSocket déconnecté');
        setConnected(false);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('Erreur connexion WebSocket:', error);
      setConnected(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!camera) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
          <p className="text-gray-600 mb-4">Caméra non trouvée</p>
          <button
            onClick={() => navigate('/cameras')}
            className="text-blue-600 hover:underline"
          >
            Retour aux caméras
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/cameras')}
          className="p-2 hover:bg-gray-100 rounded-lg transition"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-800">{camera.name}</h1>
          <p className="text-gray-600">{zone?.name || 'Zone inconnue'}</p>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
          connected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-600' : 'bg-red-600'}`}></div>
          {connected ? 'Connecté' : 'Déconnecté'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Video Stream */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow-lg p-4">
            <div className="bg-gray-900 rounded-lg overflow-hidden aspect-video flex items-center justify-center">
              {connected ? (
                <canvas ref={canvasRef} className="max-w-full max-h-full" />
              ) : (
                <div className="text-center text-gray-500">
                  <Video size={64} className="mx-auto mb-4" />
                  <p>En attente de connexion...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Panel */}
        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Activity size={20} />
              Statistiques
            </h3>
            
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">FPS</p>
                <p className="text-2xl font-bold text-blue-600">
                  {stats.fps.toFixed(1)}
                </p>
              </div>

              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Détections actives</p>
                <p className="text-2xl font-bold text-purple-600">
                  {stats.detections}
                </p>
              </div>

              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Confiance moyenne</p>
                <p className="text-2xl font-bold text-green-600">
                  {(stats.confidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Camera Info */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="font-bold text-lg mb-4">Informations</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-600">Seuil</p>
                <p className="font-semibold">{(camera.threshold * 100).toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-gray-600">Sensibilité</p>
                <p className="font-semibold">{(camera.sensitivity * 100).toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
                <p className="font-semibold capitalize">{camera.status}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
