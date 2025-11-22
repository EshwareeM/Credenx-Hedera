import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAgents } from './store/useAgents';
import MyAgents from './components/MyAgents';
import LoginScreen from './components/LoginScreen';
import './App.css';

function App() {
  const { agents, loading } = useAgents();
  const [loginOpen, setLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Check if user is logged in on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setCurrentUser(userData);
    localStorage.setItem('currentUser', JSON.stringify(userData));
    setLoginOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  const avatarLetter = currentUser?.name?.[0]?.toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-navy-900 text-white">
      <header className="soft-gradient border-b border-white/5 sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-navy-900/70">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500" />
            <span className="text-lg font-semibold tracking-tight">Credenx</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-white/70">
            <a href="#" className="hover:text-white transition-colors">Marketplace</a>
            <a href="#" className="hover:text-white transition-colors">Transactions</a>
            <a href="#" className="hover:text-white transition-colors">Agents</a>
          </nav>
          <div className="flex items-center gap-4">
            {!currentUser ? (
              <button
                onClick={() => setLoginOpen(true)}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-sm font-medium transition-colors"
              >
                Connect Wallet
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-300">{currentUser.name}</span>
                <button
                  onClick={handleLogout}
                  className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-medium hover:bg-gray-600 transition-colors"
                >
                  {avatarLetter}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <MyAgents currentUser={currentUser} />
      </main>

      {loginOpen && (
        <div className="fixed inset-0 z-50">
          <LoginScreen onClose={() => setLoginOpen(false)} onLogin={handleLogin} />
        </div>
      )}
    </div>
  );
}

export default App;
