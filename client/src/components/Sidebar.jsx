import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStateContext } from "../context";

const SidebarIcon = ({ name }) => {
  if (name === "dashboard") {
    return (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="3" width="7" height="7" rx="1.8" />
        <rect x="14" y="3" width="7" height="7" rx="1.8" />
        <rect x="3" y="14" width="7" height="7" rx="1.8" />
        <rect x="14" y="14" width="7" height="7" rx="1.8" />
      </svg>
    );
  }
  if (name === "campaign") {
    return (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "contributions") {
    return (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "profile") {
    return (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { address, disconnect, activeNetwork, isWrongNetwork, setIsTestnetModalOpen } =
    useStateContext();

  const currentPathWithSearch = `${location.pathname}${location.search}`;

  const links = [
    { name: "dashboard", label: "Discover", link: "/" },
    { name: "campaign", label: "Create a campaign", link: "/create-campaign" },
    { name: "contributions", label: "My contributions", link: "/profile?tab=backed" },
    { name: "profile", label: "My profile", link: "/profile" },
  ];

  return (
    <aside className="sidebar-surface w-[238px] shrink-0 h-screen sticky top-0 hidden lg:flex flex-col justify-between px-5 py-6 z-20">
      <div>
        {/* Brand Lockup */}
        <Link to="/" className="flex items-center gap-3 mb-9 group">
          <div className="w-10 h-10 rounded-[12px] bg-[#b7f36b] text-[#0c1511] flex items-center justify-center shadow-lime transition group-hover:scale-105">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 2L4 6.5v11L12 22l8-4.5v-11L12 2Z" strokeLinejoin="round" />
              <path d="M12 8v8M8.5 10l3.5-2 3.5 2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <span className="font-display font-extrabold text-[19px] tracking-[-0.6px] text-[#f3f5ef] block leading-none">
              Crowdfunding
            </span>
            <span className="text-[11px] text-[#78d7a2] font-medium">Web3 · IPFS Escrow</span>
          </div>
        </Link>

        {/* Workspace Nav */}
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#64746a] font-semibold px-3 mb-3">
          Workspace
        </p>

        <nav className="flex flex-col gap-1.5">
          {links.map((item) => {
            const isActive =
              item.link === "/"
                ? location.pathname === "/"
                : currentPathWithSearch === item.link ||
                  (item.name === "profile" &&
                    location.pathname === "/profile" &&
                    !location.search);

            return (
              <button
                key={item.name}
                type="button"
                onClick={() => navigate(item.link)}
                className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-[12px] text-[14px] font-medium transition ${
                  isActive
                    ? "nav-active-lime"
                    : "text-[#91a096] border border-transparent hover:text-[#f3f5ef] hover:bg-white/[0.04]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={isActive ? "text-[#b7f36b]" : "text-[#64746a]"}>
                    <SidebarIcon name={item.name} />
                  </span>
                  <span>{item.label}</span>
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#b7f36b] shadow-[0_0_8px_#b7f36b]" />
                )}
              </button>
            );
          })}

          {address && (
            <button
              type="button"
              onClick={() => {
                disconnect();
                navigate("/");
              }}
              className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-[12px] text-[14px] font-medium text-[#91a096] hover:text-red-300 hover:bg-red-500/10 transition mt-2"
            >
              <SidebarIcon name="logout" />
              <span>Disconnect wallet</span>
            </button>
          )}
        </nav>
      </div>

      {/* Bottom Network Status Card */}
      <button
        type="button"
        onClick={() => setIsTestnetModalOpen(true)}
        className="w-full text-left rounded-[16px] bg-[#17241d]/90 border border-[rgba(226,239,226,0.09)] p-4 hover:border-[#b7f36b]/35 transition group"
      >
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isWrongNetwork ? "bg-amber-400" : "bg-[#78d7a2] pulse-dot"
            }`}
          />
          <span className="text-[13px] font-semibold text-[#f3f5ef] group-hover:text-[#b7f36b] transition">
            {isWrongNetwork ? "Wrong network" : activeNetwork.shortName}
          </span>
        </div>
        <p className="text-[11px] text-[#78d7a2] font-medium mb-2">
          Ethereum network · Faucets ↗
        </p>
        <p className="text-[11px] text-[#91a096] leading-relaxed">
          Transparent giving, powered by Web3 escrow & IPFS.
        </p>
      </button>
    </aside>
  );
};

export default Sidebar;
