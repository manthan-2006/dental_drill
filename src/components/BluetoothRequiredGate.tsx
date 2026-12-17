import React from 'react';

interface BluetoothRequiredGateProps {
  title: string;
  description?: string;
  onGoToBluetooth: () => void;
  onBack?: () => void;
}

export const BluetoothRequiredGate: React.FC<BluetoothRequiredGateProps> = ({
  title,
  description = 'Real-time dental handpiece Bluetooth hardware must be connected before using this screen.',
  onGoToBluetooth,
  onBack,
}) => {
  return (
    <div className="min-h-screen lg:min-h-[calc(100vh-69px)] w-full bg-surface text-on-surface flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col items-center text-center gap-4 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            bluetooth_disabled
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] font-semibold text-error uppercase tracking-wider">
            Hardware Connection Required
          </span>
          <h1 className="font-headline text-[22px] leading-[28px] font-bold text-on-surface">
            {title}
          </h1>
          <p className="font-body text-[14px] leading-[20px] text-on-surface-variant">
            {description}
          </p>
        </div>

        <div className="w-full flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onGoToBluetooth}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-gradient-to-br from-on-primary-soft via-primary to-primary-container text-on-primary border-t border-secondary-container border-b-4 border-b-on-primary-soft shadow-md hover:brightness-110 active:scale-95 transition-all duration-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              bluetooth_searching
            </span>
            <span className="font-label text-[14px] font-semibold">
              Connect Bluetooth Handpiece
            </span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-md bg-surface-container-low text-on-surface border border-outline-variant hover:bg-primary-soft transition-colors text-[14px] font-semibold cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
