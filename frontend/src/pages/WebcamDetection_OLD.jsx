import { useState, useRef, useEffect } from 'react';
import { Camera, Square, Play, Pause, AlertCircle, Trash2, Upload } from 'lucide-react';

export default function WebcamDetection() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [detections, setDetections] = useState([]);
  const [stats, setStats] = useState({
    totalDetections: 0,
    fps: 0,
    confidence: 0
  });
  const [error, setError] = useState(null);
  const streamRef = useRef(null);
  const animationRef = useRef(null);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const fileInputRef = useRef(null);

  // Démarrer la webcam
  const startWebcam = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsStreaming(true);
        // Commencer la détection
        startDetection();
      }
    } catch (err) {
      setError("Impossible d'accéder à la webcam. Vérifiez les permissions.");
      console.error('Erreur webcam:', err);
    }
  };

  // Arrêter la webcam
  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setIsStreaming(false);
    setIsPaused(false);
    setDetections([]);
  };

  // Fonction de détection
  const startDetection = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');

    // Ajuster la taille du canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    let frameCount = 0;
    let lastTime = performance.now();

    const detectFrame = async () => {
      if (!isStreaming || isPaused) return;

      // Dessiner la frame vidéo
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Capturer la frame comme image
      const imageData = canvas.toDataURL('image/jpeg', 0.8);

      try {
        const startTime = performance.now();
        
        // Envoyer au backend pour détection
        const response = await fetch('http://127.0.0.1:8000/api/detections/detect-frame-annotated', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            image: imageData,
            zone_id: 1,
            camera_id: 1
          })
        });

        if (response.ok) {
          const data = await response.json();
          const inferenceTime = performance.now() - startTime;
          
          console.log(`🎥 Webcam - Détections: ${data.num_detections}, Temps: ${inferenceTime.toFixed(0)}ms`);
          
          // Afficher l'image annotée
          if (data.annotated_image) {
            const img = new Image();
            img.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = data.annotated_image;
          }
          
          // Mettre à jour stats
          setStats(prev => ({
            totalDetections: prev.totalDetections + data.num_detections,
            fps: 1000 / inferenceTime,
            confidence: 0.75
          }));
          
          // Redessiner la frame avant les bounding boxes
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Dessiner les bounding boxes
          if (data.detections && data.detections.length > 0) {
            data.detections.forEach((det, idx) => {
              const x = det.bbox.x;
              const y = det.bbox.y;
              const w = det.bbox.width;
              const h = det.bbox.height;
              
              console.log(`  [${idx+1}] ${det.class_name}: (${x.toFixed(0)}, ${y.toFixed(0)}, ${w.toFixed(0)}, ${h.toFixed(0)})`);              
              // Rectangle vert épais
              ctx.strokeStyle = '#00ff00';
              ctx.lineWidth = 4;
              ctx.strokeRect(x, y, w, h);
              
              // Label avec fond vert
              const label = `${det.class_name} ${(det.confidence * 100).toFixed(1)}%`;
              ctx.font = 'bold 18px Arial';
              const textWidth = ctx.measureText(label).width;
              
              ctx.fillStyle = '#00ff00';
              ctx.fillRect(x, y - 30, textWidth + 10, 30);
              ctx.fillStyle = '#000000';
              ctx.fillText(label, x + 5, y - 8);
            });

            // Mettre à jour les détections
            setDetections(prev => [...data.detections, ...prev].slice(0, 10));
            
            const avgConfidence = data.detections.reduce((acc, d) => acc + d.confidence, 0) / data.detections.length;
            setStats(prev => ({
              totalDetections: prev.totalDetections + data.detections.length,
              fps: 1000 / inferenceTime,
              confidence: avgConfidence
            }));
          }
        }
      } catch (err) {
        console.error('❌ Erreur détection:', err);
      }

      // Calculer FPS
      frameCount++;
      if (performance.now() - lastTime > 1000) {
        setStats(prev => ({
          ...prev,
          fps: frameCount
        }));
        frameCount = 0;
        lastTime = performance.now();
      }

      // Continuer la détection (toutes les 500ms pour ne pas surcharger)
      setTimeout(() => {
        animationRef.current = requestAnimationFrame(detectFrame);
      }, 500);
    };

    // Attendre que la vidéo soit prête
    video.addEventListener('loadeddata', () => {
      detectFrame();
    });
  };

  // Importer et traiter une vidéo depuis le PC
  const handleVideoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      setError(null);
      setIsVideoMode(true);
      setIsStreaming(true);
      
      // Créer URL pour la vidéo
      const videoURL = URL.createObjectURL(file);
      
      if (videoRef.current) {
        const video = videoRef.current;
        video.src = videoURL;
        video.loop = true;
        
        // Attendre que la vidéo soit chargée avant de démarrer la détection
        video.onloadeddata = () => {
          video.play().then(() => {
            console.log('Vidéo chargée, démarrage de la détection...');
            startVideoDetection();
          }).catch(err => {
            console.error('Erreur play:', err);
            setError("Erreur lors de la lecture de la vidéo");
          });
        };
      }
    } catch (err) {
      setError("Impossible de charger la vidéo.");
      console.error('Erreur vidéo:', err);
    }
  };

  // Détection sur vidéo importée
  const startVideoDetection = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');

    let frameCount = 0;
    let lastTime = performance.now();

    const detectFrame = async () => {
      if (!isStreaming || isPaused) {
        setTimeout(() => {
          animationRef.current = requestAnimationFrame(detectFrame);
        }, 100);
        return;
      }

      // Ajuster taille canvas une seule fois
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        console.log(`Canvas size: ${canvas.width}x${canvas.height}`);
      }

      // Dessiner la frame vidéo actuelle
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Capturer la frame pour l'envoyer
      const imageData = canvas.toDataURL('image/jpeg', 0.8);

      try {
        const startTime = performance.now();
        const response = await fetch('http://127.0.0.1:8000/api/detections/detect-frame-annotated', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            image: imageData,
            zone_id: 1,
            camera_id: 2
          })
        });

        if (response.ok) {
          const data = await response.json();
          const inferenceTime = performance.now() - startTime;
          
          console.log(`✅ Détections: ${data.num_detections}, Temps: ${inferenceTime.toFixed(0)}ms`);
          
          // Afficher l'image annotée retournée par YOLOv8
          if (data.annotated_image) {
            const img = new Image();
            img.onload = () => {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = data.annotated_image;
          }
          
          // Mettre à jour stats
          setStats(prev => ({
            totalDetections: prev.totalDetections + data.num_detections,
            fps: 1000 / inferenceTime,
            confidence: 0.75
          }));
        } else {
          console.error('❌ Erreur API:', response.status);
        }
      } catch (err) {
        console.error('❌ Exception:', err);
      }

      // Calculer FPS
      frameCount++;
      const elapsed = performance.now() - lastTime;
      if (elapsed > 1000) {
        const currentFps = (frameCount / elapsed) * 1000;
        setStats(prev => ({ ...prev, fps: currentFps }));
        frameCount = 0;
        lastTime = performance.now();
      }

      // Continuer la détection (attendre 500ms entre chaque frame)
      setTimeout(() => {
        animationRef.current = requestAnimationFrame(detectFrame);
      }, 500);
    };

    // Démarrer immédiatement la détection (la vidéo est déjà chargée)
    detectFrame();
  };

  // Arrêter la vidéo
  const stopVideo = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.src = '';
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setIsStreaming(false);
    setIsPaused(false);
    setIsVideoMode(false);
    setDetections([]);
  };

  // Nettoyer au démontage
  useEffect(() => {
    return () => {
      stopWebcam();
      stopVideo();
    };
  }, []);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <Camera className="text-blue-400" />
          Détection Webcam en Temps Réel
        </h1>
        <p className="text-gray-400 mt-1">
          Utilisez votre webcam pour tester la détection de déchets par Intelligence Artificielle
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
                    onClick={startWebcam}
                    className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition font-semibold"
                  >
                    <Play size={20} />
                    Démarrer la Webcam
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition font-semibold"
                  >
                    <Upload size={20} />
                    Importer une Vidéo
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
                    {isPaused ? 'Reprendre' : 'Pause'}
                  </button>
                  <button
                    onClick={isVideoMode ? stopVideo : stopWebcam}
                    className="flex items-center gap-2 bg-red-500/20 text-red-400 px-6 py-3 rounded-xl hover:bg-red-500/30 transition border border-red-500/30 font-semibold"
                  >
                    <Square size={20} />
                    Arrêter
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
                className="absolute inset-0 w-full h-full object-contain"
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-contain"
              />
              
              {!isStreaming && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Camera size={64} className="mx-auto mb-4 text-gray-600" />
                    <p className="text-gray-400">Cliquez sur "Démarrer" pour commencer</p>
                  </div>
                </div>
              )}

              {/* FPS Counter */}
              {isStreaming && (
                <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-lg border border-white/20">
                  <span className="text-green-400 font-mono font-bold">{stats.fps.toFixed(0)} FPS</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistiques et détections */}
        <div className="space-y-6">
          {/* Stats */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Trash2 className="text-purple-400" />
              Statistiques
            </h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400 text-sm">Détections Totales</span>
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
                    style={{ width: `${(stats.fps / 30) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-400 text-sm">Confiance Moyenne</span>
                  <span className="text-white font-bold">
                    {isNaN(stats.confidence) ? 0 : (stats.confidence * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-500"
                    style={{ width: `${isNaN(stats.confidence) ? 0 : stats.confidence * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Liste des détections récentes */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
            <h3 className="text-xl font-bold text-white mb-4">Détections Récentes</h3>
            
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {detections.length === 0 ? (
                <p className="text-gray-400 text-center py-8 text-sm">
                  Aucune détection pour le moment
                </p>
              ) : (
                detections.map((det, idx) => (
                  <div
                    key={idx}
                    className="bg-white/5 rounded-lg p-3 border border-white/10 hover:border-blue-500/50 transition"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-white font-medium">{det.class_name}</span>
                      <span className="text-green-400 text-sm font-bold">
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Position: ({det.bbox.x}, {det.bbox.y})
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
