import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (!isInstallable && !isIOS && !isAndroid) {
    return null;
  }

  const label = isInstallable
    ? 'Install App'
    : isIOS
      ? 'Install on iOS'
      : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-soft border border-primary text-on-primary-soft hover:bg-secondary-container transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0'
            : 'min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary-soft border border-outline-variant text-on-primary-soft hover:bg-secondary-container transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
          install_mobile
        </span>
        <span className="font-label text-[12px] font-semibold">{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-surface-container-lowest border border-outline-variant p-6 shadow-xl flex flex-col gap-4 text-left">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    install_mobile
                  </span>
                </div>
                <div>
                  <h3
                    id="pwa-install-guide-title"
                    className="font-headline text-[18px] font-semibold text-on-surface"
                  >
                    {isIOS ? 'Install on iPhone / iPad' : 'Install on Android'}
                  </h3>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    Add The Dental Drill to your home screen
                  </p>
                </div>
              </div>
            </div>

            {isIOS ? (
              <ol className="flex flex-col gap-2 text-[14px] text-on-surface leading-relaxed list-decimal list-inside bg-surface-container-low rounded-xl p-3.5">
                <li>
                  Open the app link in <strong>Safari</strong>.
                </li>
                <li>
                  Tap the <strong>Share</strong> button in the Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-2 text-[14px] text-on-surface leading-relaxed list-decimal list-inside bg-surface-container-low rounded-xl p-3.5">
                <li>
                  Open the app link directly in <strong>Chrome</strong>.
                </li>
                <li>
                  Tap the <strong>⋮ Menu</strong> in the top-right corner.
                </li>
                <li>
                  Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
