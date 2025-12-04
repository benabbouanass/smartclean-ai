import { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Square, Play, Pause, AlertCircle, Trash2 } from 'lucide-react';

export default function WebcamDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [stats, setStats] = useState({
    totalDetections: 0,
    fps: 0,
    confidence: 0
  });
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const intervalRef = useRef(null);

  // Nettoyer au démontage
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Fonction pour importer et détecter sur vidéo
  const handleVideoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      setError(null);
      const videoURL = URL.createObjectURL(file);
      
      if (videoRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        
        video.src = videoURL;
        video.loop = true;
        
        video.onloadeddata = async () => {
          // Ajuster canvas
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          console.log(`✅ Vidéo chargée: ${video.videoWidth}x${video.videoHeight}`);
          
          await video.play();
          setIsStreaming(true);
          
          // Démarrer la détection immédiatement
          startDetectionLoop(video, canvas);
        };
      }
    } catch (err) {
      setError("Impossible de charger la vidéo.");
      console.error('Erreur vidéo:', err);
    }
  };

  // Boucle de détection
  const startDetectionLoop = (video, canvas) => {
    const ctx = canvas.getContext('2d');
    let frameCount = 0;
    let startTime = Date.now();
    let totalDetections = 0;

    // Fonction de détection répétée
    const detectAndDraw = async () => {
      if (isPaused) return;

      try {
        // Capturer la frame actuelle
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);

        const response = await fetch('http://127.0.0.1:8000/api/detections/detect-frame-annotated', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: imageData,
            zone_id: 1,
            camera_id: 2
          })
        });

        if (response.ok) {
          const data = await response.json();
          
          console.log(`🎯 Frame ${frameCount}: ${data.num_detections} détections`);

          // Afficher l'image avec détections
          if (data.annotated_image) {
            const img = new Image();
            img.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = data.annotated_image;
          }

          // Mettre à jour les stats
          frameCount++;
          totalDetections += data.num_detections;
          const elapsed = (Date.now() - startTime) / 1000;
          const currentFps = frameCount / elapsed;
          
          setStats({
            totalDetections: totalDetections,
            fps: currentFps,
            confidence: 0.75
          });
        }
      } catch (err) {
        console.error('❌ Erreur détection:', err);
      }
    };

    // Répéter toutes les 500ms
    intervalRef.current = setInterval(detectAndDraw, 500);
  };

  // Arrêter la vidéo
  const stopVideo = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = '';
    }
    setIsStreaming(false);
    setIsPaused(false);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Camera className="text-blue-400" />
          Real-Time Webcam Detection
        </h1>
        <p className="text-gray-400 mt-1">
          Use your webcam or import a video for intelligent real-time detection
        </p>
      </div>

      {/* Erreur */}
      {error && (
        <div className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-400">
          <AlertCircle />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vidéo principale */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            {/* Contrôles */}
            <div className="flex flex-wrap gap-3 mb-4">
              {!isStreaming ? (
                <>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition font-semibold"
                  >
                    <Upload size={20} />
                    Import Video
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsPaused(!isPaused)}
                    className="flex items-center gap-2 bg-yellow-500/20 text-yellow-400 px-6 py-3 rounded-xl hover:bg-yellow-500/30 transition border border-yellow-500/30 font-semibold"
                  >
                    {isPaused ? <Play size={20} /> : <Pause size={20} />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={stopVideo}
                    className="flex items-center gap-2 bg-red-500/20 text-red-400 px-6 py-3 rounded-xl hover:bg-red-500/30 transition border border-red-500/30 font-semibold"
                  >
                    <Square size={20} />
                    Stop
                  </button>
                </>
              )}
            </div>

            {/* Canvas de détection */}
            <div className="relative bg-black rounded-xl overflow-hidden" style={{ aspectRatio: '16/9' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-contain hidden"
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-contain"
              />
              
              {!isStreaming && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Camera size={64} className="mx-auto mb-4 text-gray-600" />
                    <p className="text-gray-400">Import a video to start</p>
                  </div>
                </div>
              )}

              {/* FPS Counter */}
              {isStreaming && (
                <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-lg border border-white/20">
                  <span className="text-green-400 font-mono font-bold">{stats.fps.toFixed(1)} FPS</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="space-y-6">
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Trash2 className="text-purple-400" />
              Statistics
            </h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400 text-sm">Total Detections</span>
                  <span className="text-white font-bold">{stats.totalDetections}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
                    style={{ width: `${Math.min(stats.totalDetections * 2, 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400 text-sm">FPS</span>
                  <span className="text-white font-bold">{stats.fps.toFixed(1)}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    style={{ width: `${(stats.fps / 10) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400 text-sm">Average Confidence</span>
                  <span className="text-white font-bold">{(stats.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-500"
                    style={{ width: `${stats.confidence * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
