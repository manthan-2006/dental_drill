import React from 'react';
import { ScreenId } from '../types/telemetry';

interface DesktopTopBarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onStartNewSession: () => void;
}

export const DesktopTopBar: React.FC<DesktopTopBarProps> = ({
  currentScreen,
  onNavigate,
  onStartNewSession,
}) => {
  if (currentScreen === 'splash') return null;

  const navItems: Array<{ id: ScreenId; label: string; activeMatch: ScreenId[] }> = [
    { id: 'welcome', label: 'Overview', activeMatch: ['welcome'] },
    { id: 'bluetooth', label: 'Bluetooth', activeMatch: ['bluetooth'] },
    {
      id: 'session-details',
      label: 'Session Setup',
      activeMatch: ['session-details', 'calibration'],
    },
    { id: 'live-monitoring', label: 'Live Monitor', activeMatch: ['live-monitoring'] },
    {
      id: 'post-session',
      label: 'Reports',
      activeMatch: ['post-session', 'angular-report'],
    },
  ];

  return (
    <header className="hidden lg:flex items-center justify-between gap-8 px-8 py-4 bg-surface-container-lowest border-b border-outline-variant sticky top-0 z-30">
      <button
        type="button"
        onClick={() => onNavigate('welcome')}
        className="font-display text-headline-md font-bold tracking-tight text-on-surface whitespace-nowrap shrink-0 hover:text-primary transition-colors cursor-pointer"
      >
        The Dental Drill
      </button>

      <nav className="flex items-center gap-6" aria-label="Primary clinical workflow">
        {navItems.map((item) => {
          const isActive = item.activeMatch.includes(currentScreen);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-primary border-b-2 border-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onStartNewSession}
          className="px-4 py-2 rounded-md text-xs font-semibold text-on-primary bg-primary hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Session
        </button>
      </div>
    </header>
  );
};
