import React, { useEffect, useState } from 'react';
import { Sidebar } from '../Sidebar';
import { Header } from '../Header';
import { MobileBottomNav } from '../MobileBottomNav';
import { ToastContainer } from '../Toast';

export interface AppShellProps {
  currentView: string;
  onViewChange: (view: string, params?: Record<string, any>) => void;
  onQuickAction?: (actionType: 'order' | 'client' | 'product' | 'quote') => void;
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
  onSidebarClose: () => void;
  isFirstSetup?: boolean;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  currentView,
  onViewChange,
  onQuickAction,
  sidebarOpen,
  onSidebarToggle,
  onSidebarClose,
  isFirstSetup = false,
  children,
}) => {
  const [sidebarPinned, setSidebarPinned] = useState(false);

  // Global spotlight mouse tracking for flashlight cards on pointer devices
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const handleMouseMove = (e: MouseEvent) => {
      const cards = document.querySelectorAll<HTMLElement>('.flashlight-card');
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      });
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen bg-bg-app bg-mesh-atelier text-ink-900 flex relative overflow-x-clip">
      {/* Ambient Slow-Drifting Atmospheric Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0 print:hidden"
      >
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-amber-400/[0.065] blur-3xl animate-ambient-drift" />
        <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] rounded-full bg-terracotta-400/[0.045] blur-3xl animate-ambient-drift-reverse" />
      </div>

      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onViewChange={onViewChange}
        isOpen={sidebarOpen}
        onClose={onSidebarClose}
        isPinned={sidebarPinned}
        onTogglePin={() => setSidebarPinned((prev) => !prev)}
      />

      {/* Main Viewport Container */}
      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 relative z-10 transition-[padding] duration-200 print:pl-0 ${
          sidebarPinned ? 'lg:pl-64' : 'lg:pl-20'
        }`}
      >
        {/* Topbar / Header */}
        <Header
          onMenuToggle={onSidebarToggle}
          currentView={currentView}
          onViewChange={onViewChange}
          onQuickAction={onQuickAction}
        />

        {/* Content Body */}
        <main className="p-3 sm:p-4 md:p-6 max-w-[1600px] w-full mx-auto flex-1 pb-24 lg:pb-12 print:p-0 print:max-w-none">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {!isFirstSetup && (
        <MobileBottomNav
          currentView={currentView}
          onViewChange={onViewChange}
          onQuickAction={onQuickAction}
        />
      )}

      {/* Unified Toasts */}
      <ToastContainer />
    </div>
  );
};
