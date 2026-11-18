import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Diagnose from './pages/Diagnose';
import KNNSimulator from './pages/KNNSimulator';
import { Activity, Users, Sparkles } from 'lucide-react';

function Navigation() {
  const location = useLocation();

  return (
    <nav className="flex items-center gap-2">
      <Link 
        to="/" 
        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 ${
          location.pathname === '/' 
            ? 'bg-white text-black shadow-sm' 
            : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Quản lý bệnh nhân</span>
      </Link>
      <Link 
        to="/knn-simulator" 
        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition flex items-center gap-1.5 border ${
          location.pathname === '/knn-simulator'
            ? 'bg-white text-black border-white shadow-sm'
            : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800 hover:text-white'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Mô phỏng Thuật toán KNN</span>
      </Link>
    </nav>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col font-sans">
        {/* Sleek Black Minimalist Header */}
        <header className="bg-black text-white border-b border-neutral-800 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex justify-between items-center">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center font-bold transition group-hover:scale-105 shadow-sm">
                <Activity className="w-5 h-5 text-black" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-white block leading-none">
                  CKD CLINICAL AI
                </span>
                <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
                  Chẩn đoán Thận mạn tính
                </span>
              </div>
            </Link>

            <Navigation />
          </div>
        </header>
        
        {/* Main Content Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/diagnose/:patientId" element={<Diagnose />} />
            <Route path="/knn-simulator" element={<KNNSimulator />} />
          </Routes>
        </main>

        {/* Minimalist Footer */}
        <footer className="border-t border-neutral-200 bg-white py-6 text-center text-xs text-neutral-400">
          <div className="max-w-7xl mx-auto px-4">
            CKD AI Clinical Prediction System • Kiến trúc Đen Trắng Tối Giản • Montserrat Typeface
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
