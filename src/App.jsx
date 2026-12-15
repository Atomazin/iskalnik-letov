import React from 'react';
import { useFlightFinder } from './data/flightEngine';
import ThemeAdriaticAtelier from './themes/ThemeAdriaticAtelier';
import SharedModals from './components/SharedModals';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Nepričakovana napaka pri izrisu strani.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F1E7] text-[#1F1A15] flex items-center justify-center p-6 font-jakarta">
          <div className="max-w-md w-full bg-[#FFFDF9] rounded-[28px] border border-[#E2D9C5] p-8 shadow-xl space-y-4 text-center">
            <h1 className="font-editorial text-2xl font-semibold">Prišlo je do napake v prikazu</h1>
            <p className="text-xs text-[#6E6253]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-6 py-2.5 rounded-full bg-[#C85A32] hover:bg-[#B24B25] text-white text-xs font-bold transition"
            >
              Ponovno naloži aplikacijo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function FlightAtelierShell() {
  const engine = useFlightFinder();

  return (
    <div className="relative min-h-screen w-full">
      <ThemeAdriaticAtelier engine={engine} />
      <SharedModals engine={engine} />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <FlightAtelierShell />
    </AppErrorBoundary>
  );
}
