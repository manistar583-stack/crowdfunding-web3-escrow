import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CustomButton, DisplayCampaigns } from "../components";
import { useStateContext } from "../context";
import { parseWeb3Error } from "../utils";

const Profile = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "backed" ? "backed" : "created";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdCampaigns, setCreatedCampaigns] = useState([]);
  const [backedCampaigns, setBackedCampaigns] = useState([]);

  const { address, connect, getUserCampaigns, getBackedCampaigns, searchQuery, setSearchQuery } = useStateContext();

  useEffect(() => {
    setActiveTab(searchParams.get("tab") === "backed" ? "backed" : "created");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      if (!address) {
        setCreatedCampaigns([]);
        setBackedCampaigns([]);
        return;
      }

      setIsLoading(true);
      setError("");
      try {
        const [created, backed] = await Promise.all([
          getUserCampaigns(),
          getBackedCampaigns(),
        ]);
        if (active) {
          setCreatedCampaigns(created);
          setBackedCampaigns(backed);
        }
      } catch (err) {
        if (active) setError(parseWeb3Error(err));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [address, getUserCampaigns, getBackedCampaigns]);

  const filterList = (list) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return list;
    return list.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query)
    );
  };

  const displayedCreated = useMemo(() => filterList(createdCampaigns), [createdCampaigns, searchQuery]);
  const displayedBacked = useMemo(() => filterList(backedCampaigns), [backedCampaigns, searchQuery]);

  if (!address) {
    return (
      <div className="glass-panel rounded-[24px] p-12 flex flex-col items-center text-center gap-4">
        <h2 className="font-display font-bold text-[24px] text-[#f3f5ef]">
          Connect your wallet to view your activity
        </h2>
        <p className="text-[14.5px] text-[#91a096] max-w-md">
          Track campaigns you launched, withdraw funds when targets are met, or claim refunds for projects you backed.
        </p>
        <CustomButton
          btnType="button"
          title="Connect Wallet"
          styles="bg-[#b7f36b] hover:bg-[#c6fa82] shadow-lime mt-2 px-7"
          handleClick={() => connect().catch(() => {})}
        />
      </div>
    );
  }

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "backed" ? { tab: "backed" } : {});
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#78d7a2] font-semibold mb-1">
          Your Workspace
        </p>
        <h1 className="font-display font-extrabold text-[30px] tracking-[-1px] text-[#f3f5ef]">
          My profile
        </h1>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => switchTab("created")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition ${
              activeTab === "created"
                ? "bg-[#b7f36b] text-[#0c1511]"
                : "bg-[#121e18] text-[#91a096] border border-[rgba(226,239,226,0.09)] hover:text-[#f3f5ef]"
            }`}
          >
            My campaigns ({createdCampaigns.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab("backed")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition ${
              activeTab === "backed"
                ? "bg-[#b7f36b] text-[#0c1511]"
                : "bg-[#121e18] text-[#91a096] border border-[rgba(226,239,226,0.09)] hover:text-[#f3f5ef]"
            }`}
          >
            My contributions ({backedCampaigns.length})
          </button>
        </div>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="text-xs rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-[#b7f36b] hover:bg-white/10"
          >
            Filtered by &ldquo;{searchQuery}&rdquo; · Clear ✕
          </button>
        )}
      </div>

      {activeTab === "created" ? (
        <DisplayCampaigns
          title="My campaigns"
          hideHeader
          isLoading={isLoading}
          campaigns={displayedCreated}
          error={error}
          emptyMessage="You have not created any campaigns yet."
        />
      ) : (
        <DisplayCampaigns
          title="Campaigns you backed"
          hideHeader
          isLoading={isLoading}
          campaigns={displayedBacked}
          error={error}
          emptyMessage="You have not contributed to any campaigns yet."
        />
      )}
    </div>
  );
};

export default Profile;
