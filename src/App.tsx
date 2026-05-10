/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { loginWithGoogle, logout } from './lib/firebase';
import { 
  LayoutDashboard, 
  DoorOpen, 
  Users, 
  FileText, 
  Settings as SettingsIcon,
  LogOut,
  LogIn,
  Menu,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RoomList } from './components/RoomList';
import { TenantList } from './components/TenantList';
import { BillList } from './components/BillList';
import { Dashboard } from './components/Dashboard';
import { SettingsPanel } from './components/SettingsPanel';
import { motion, AnimatePresence } from 'motion/react';

type Tab = 'dashboard' | 'rooms' | 'tenants' | 'bills' | 'settings';

export default function App() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#F5F5F0]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#5A5A40] border-t-transparent" />
          <p className="font-serif italic text-[#5A5A40]/70">Dormy is waking up...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#F5F5F0] px-4 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md space-y-8"
        >
          <div className="space-y-2">
            <h1 className="font-serif text-6xl font-light tracking-tight text-[#1a1a1a]">Dormy</h1>
            <p className="font-serif italic text-[#5A5A40]">Simple management for your dormitory</p>
          </div>
          <Button 
            onClick={loginWithGoogle}
            className="w-full bg-[#5A5A40] text-white hover:bg-[#4a4a34] rounded-full py-6 text-lg shadow-lg transition-all"
          >
            <LogIn className="mr-2 h-5 w-5" />
            Sign in with Google
          </Button>
        </motion.div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'rooms': return <RoomList />;
      case 'tenants': return <TenantList />;
      case 'bills': return <BillList />;
      case 'settings': return <SettingsPanel />;
      default: return <Dashboard />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'rooms', label: 'Rooms', icon: DoorOpen },
    { id: 'tenants', label: 'Tenants', icon: Users },
    { id: 'bills', label: 'Billing', icon: FileText },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="flex h-screen w-screen bg-[#F5F5F0] overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.div
            key="sidebar"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            className="fixed inset-y-0 left-0 z-50 w-72 bg-[#1a1a1a] text-white shadow-2xl lg:static lg:block"
          >
            <div className="flex h-full flex-col p-6">
              <div className="flex items-center justify-between mb-12">
                <h1 className="font-serif text-3xl font-light">Dormy</h1>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setIsSidebarOpen(false)}
                  className="lg:hidden text-white hover:bg-white/10"
                >
                  <X className="h-6 w-6" />
                </Button>
              </div>

              <nav className="flex-1 space-y-2">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as Tab);
                      if (window.innerWidth < 1024) setIsSidebarOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                      activeTab === item.id 
                        ? 'bg-[#5A5A40] text-white' 
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="mt-auto pt-6 border-t border-white/10">
                <div className="flex items-center gap-3 mb-4 px-2">
                  <div className="h-8 w-8 rounded-full bg-[#5A5A40] flex items-center justify-center font-serif text-xs">
                    {user.email?.[0].toUpperCase()}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-xs text-gray-400">{user.email}</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  onClick={logout}
                  className="w-full justify-start text-red-400 hover:bg-red-900/20 hover:text-red-300"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden text-[#1a1a1a]">
        <header className="h-16 flex items-center px-6 bg-white/50 backdrop-blur-md border-b border-[#5A5A40]/10">
          {!isSidebarOpen && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsSidebarOpen(true)}
              className="mr-4"
            >
              <Menu className="h-6 w-6" />
            </Button>
          )}
          <h2 className="font-serif text-xl font-medium">
            {navItems.find(i => i.id === activeTab)?.label}
          </h2>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
