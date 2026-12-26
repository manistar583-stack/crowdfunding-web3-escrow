import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DisplayCampaigns, HeroCanvas3D } from "../components";
import { useStateContext } from "../context";
import { CAMPAIGN_CATEGORIES } from "../constants";
import { formatEth, getCampaignStatus, parseWeb3Error } from "../utils";

const Home = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortTab, setSortTab] = useState("all");

  const [seedBusy, setSeedBusy] = useState(false);
  const [seedStatus, setSeedStatus] = useState("");
  const {
    address,
    chainId,
    targetChainId,
    contractAddress,
    isContractConfigured,
    activeNetwork,
    getCampaigns,
    seedSampleCampaigns,
    searchQuery,
    setSearchQuery,
    setIsTestnetModalOpen,
  } = useStateContext();

  // Keyboard shortcut `/` to focus search input
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchCampaigns = async () => {
      if (!isContractConfigured) {
        setCampaigns([]);
        setError("");
        return;
      }

      setIsLoading(true);
      setError("");
      try {
        const data = await getCampaigns();
        if (active) setCampaigns(data);
      } catch (err) {
        if (active) {
          setError(
            `Unable to load campaigns from ${activeNetwork.name} (${activeNetwork.rpcUrl}). ${parseWeb3Error(err)}`
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchCampaigns();
    return () => {
      active = false;
    };
  }, [
    address,
    chainId,
    targetChainId,
    contractAddress,
    isContractConfigured,
    activeNetwork.name,
    activeNetwork.rpcUrl,
    getCampaigns,
  ]);

  const handleSeedFromHome = async () => {
    setError("");
    setSeedBusy(true);
    setSeedStatus("Starting...");
    try {
      await seedSampleCampaigns((msg) => setSeedStatus(msg));
      const data = await getCampaigns();
      setCampaigns(data);
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setSeedBusy(false);
      setSeedStatus("");
    }
  };

  const displayedCampaigns = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = campaigns.filter((campaign) => {
      const matchesCategory =
        selectedCategory === "All" || campaign.category === selectedCategory;
      const matchesQuery =
        !query ||
        campaign.title.toLowerCase().includes(query) ||
        campaign.description.toLowerCase().includes(query) ||
        campaign.category.toLowerCase().includes(query) ||
        campaign.creatorName.toLowerCase().includes(query) ||
        campaign.owner.toLowerCase().includes(query);

      if (!matchesCategory || !matchesQuery) return false;

      if (sortTab === "ending") {
        return getCampaignStatus(campaign).code === "active";
      }
      return true;
    });

    if (sortTab === "ending") {
      return [...filtered].sort((a, b) => Number(a.deadline) - Number(b.deadline));
    }
    if (sortTab === "funded") {
      return [...filtered].sort(
        (a, b) => Number(b.amountCollected) - Number(a.amountCollected)
      );
    }
    return filtered;
  }, [campaigns, selectedCategory, sortTab, searchQuery]);

  const totalRaised = useMemo(
    () => campaigns.reduce((sum, c) => sum + Number(c.amountCollected || 0), 0),
    [campaigns]
  );

  const scrollToDiscover = () => {
    document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero Panel with 3D Three.js Lime Coin */}
      <section className="hero-panel-surface rounded-[26px] p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="hero-dot-grid absolute inset-y-0 right-0 w-full lg:w-3/5 pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <p className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#b7f36b]">
              <span>✳</span> Community-Powered Change
            </p>

            <h1 className="font-display font-extrabold text-[42px] sm:text-[56px] xl:text-[62px] leading-[1.03] tracking-[-2.6px] text-[#f3f5ef]">
              Small acts.
              <br />
              <span className="text-[#b7f36b]">Lasting change.</span>
            </h1>

            <p className="text-[15.5px] text-[#91a096] leading-[1.65] max-w-[490px]">
              Back community projects, student ventures, social causes, and creative work directly
              with zero middlemen. Smart contract escrow verifies targets and deadlines—creators
              withdraw when funded, supporters claim refunds otherwise.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <button
                type="button"
                onClick={scrollToDiscover}
                className="inline-flex items-center gap-2 rounded-full bg-[#b7f36b] hover:bg-[#c6fa82] text-[#0c1511] font-semibold text-[14px] px-6 py-3.5 shadow-lime transition"
              >
                <span>Explore campaigns</span>
                <span>↘</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/create-campaign")}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#f3f5ef] hover:text-[#b7f36b] transition"
              >
                <span>Start a campaign</span>
                <span>→</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-[12.5px] text-[#91a096]">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#78d7a2]">✓</span> {activeNetwork.shortName} · Test ETH only
              </span>
              <button
                type="button"
                onClick={() => setIsTestnetModalOpen(true)}
                className="text-[#b7f36b] font-medium hover:underline"
              >
                Get test ETH ↗
              </button>
            </div>
          </div>

          {/* Right 3D Coin & Floating Glass Badges */}
          <div className="lg:col-span-6 relative flex flex-col items-center justify-center min-h-[300px] sm:min-h-[350px]">
            <div className="art-glow absolute w-[310px] h-[310px] rounded-full pointer-events-none" />

            {/* Floating top-right glass badge */}
            <div
              className="floating-badge float-slow hidden sm:block absolute top-3 right-2 xl:right-6 z-20 rounded-[14px] px-4 py-2.5 max-w-[195px]"
              style={{ "--badge-rot": "3deg", transform: "rotate(3deg)" }}
            >
              <p className="font-display font-bold text-[12.5px] text-[#f3f5ef]">Good grows here</p>
              <p className="text-[11px] text-[#91a096] mt-0.5">One community. Big impact.</p>
            </div>

            {/* Live Three.js Coin Scene */}
            <div className="relative z-10 w-full max-w-[420px]">
              <HeroCanvas3D />
            </div>

            {/* Floating bottom-left glass badge */}
            <div
              className="floating-badge float-slow-delayed hidden sm:block absolute bottom-8 left-2 xl:left-4 z-20 rounded-[14px] px-4 py-2.5 max-w-[215px]"
              style={{ "--badge-rot": "-2deg", transform: "rotate(-2deg)" }}
            >
              <p className="font-display font-bold text-[12.5px] text-[#b7f36b]">
                100% transparent ✓
              </p>
              <p className="text-[11px] text-[#91a096] mt-0.5">
                Escrow & IPFS verified on Ethereum
              </p>
            </div>

            <p className="self-end text-[10.5px] tracking-[0.16em] uppercase text-[#64746a] font-semibold mt-1 pr-2">
              01 / GIVE WITH PURPOSE
            </p>
          </div>
        </div>
      </section>

      {/* Impact Stats Strip */}
      <section className="rounded-[20px] bg-[#121e18]/90 border border-[rgba(226,239,226,0.09)] px-6 py-5 flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-8 sm:gap-12">
          <div>
            <p className="font-display font-extrabold text-[26px] tracking-[-0.8px] text-[#f3f5ef] leading-none">
              {campaigns.length}
            </p>
            <p className="text-[12.5px] text-[#91a096] mt-1.5">Community campaigns</p>
          </div>
          <div className="h-9 w-px bg-[rgba(226,239,226,0.09)] hidden sm:block" />
          <div>
            <p className="font-display font-extrabold text-[26px] tracking-[-0.8px] text-[#f3f5ef] leading-none">
              {formatEth(totalRaised, 4)} <span className="text-[15px] text-[#b7f36b]">ETH</span>
            </p>
            <p className="text-[12.5px] text-[#91a096] mt-1.5">Raised by the community</p>
          </div>
          <div className="h-9 w-px bg-[rgba(226,239,226,0.09)] hidden sm:block" />
          <div>
            <p className="font-display font-extrabold text-[22px] tracking-[-0.5px] text-[#f3f5ef] leading-none">
              Open &amp; global
            </p>
            <p className="text-[12.5px] text-[#91a096] mt-1.5">Solidity escrow · 0% platform fee</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsTestnetModalOpen(true)}
          className="inline-flex items-center gap-2 text-[12.5px] text-[#78d7a2] font-medium hover:underline"
        >
          <span className="w-2 h-2 rounded-full bg-[#78d7a2] pulse-dot" />
          <span>{activeNetwork.shortName}</span>
        </button>
      </section>

      {/* Contract Deployment Notice */}
      {!isContractConfigured && (
        <div className="rounded-[18px] border border-amber-400/30 bg-amber-400/10 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h4 className="font-semibold text-amber-200 text-sm">
              Ready to deploy on {activeNetwork.name} (Chain ID {targetChainId})
            </h4>
            <p className="text-xs text-[#d6dfd8] mt-1 leading-relaxed">
              {targetChainId === 11155111
                ? "Click Open Testnet Hub to deploy the escrow contract in 1 click using MetaMask (or paste your deployed 0x... Sepolia address) so you can create and fund campaigns right away."
                : "Run `npm run node` and `npm run deploy:local` inside web3/ to test locally."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsTestnetModalOpen(true)}
            className="rounded-full bg-[#b7f36b] px-4 py-2 text-xs font-bold text-[#0c1511] hover:bg-[#c6fa82] transition shrink-0"
          >
            Open Testnet Hub
          </button>
        </div>
      )}

      {/* Discover Section */}
      <section id="discover" className="pt-4 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#78d7a2] font-semibold mb-1.5">
              Find Your Why
            </p>
            <h2 className="font-display font-extrabold text-[30px] sm:text-[36px] tracking-[-1.2px] text-[#f3f5ef] leading-tight">
              Good things start with you.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full bg-[#121e18] border border-[rgba(226,239,226,0.1)] px-4 py-2.5 w-full sm:w-[250px] focus-within:border-[#b7f36b]/45 transition">
              <svg className="w-4 h-4 text-[#64746a] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find a cause..."
                className="bg-transparent text-[13.5px] text-[#f3f5ef] placeholder:text-[#64746a] outline-none w-full min-w-0"
              />
              <kbd className="hidden sm:inline-block rounded bg-white/5 border border-white/10 px-1.5 py-0.5 text-[10px] text-[#64746a]">
                /
              </kbd>
            </div>
          </div>
        </div>

        {/* Sort Tabs + Count */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(226,239,226,0.08)] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "All campaigns" },
              { id: "ending", label: "Ending soon" },
              { id: "funded", label: "Most funded" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSortTab(tab.id)}
                className={`rounded-full px-4 py-2 text-[13px] font-medium transition ${
                  sortTab === tab.id
                    ? "bg-[#b7f36b] text-[#0c1511] font-semibold"
                    : "bg-[#121e18] text-[#91a096] border border-[rgba(226,239,226,0.09)] hover:text-[#f3f5ef]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-[13px] text-[#91a096]">
            {displayedCampaigns.length}{" "}
            {displayedCampaigns.length === 1 ? "story" : "stories"} to explore
          </p>
        </div>

        {/* Abstract Category Pills */}
        <div className="flex flex-wrap gap-2">
          {["All", ...CAMPAIGN_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                selectedCategory === category
                  ? "bg-[#17241d] text-[#b7f36b] border border-[#b7f36b]/40"
                  : "bg-transparent text-[#91a096] border border-[rgba(226,239,226,0.08)] hover:text-[#f3f5ef] hover:border-[rgba(226,239,226,0.2)]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {isContractConfigured && !isLoading && campaigns.length === 0 && (
          <div className="mb-6 rounded-[18px] border border-[#b7f36b]/25 bg-[#121e18] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h4 className="font-display font-bold text-[#f3f5ef] text-base">
                Your {activeNetwork.shortName} contract is live and ready!
              </h4>
              <p className="text-xs text-[#91a096] mt-1">
                Seed the 4 sample campaigns (with photorealistic cover images) in one flow, or create your own.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={seedBusy}
                onClick={handleSeedFromHome}
                className="rounded-full bg-[#b7f36b] px-5 py-2.5 text-xs font-bold text-[#0c1511] hover:bg-[#c6fa82] disabled:opacity-60"
              >
                {seedBusy ? seedStatus || "Creating..." : "Seed 4 Sample Campaigns"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/create-campaign")}
                className="rounded-full bg-white/10 px-5 py-2.5 text-xs font-semibold text-[#f3f5ef] hover:bg-white/15"
              >
                + Create Your Own
              </button>
            </div>
          </div>
        )}

        <DisplayCampaigns
          title=""
          hideHeader
          isLoading={isLoading}
          campaigns={displayedCampaigns}
          error={error}
          emptyMessage={
            !isContractConfigured
              ? "Deploy the smart contract on this network to start exploring and funding campaigns."
              : searchQuery || selectedCategory !== "All" || sortTab !== "all"
              ? "No campaigns match your filters."
              : "No campaigns created yet. Connect your wallet and launch the first campaign!"
          }
        />
      </section>
    </div>
  );
};

export default Home;
