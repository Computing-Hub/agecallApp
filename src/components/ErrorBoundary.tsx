import React from 'react';

/**
 * Last line of defence for an app used unsupervised.
 *
 * Without this, any render error leaves an elderly user staring at a blank white screen with
 * no way back and no way to reach help. The fallback is deliberately enormous, offers a
 * reload, and surfaces a direct dial link for the configured emergency contact — read
 * straight from storage, because React state is exactly what has just failed.
 */
interface ErrorBoundaryState {
  error: Error | null;
}

const FALLBACK_EMERGENCY_NUMBERS = ['999', '112', '911'];

/** Pull an emergency number out of saved contacts without depending on app state. */
function findEmergencyNumber(): string {
  try {
    const saved = localStorage.getItem('agecall_contacts');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const match = parsed.find(
          (c) => c && (c.isEmergency || FALLBACK_EMERGENCY_NUMBERS.includes(String(c.phone)))
        );
        if (match?.phone) return String(match.phone);
      }
    }
  } catch {
    // Storage may be unavailable or corrupt — that could even be the cause of the crash.
  }
  return FALLBACK_EMERGENCY_NUMBERS[0];
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('AgeCall crashed:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const emergencyNumber = findEmergencyNumber();

    return (
      <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-6 gap-8">
        <h1 className="text-4xl sm:text-5xl font-black text-center leading-tight">
          Something went wrong
        </h1>
        <p className="text-xl sm:text-2xl font-bold text-center max-w-xl">
          The app needs to restart. Your contacts are saved.
        </p>

        <button
          onClick={this.handleReload}
          className="w-full max-w-md py-8 rounded-3xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-3xl font-black shadow-2xl focus:outline-none focus:ring-4 focus:ring-emerald-300"
        >
          RESTART APP
        </button>

        <a
          href={`tel:${emergencyNumber}`}
          className="w-full max-w-md py-8 rounded-3xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-3xl font-black shadow-2xl text-center focus:outline-none focus:ring-4 focus:ring-red-300"
        >
          CALL {emergencyNumber} FOR HELP
        </a>

        {/* Collapsed by default: useful to a caregiver, meaningless to the user. */}
        <details className="w-full max-w-md text-xs text-slate-500">
          <summary className="cursor-pointer font-bold">Technical details</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words font-mono">
            {error.message}
          </pre>
        </details>
      </div>
    );
  }
}
