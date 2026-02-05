import { useState } from 'react';
import { WalletConnectButton } from './components/WalletConnectButton';
import { NETWORK } from './utils/constants';
import { WalletContextProvider } from './components/WalletContextProvider';
import { DcaForm } from './components/DcaForm';
import { Dashboard } from './components/Dashboard';
import { Bot, LineChart } from 'lucide-react';


const DevnetBanner = () => {
  return NETWORK === 'devnet' ? (
    <div className="bg-yellow-600/20 border-b border-yellow-500/30 text-yellow-400 text-xs font-bold py-1 text-center tracking-widest uppercase">
      ⚠️ Development Mode: TESTNET (Devnet) ⚠️
    </div>
  ) : null;
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'create' | 'dashboard'>('create');

  return (
    <WalletContextProvider>
      <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans selection:bg-purple-500 selection:text-white relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/20 rounded-full blur-[120px]"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 rounded-full blur-[120px]"></div>
        </div>

        <DevnetBanner />

        <header className="border-b border-gray-800 bg-gray-900/60 backdrop-blur-xl sticky top-0 z-50">
          <div className="container mx-auto px-4 h-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-tr from-purple-500 to-pink-500 p-2.5 rounded-xl shadow-lg shadow-purple-500/20">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                  Solana DCA Bot
                </h1>
                <span className="text-[10px] text-purple-400 font-medium tracking-wider">POWERED BY JUPITER API</span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex bg-gray-800/50 p-1 rounded-xl border border-gray-700/50">
              <button
                onClick={() => setActiveTab('create')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${activeTab === 'create' ? 'bg-gray-700 text-white shadow-lg' : 'text-gray-400 hover:text-gray-200'}`}
              >
                Create Strategy
              </button>
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-gray-700 text-white shadow-lg' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <LineChart className="w-4 h-4" />
                Active Strategies
              </button>
            </nav>

            <WalletConnectButton />
          </div>

          {/* Mobile Nav */}
          <div className="md:hidden flex border-t border-gray-800">
            <button
              onClick={() => setActiveTab('create')}
              className={`flex-1 py-3 text-sm font-medium ${activeTab === 'create' ? 'text-purple-400 bg-gray-800/50' : 'text-gray-500'}`}
            >
              Create
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 py-3 text-sm font-medium ${activeTab === 'dashboard' ? 'text-purple-400 bg-gray-800/50' : 'text-gray-500'}`}
            >
              Dashboard
            </button>
          </div>
        </header>

        <main className="flex-grow container mx-auto px-4 py-12 relative z-10 flex flex-col items-center">
          {activeTab === 'create' ? (
            <div className="w-full max-w-4xl space-y-10">
              <div className="text-center space-y-4">
                <h2 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-200 to-purple-400 tracking-tight">
                  Automate your strategy.
                </h2>
                <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
                  Dollar-Cost Averaging made simple on Solana. <br />
                  <span className="text-gray-500">Secure, automated, and non-custodial.</span>
                </p>
              </div>
              <DcaForm />
            </div>
          ) : (
            <div className="w-full max-w-6xl">
              <Dashboard />
            </div>
          )}
        </main>

        <footer className="border-t border-gray-800 bg-gray-900/80 backdrop-blur-md py-8 mt-auto relative z-10">
          <div className="container mx-auto px-4 text-center text-gray-500 text-sm flex flex-col gap-2">
            <p>© 2024 Solana DCA Bot. Open Source Software.</p>
            <p className="text-xs text-gray-600">Built with ❤️ using generic-dca-api and Jupiter SDK</p>
          </div>
        </footer>
      </div>
    </WalletContextProvider>
  );
}
