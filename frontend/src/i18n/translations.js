// English translations for the entire app
export const translations = {
  // Navigation
  nav: {
    home: 'Home',
    dashboard: 'Dashboard',
    zones: 'Zones',
    cameras: 'Cameras',
    webcam: 'Webcam Live',
    history: 'History'
  },
  
  // Common
  common: {
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    create: 'Create',
    update: 'Update',
    refresh: 'Refresh',
    export: 'Export',
    search: 'Search',
    filter: 'Filter',
    actions: 'Actions',
    status: 'Status',
    active: 'Active',
    inactive: 'Inactive',
    error: 'Error',
    success: 'Success',
    close: 'Close',
    view: 'View',
    add: 'Add',
    name: 'Name',
    description: 'Description',
    date: 'Date',
    time: 'Time',
    total: 'Total',
    average: 'Average',
    today: 'Today',
    trend: 'Trend'
  },
  
  // Dashboard
  dashboard: {
    title: 'Premium Dashboard',
    subtitle: 'Real-time intelligent detection system',
    systemActive: 'System Active',
    zones: 'Surveillance Zones',
    cameras: 'Cameras Installed',
    detections: 'Recorded Detections',
    cleanlinessScore: 'Cleanliness Score',
    timelineActivity: 'Timeline Activity',
    evolution7Days: 'Evolution over 7 days',
    geographicDistribution: 'Geographic Distribution',
    detectionsByZone: 'Detections by zone',
    wasteClassification: 'Waste Classification',
    distributionByType: 'Distribution by type',
    topActiveZones: 'Top Active Zones',
    rankingByDetections: 'Ranking by detections',
    objects: 'objects',
    excellent: 'Excellent',
    attention: 'Attention'
  },
  
  // Zones
  zones: {
    title: 'Surveillance Zones',
    subtitle: 'GPS management of your detection zones',
    newZone: 'New Zone',
    editZone: 'Edit Zone',
    zoneName: 'Zone Name',
    zoneDescription: 'Zone Description',
    selectLocation: 'Select GPS Location',
    moroccanCities: 'Moroccan Cities',
    streets: 'Streets',
    selectCity: 'Select a city',
    selectStreet: 'Select a street',
    coordinates: 'GPS Coordinates',
    latitude: 'Latitude',
    longitude: 'Longitude',
    cleanlinessScore: 'Cleanliness Score',
    lastDetection: 'Last Detection',
    noZones: 'No zones found',
    deleteConfirm: 'Are you sure you want to delete this zone?',
    detections: 'detections'
  },
  
  // Cameras
  cameras: {
    title: 'Smart Cameras',
    subtitle: 'Advanced management of your surveillance network',
    newCamera: 'Add Camera',
    editCamera: 'Edit Camera',
    cameraName: 'Camera Name',
    cameraType: 'Camera Type',
    selectType: 'Select camera type',
    testCameras: 'Test Cameras',
    selectTestCamera: 'Select a test camera',
    resolution: 'Resolution',
    selectResolution: 'Select resolution',
    fps: 'FPS (Frames per second)',
    selectFPS: 'Select FPS',
    streamUrl: 'Stream URL',
    zone: 'Zone',
    selectZone: 'Select a zone',
    threshold: 'Detection Threshold',
    sensitivity: 'Sensitivity',
    status: 'Status',
    start: 'Start',
    stop: 'Stop',
    active: 'Active',
    inactive: 'Inactive',
    error: 'Error',
    totalCameras: 'Total Cameras',
    noCameras: 'No cameras found',
    deleteConfirm: 'Are you sure you want to delete this camera?',
    types: {
      rtsp: 'RTSP/IP Camera',
      usb: 'USB Camera',
      http: 'HTTP/MJPEG',
      public: 'Public Camera'
    }
  },
  
  // Webcam Detection
  webcam: {
    title: 'Live Webcam Detection',
    subtitle: 'Real-time waste detection with your webcam',
    selectZone: 'Select a zone',
    startDetection: 'Start Detection',
    stopDetection: 'Stop Detection',
    pause: 'Pause',
    resume: 'Resume',
    uploadVideo: 'Upload Video',
    liveStream: 'Live Stream',
    stats: 'Statistics',
    totalDetections: 'Total Detections',
    bottles: 'Bottles',
    bags: 'Bags',
    paper: 'Paper',
    cardboard: 'Cardboard',
    cans: 'Cans',
    performance: 'Performance',
    fps: 'FPS',
    detectionTime: 'Detection Time',
    noWebcam: 'Webcam not accessible',
    selectZoneFirst: 'Please select a zone first'
  },
  
  // History
  history: {
    title: 'Premium History',
    subtitle: 'All your detections in real time',
    exportCSV: 'Export CSV',
    advancedFilters: 'Advanced Filters',
    allZones: 'All zones',
    allCameras: 'All cameras',
    startDate: 'Start Date',
    endDate: 'End Date',
    minConfidence: 'Confidence',
    detectionsFound: 'detection(s) found',
    noDetections: 'No detections found',
    tryModifyFilters: 'Try modifying your search filters',
    dateTime: 'Date & Time',
    zone: 'Zone',
    camera: 'Camera',
    detections: 'Detections',
    confidence: 'Confidence',
    image: 'Image',
    view: 'View',
    totalDetections: 'Total Detections',
    activeZones: 'Active Zones',
    avgConfidence: 'Avg. Confidence'
  },
  
  // Errors & Messages
  messages: {
    errorLoading: 'Error loading data',
    errorSaving: 'Error saving',
    errorDeleting: 'Error deleting',
    successSaved: 'Successfully saved',
    successDeleted: 'Successfully deleted',
    confirmDelete: 'Are you sure you want to delete this item?',
    webcamNotAvailable: 'Webcam not available. Please check permissions.',
    noDataAvailable: 'No data available'
  }
};

export default translations;
