// main.js - JavaScript principal pour l'interface

let categoryChart = null;
let confidenceChart = null;
let webcamStream = null;
let webcamInterval = null;
let fpsInterval = null;
let frameCount = 0;

// Switch between tabs
function switchTab(tab) {
    const uploadContent = document.getElementById('upload-content');
    const webcamContent = document.getElementById('webcam-content');
    const rtspContent = document.getElementById('rtsp-content');
    const uploadBtn = document.getElementById('tab-upload');
    const webcamBtn = document.getElementById('tab-webcam');
    const rtspBtn = document.getElementById('tab-rtsp');
    
    // Hide all tabs
    uploadContent.classList.add('hidden');
    webcamContent.classList.add('hidden');
    rtspContent.classList.add('hidden');
    
    // Reset all buttons
    [uploadBtn, webcamBtn, rtspBtn].forEach(btn => {
        btn.classList.remove('bg-blue-500', 'bg-cyan-500', 'text-white');
        btn.classList.add('bg-white/10');
    });
    
    // Show selected tab
    if (tab === 'upload') {
        uploadContent.classList.remove('hidden');
        uploadBtn.classList.add('bg-blue-500', 'text-white');
        uploadBtn.classList.remove('bg-white/10');
    } else if (tab === 'webcam') {
        webcamContent.classList.remove('hidden');
        webcamBtn.classList.add('bg-blue-500', 'text-white');
        webcamBtn.classList.remove('bg-white/10');
    } else if (tab === 'rtsp') {
        rtspContent.classList.remove('hidden');
        rtspBtn.classList.add('bg-cyan-500', 'text-white');
        rtspBtn.classList.remove('bg-white/10');
    }
}

// Load global stats
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();
        
        document.getElementById('total-analyses').textContent = data.total_analyses || 0;
        document.getElementById('total-objects').textContent = data.total_objects || 0;
        document.getElementById('avg-confidence').textContent = `${data.avg_confidence || 0}%`;
        
        // Update charts if data available
        if (data.by_category) {
            updateCategoryChart(data.by_category);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Handle file upload
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    
    // Show progress
    const progressContainer = document.getElementById('upload-progress');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    
    progressContainer.classList.remove('hidden');
    progressBar.style.width = '0%';
    progressText.textContent = 'Upload en cours...';
    
    // Simulate progress
    let progress = 0;
    const progressInterval = setInterval(() => {
        progress += 10;
        if (progress <= 90) {
            progressBar.style.width = `${progress}%`;
        }
    }, 200);
    
    // Upload
    fetch('/api/upload', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        clearInterval(progressInterval);
        progressBar.style.width = '100%';
        progressText.textContent = 'Analyse terminée !';
        
        setTimeout(() => {
            progressContainer.classList.add('hidden');
            displayResults(data);
            loadStats();
        }, 1000);
    })
    .catch(error => {
        clearInterval(progressInterval);
        progressContainer.classList.add('hidden');
        console.error('Error:', error);
        alert('Erreur lors du traitement du fichier');
    });
}

// Display results
function displayResults(data) {
    const container = document.getElementById('results-container');
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    
    // Show fullscreen button
    fullscreenBtn.classList.remove('hidden');
    
    let html = '';
    
    if (data.type === 'image') {
        html = `
            <div class="space-y-4">
                <img src="${data.result_image}" class="w-full rounded-xl border border-white/20" alt="Result">
                
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-white/5 rounded-lg p-4 text-center">
                        <p class="text-gray-400 text-sm mb-1">Total Détections</p>
                        <p class="text-3xl font-bold text-green-400">${data.total_detections}</p>
                    </div>
                    <div class="bg-white/5 rounded-lg p-4 text-center">
                        <p class="text-gray-400 text-sm mb-1">Confiance Moyenne</p>
                        <p class="text-3xl font-bold text-blue-400">${data.avg_confidence}%</p>
                    </div>
                </div>
                
                <div class="bg-white/5 rounded-lg p-4">
                    <h4 class="font-semibold mb-3 text-lg">Détections:</h4>
                    <div class="space-y-2 max-h-60 overflow-y-auto">
                        ${data.detections.map((d, i) => `
                            <div class="flex items-center justify-between bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-all duration-300">
                                <span class="font-medium">${i + 1}. ${d.class}</span>
                                <span class="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm font-semibold">${d.confidence}%</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    } else if (data.type === 'video') {
        html = `
            <div class="space-y-4">
                ${data.video_url ? `
                    <div class="bg-black rounded-xl overflow-hidden border border-white/20">
                        <video controls class="w-full" autoplay loop>
                            <source src="${data.video_url}" type="video/mp4">
                            Votre navigateur ne supporte pas la lecture vidéo.
                        </video>
                    </div>
                ` : ''}
                
                <div class="grid grid-cols-3 gap-4">
                    <div class="bg-white/5 rounded-lg p-4 text-center">
                        <p class="text-gray-400 text-sm mb-1">Frames</p>
                        <p class="text-2xl font-bold text-purple-400">${data.frames_processed} / ${data.total_frames || data.frames_processed}</p>
                    </div>
                    <div class="bg-white/5 rounded-lg p-4 text-center">
                        <p class="text-gray-400 text-sm mb-1">Détections</p>
                        <p class="text-2xl font-bold text-green-400">${data.total_detections}</p>
                    </div>
                    <div class="bg-white/5 rounded-lg p-4 text-center">
                        <p class="text-gray-400 text-sm mb-1">Confiance</p>
                        <p class="text-2xl font-bold text-blue-400">${data.avg_confidence}%</p>
                    </div>
                </div>
                
                <div class="bg-white/5 rounded-lg p-4">
                    <h4 class="font-semibold mb-3 text-lg">Catégories Détectées:</h4>
                    <div class="grid grid-cols-2 gap-3">
                        ${Object.entries(data.categories).map(([cat, count]) => `
                            <div class="bg-white/5 rounded-lg p-3 flex justify-between items-center hover:bg-white/10 transition-all duration-300">
                                <span>${cat}</span>
                                <span class="bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full text-sm font-semibold">${count}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                ${data.video_url ? `
                    <a href="${data.video_url}" download class="block w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg text-center transition-all duration-300">
                        <i class="fas fa-download mr-2"></i>Télécharger la vidéo annotée
                    </a>
                ` : ''}
            </div>
        `;
    }
    
    container.innerHTML = html;
    
    // Update category chart
    if (data.categories) {
        updateCategoryChart(data.categories);
    }
}

// Start webcam
async function startWebcam() {
    try {
        const video = document.getElementById('webcam');
        webcamStream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
        });
        
        video.srcObject = webcamStream;
        
        document.getElementById('start-webcam-btn').classList.add('hidden');
        document.getElementById('stop-webcam-btn').classList.remove('hidden');
        
        // Start sending frames
        frameCount = 0;
        webcamInterval = setInterval(() => {
            captureAndSendFrame();
            frameCount++;
        }, 100); // 10 FPS
        
        // FPS counter
        fpsInterval = setInterval(() => {
            document.getElementById('fps-counter').textContent = frameCount;
            frameCount = 0;
        }, 1000);
        
    } catch (error) {
        console.error('Error accessing webcam:', error);
        alert('Impossible d\'accéder à la webcam');
    }
}

// Stop webcam
function stopWebcam() {
    if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        webcamStream = null;
    }
    
    if (webcamInterval) {
        clearInterval(webcamInterval);
        webcamInterval = null;
    }
    
    if (fpsInterval) {
        clearInterval(fpsInterval);
        fpsInterval = null;
    }
    
    const video = document.getElementById('webcam');
    video.srcObject = null;
    
    document.getElementById('start-webcam-btn').classList.remove('hidden');
    document.getElementById('stop-webcam-btn').classList.add('hidden');
    document.getElementById('fps-counter').textContent = '0';
}

// Capture and send frame
async function captureAndSendFrame() {
    const video = document.getElementById('webcam');
    const canvas = document.getElementById('webcam-canvas');
    
    if (!video.videoWidth) return;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    
    try {
        const response = await fetch('/api/webcam/process', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ image: imageData })
        });
        
        const data = await response.json();
        processWebcamResult(data);
    } catch (error) {
        console.error('Error processing frame:', error);
    }
}

// Process webcam result
function processWebcamResult(data) {
    const video = document.getElementById('webcam');
    
    // Show annotated frame
    const img = new Image();
    img.onload = () => {
        const canvas = document.getElementById('webcam-canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        // Display canvas instead of video temporarily
        video.style.display = 'none';
        canvas.style.display = 'block';
        canvas.classList.remove('hidden');
        
        setTimeout(() => {
            video.style.display = 'block';
            canvas.style.display = 'none';
        }, 50);
    };
    img.src = data.image;
    
    // Update results
    const container = document.getElementById('results-container');
    
    let html = `
        <div class="space-y-4">
            <div class="bg-white/5 rounded-lg p-4 text-center">
                <p class="text-gray-400 text-sm mb-1">Détections en Direct</p>
                <p class="text-3xl font-bold text-green-400">${data.total}</p>
            </div>
            
            <div class="bg-white/5 rounded-lg p-4 max-h-64 overflow-y-auto">
                <h4 class="font-semibold mb-3 text-lg">Objets Détectés:</h4>
                <div class="space-y-2">
                    ${data.detections.map((d, i) => `
                        <div class="flex items-center justify-between bg-white/5 rounded-lg p-2 hover:bg-white/10 transition-all duration-300">
                            <span class="text-sm">${i + 1}. ${d.class}</span>
                            <span class="bg-green-500/20 text-green-400 px-2 py-1 rounded-full text-xs font-semibold">${d.confidence}%</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    
    if (data.categories) {
        updateCategoryChart(data.categories);
    }
}

// Update category chart
function updateCategoryChart(categories) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;
    
    const labels = Object.keys(categories);
    const data = Object.values(categories);
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    categoryChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Détections par Catégorie',
                data: data,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(168, 85, 247, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(236, 72, 153, 0.8)'
                ],
                borderColor: [
                    'rgb(59, 130, 246)',
                    'rgb(16, 185, 129)',
                    'rgb(168, 85, 247)',
                    'rgb(245, 158, 11)',
                    'rgb(239, 68, 68)',
                    'rgb(236, 72, 153)'
                ],
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                title: {
                    display: true,
                    text: 'Détections par Catégorie',
                    color: '#fff',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#9ca3af'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#9ca3af'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

// Drag and drop
const dropzone = document.getElementById('dropzone');

dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('border-blue-400', 'bg-blue-500/10');
});

dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-blue-400', 'bg-blue-500/10');
});

dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('border-blue-400', 'bg-blue-500/10');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        document.getElementById('fileInput').files = files;
        handleFileUpload({ target: { files: files } });
    }
});

// Mobile menu toggle
function toggleMobileMenu() {
    // Add mobile menu logic here
    alert('Menu mobile - À implémenter');
}

// RTSP Functions
let rtspInterval = null;
let rtspActive = false;
let rtspUrl = '';

async function connectRtsp() {
    const urlInput = document.getElementById('rtsp-url');
    rtspUrl = urlInput.value.trim();
    
    if (!rtspUrl) {
        alert('Veuillez entrer une URL RTSP');
        return;
    }
    
    try {
        // Test connection
        const response = await fetch('/api/rtsp/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rtsp_url: rtspUrl })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Hide placeholder, show stream
            document.getElementById('rtsp-placeholder').classList.add('hidden');
            document.getElementById('rtsp-stream-container').classList.remove('hidden');
            
            // Start streaming
            rtspActive = true;
            rtspInterval = setInterval(processRtspFrame, 500); // 2 FPS
            
            alert('Connexion RTSP établie !');
        } else {
            alert('Erreur: ' + data.error);
        }
    } catch (error) {
        console.error('RTSP connection error:', error);
        alert('Impossible de se connecter au stream RTSP');
    }
}

function stopRtsp() {
    rtspActive = false;
    
    if (rtspInterval) {
        clearInterval(rtspInterval);
        rtspInterval = null;
    }
    
    // Hide stream, show placeholder
    document.getElementById('rtsp-stream-container').classList.add('hidden');
    document.getElementById('rtsp-placeholder').classList.remove('hidden');
    
    document.getElementById('rtsp-detections').textContent = '0';
}

async function processRtspFrame() {
    if (!rtspActive) return;
    
    try {
        const response = await fetch('/api/stream/process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rtsp_url: rtspUrl })
        });
        
        const data = await response.json();
        
        if (data.image) {
            document.getElementById('rtsp-stream').src = data.image;
            document.getElementById('rtsp-detections').textContent = data.total || 0;
            
            // Update charts if available
            if (data.categories && Object.keys(data.categories).length > 0) {
                updateCategoryChart(data.categories);
            }
        }
    } catch (error) {
        console.error('Error processing RTSP frame:', error);
    }
}

// Fullscreen mode
function toggleFullscreen() {
    const section = document.getElementById('results-section');
    const btn = document.getElementById('fullscreen-btn');
    const icon = btn.querySelector('i');
    
    if (!document.fullscreenElement) {
        section.requestFullscreen().then(() => {
            section.classList.add('bg-slate-900', 'p-12');
            icon.classList.remove('fa-expand');
            icon.classList.add('fa-compress');
        }).catch(err => {
            console.error('Error entering fullscreen:', err);
        });
    } else {
        document.exitFullscreen();
        section.classList.remove('bg-slate-900', 'p-12');
        icon.classList.add('fa-expand');
        icon.classList.remove('fa-compress');
    }
}
