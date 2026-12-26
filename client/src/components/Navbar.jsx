import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStateContext } from "../context";
import { formatEth, shortenAddress } from "../utils";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [toggleDrawer, setToggleDrawer] = useState(false);
  const {
    address,
    balance,
    activeNetwork,
    isWrongNetwork,
    setIsTestnetModalOpen,
    connect,
    disconnect,
    isConnecting,
  } = useStateContext();

  const handleConnect = async () => {
    try {
      await connect();
    } catch {
      // Error surfaced via banner
    }
  };

  const mobileLinks = [
    { label: "Discover", link: "/" },
    { label: "Create a campaign", link: "/create-campaign" },
    { label: "My contributions", link: "/profile?tab=backed" },
    { label: "My profile", link: "/profile" },
  ];

  return (
    <header className="flex items-center justify-between gap-4 py-5 mb-4 border-b border-[rgba(226,239,226,0.08)]">
      {/* Left tagline / mobile brand */}
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/" className="flex lg:hidden items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-[10px] bg-[#b7f36b] text-[#0c1511] flex items-center justify-center font-display font-extrabold text-sm">
            C
          </div>
          <span className="font-display font-extrabold text-[17px] tracking-[-0.5px] text-[#f3f5ef] hidden sm:inline">
            Crowdfunding
          </span>
        </Link>
        <p className="hidden lg:block text-[13.5px] text-[#91a096] truncate">
          Good things happen when we give together
        </p>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setIsTestnetModalOpen(true)}
          className={`hidden sm:inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium border transition ${
            isWrongNetwork
              ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
              : "bg-[#121e18] border-[rgba(226,239,226,0.1)] text-[#f3f5ef] hover:border-[#b7f36b]/40"
          }`}
          title="Switch network or get free Sepolia ETH"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isWrongNetwork ? "bg-amber-400" : "bg-[#78d7a2] pulse-dot"
            }`}
          />
          <span>{isWrongNetwork ? "Wrong network" : activeNetwork.shortName}</span>
        </button>

        {address ? (
          <>
            <button
              type="button"
              onClick={() => setIsTestnetModalOpen(true)}
              className="hidden md:inline-flex items-center gap-2 rounded-full bg-[#121e18] border border-[rgba(226,239,226,0.1)] px-3.5 py-2 text-[12px] text-[#f3f5ef] hover:border-[#b7f36b]/40 transition"
              title={address}
            >
              <span className="text-[#b7f36b] font-semibold">{formatEth(balance, 3)} ETH</span>
              <span className="text-[#91a096]">{shortenAddress(address)}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/create-campaign")}
              className="rounded-full bg-[#b7f36b] hover:bg-[#c6fa82] text-[#0c1511] font-semibold text-[13px] px-4 sm:px-5 py-2.5 shadow-lime transition whitespace-nowrap"
            >
              + Create
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={isConnecting}
            onClick={handleConnect}
            className="rounded-full bg-[#b7f36b] hover:bg-[#c6fa82] text-[#0c1511] font-semibold text-[13px] px-4 sm:px-5 py-2.5 shadow-lime transition disabled:opacity-60 whitespace-nowrap"
          >
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}

        <Link
          to="/profile"
          title="My profile"
          aria-label="My profile"
          className="w-10 h-10 rounded-full bg-[#121e18] border border-[rgba(226,239,226,0.12)] flex items-center justify-center text-[#91a096] hover:text-[#b7f36b] hover:border-[#b7f36b]/40 transition shrink-0"
        >
          <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
            <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" strokeLinejoin="round" />
          </svg>
        </Link>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setToggleDrawer((prev) => !prev)}
          aria-label="Toggle menu"
          className="lg:hidden w-10 h-10 rounded-full bg-[#121e18] border border-[rgba(226,239,226,0.12)] flex items-center justify-center text-[#f3f5ef]"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {toggleDrawer ? (
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer */}
      {toggleDrawer && (
        <div className="lg:hidden fixed inset-x-4 top-[78px] z-40 rounded-[18px] glass-panel p-4 shadow-secondary">
          <div className="flex flex-col gap-1">
            {mobileLinks.map((item) => {
              const active = location.pathname + location.search === item.link;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setToggleDrawer(false);
                    navigate(item.link);
                  }}
                  className={`text-left px-4 py-3 rounded-[12px] text-sm font-medium ${
                    active ? "nav-active-lime" : "text-[#91a096] hover:bg-white/5 hover:text-[#f3f5ef]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setToggleDrawer(false);
                setIsTestnetModalOpen(true);
              }}
              className="text-left px-4 py-3 rounded-[12px] text-sm font-medium text-[#78d7a2] hover:bg-white/5"
            >
              {activeNetwork.shortName} · Testnet Guide & Faucets ↗
            </button>
            {address && (
              <button
                type="button"
                onClick={() => {
                  setToggleDrawer(false);
                  disconnect();
                }}
                className="text-left px-4 py-3 rounded-[12px] text-sm font-medium text-red-300 hover:bg-red-500/10"
              >
                Disconnect wallet
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
