import { Link } from 'react-router-dom';
import { ArrowRight, Video, BarChart3, MapPin, Clock } from 'lucide-react';

export default function Home() {
  const features = [
    {
      icon: Video,
      title: 'Real-Time Surveillance',
      description: 'Intelligent waste detection in real-time on all your cameras',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Detailed graphs and statistics for each monitored zone',
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      icon: MapPin,
      title: 'Multi-Zone Management',
      description: 'Organize and manage your cameras by geographic zones',
      gradient: 'from-green-500 to-emerald-500',
    },
    {
      icon: Clock,
      title: 'Complete History',
      description: "Access the complete history of all detections",
      gradient: 'from-orange-500 to-red-500',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="text-center py-20 px-4">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-500/10 border border-blue-500/30 rounded-full">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
            </span>
            <span className="text-blue-400 text-base font-medium">Artificial Intelligence Active</span>
          </div>

          {/* Title */}
          <h1 className="text-6xl md:text-8xl font-black text-white leading-tight">
            Intelligent Waste
            <br />
            <span className="gradient-text">Detection</span>
          </h1>

          {/* Subtitle */}
          <p className="text-2xl md:text-3xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
            Monitor and analyze the cleanliness of your zones in real-time with artificial intelligence
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-12">
            <Link
              to="/dashboard"
              className="group px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-bold text-xl flex items-center space-x-3 hover:shadow-2xl hover:shadow-blue-500/50 transition-all transform hover:scale-105"
            >
              <span className="text-white">View Dashboard</span>
              <ArrowRight className="w-6 h-6 text-white group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/cameras"
              className="px-10 py-5 bg-white/5 backdrop-blur-sm border-2 border-white/20 rounded-xl font-bold text-xl flex items-center space-x-3 hover:bg-white/10 hover:border-blue-500/50 transition-all text-white"
            >
              <Video className="w-6 h-6" />
              <span>Manage Cameras</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-blue-500/50 transition-all">
              <div className="text-5xl font-black gradient-text mb-3">24/7</div>
              <div className="text-gray-300 font-medium text-lg">Continuous Surveillance</div>
            </div>
            <div className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-purple-500/50 transition-all">
              <div className="text-5xl font-black gradient-text mb-3">99%</div>
              <div className="text-gray-300 font-medium text-lg">AI Accuracy</div>
            </div>
            <div className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-green-500/50 transition-all">
              <div className="text-5xl font-black gradient-text mb-3">10ms</div>
              <div className="text-gray-300 font-medium text-lg">Minimal Latency</div>
            </div>
            <div className="text-center p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-orange-500/50 transition-all">
              <div className="text-5xl font-black gradient-text mb-3">∞</div>
              <div className="text-gray-300 font-medium text-lg">Unlimited Cameras</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-5xl font-black text-white mb-6">
              Main <span className="gradient-text">Features</span>
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Everything you need to manage the cleanliness of your zones
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group p-8 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:border-white/30 hover:bg-white/10 transition-all transform hover:-translate-y-2"
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">{feature.title}</h3>
                  <p className="text-lg text-gray-300 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="py-20 px-4 bg-white/5">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-5xl font-black text-white mb-6">
              <span className="gradient-text">Live</span> Demonstration
            </h2>
            <p className="text-xl text-gray-300">Real-time detection example with bounding boxes</p>
          </div>

          <div className="aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl overflow-hidden border-2 border-white/20 relative flex items-center justify-center shadow-2xl">
            <div className="text-center">
              <Video size={100} className="mx-auto mb-6 text-blue-400 opacity-50" />
              <p className="text-3xl font-bold text-white mb-3">Intelligent Detection Preview</p>
              <p className="text-lg text-gray-400">Start a camera to see detection in action</p>
            </div>
            <div className="absolute top-6 right-6 px-6 py-3 bg-blue-500/20 backdrop-blur-sm border border-blue-500/50 rounded-xl">
              <span className="text-blue-400 font-bold text-lg">● DEMO</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="p-12 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-sm rounded-3xl border border-blue-500/30">
            <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Ready to Start?</h2>
            <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
              Set up your zones and cameras in minutes and start monitoring cleanliness in real-time
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <Link
                to="/zones"
                className="px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-bold text-xl text-white flex items-center space-x-3 hover:shadow-2xl hover:shadow-blue-500/50 transition-all transform hover:scale-105"
              >
                <MapPin className="w-6 h-6" />
                <span>Create Zone</span>
              </Link>
              <Link
                to="/cameras"
                className="px-10 py-5 bg-white/10 backdrop-blur-sm border-2 border-white/20 rounded-xl font-bold text-xl text-white flex items-center space-x-3 hover:bg-white/20 hover:border-blue-500/50 transition-all"
              >
                <Video className="w-6 h-6" />
                <span>Add Camera</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
