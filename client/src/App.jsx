import { Route, Routes } from "react-router-dom";
import { CampaignDetails, CreateCampaign, Home, Profile } from "./pages";
import { BlockchainScene, Navbar, Sidebar, TestnetModal } from "./components";
import { useStateContext } from "./context";
import { shortenAddress } from "./utils";

const App = () => {
  const {
    isWrongNetwork,
    activeNetwork,
    switchToTargetNetwork,
    walletError,
    setWalletError,
    lastTx,
    setLastTx,
    isTestnetModalOpen,
    setIsTestnetModalOpen,
  } = useStateContext();

  return (
    <div className="relative min-h-screen flex bg-[#0c1511] text-[#f3f5ef]">
      {/* Subtle 3D floating sage/mint/lime constellation background */}
      <BlockchainScene />

      {/* Left Workspace Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-10 flex flex-col">
        <Navbar />

        {isWrongNetwork && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            <span>
              Connected wallet is on the wrong network. Switch to{" "}
              <strong>{activeNetwork.name}</strong> (Chain ID {activeNetwork.chainId}) to send
              transactions.
            </span>
            <button
              type="button"
              onClick={() => switchToTargetNetwork().catch(() => {})}
              className="rounded-full bg-amber-400 px-4 py-1.5 font-semibold text-[#0c1511] hover:bg-amber-300 transition text-xs"
            >
              Switch Network
            </button>
          </div>
        )}

        {walletError && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <span>{walletError}</span>
            <div className="flex items-center gap-3 shrink-0">
              {walletError.toLowerCase().includes("not detected") && (
                <>
                  <a
                    href="https://metamask.io/download/"
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#b7f36b] px-3 py-1 text-xs font-bold text-[#0c1511] hover:bg-[#c6fa82]"
                  >
                    Install MetaMask ↗
                  </a>
                  <a
                    href={`https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`}
                    className="text-xs font-semibold text-[#b7f36b] hover:underline sm:hidden"
                  >
                    Open in MetaMask App
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => setWalletError("")}
                className="text-red-300 hover:text-white font-semibold text-xs"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {lastTx && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#b7f36b]/35 bg-[#b7f36b]/10 px-4 py-3 text-sm text-[#e8f9cf]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#b7f36b]" />
              <strong>{lastTx.action}</strong>
              <span className="text-[#91a096]">on {lastTx.networkName}</span>
              {lastTx.explorerUrl ? (
                <a
                  href={lastTx.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#b7f36b] underline hover:text-white font-medium"
                >
                  View on Etherscan ({shortenAddress(lastTx.hash)}) ↗
                </a>
              ) : (
                <code className="text-xs text-[#b7f36b]">{shortenAddress(lastTx.hash)}</code>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLastTx(null)}
              className="text-xs text-[#91a096] hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/create-campaign" element={<CreateCampaign />} />
            <Route path="/campaign-details/:id" element={<CampaignDetails />} />
          </Routes>
        </main>

        <footer className="mt-16 py-8 border-t border-[rgba(226,239,226,0.09)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-display font-bold text-[18px] text-[#f3f5ef] tracking-[-0.4px]">
              Make good things possible.
            </p>
            <p className="text-[12px] text-[#64746a] mt-1 max-w-2xl leading-relaxed">
              Crowdfunding · Built with care on Ethereum Solidity escrow, IPFS content identifiers,
              React, Web3.js & Three.js. Dependability rests on secure contract code, safe wallet
              use, network availability, and truthful information from creators.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsTestnetModalOpen(true)}
            className="text-[12.5px] font-medium text-[#b7f36b] hover:underline shrink-0"
          >
            Testnet guide & faucets ↗
          </button>
        </footer>
      </div>

      <TestnetModal
        isOpen={isTestnetModalOpen}
        onClose={() => setIsTestnetModalOpen(false)}
      />
    </div>
  );
};

export default App;
