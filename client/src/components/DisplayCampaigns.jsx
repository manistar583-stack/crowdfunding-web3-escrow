import React from "react";
import { useNavigate } from "react-router-dom";
import FundCard from "./FundCard";
import { loader } from "../assets";

const DisplayCampaigns = ({
  title,
  hideHeader = false,
  isLoading,
  campaigns,
  emptyMessage = "No campaigns found.",
  error = "",
}) => {
  const navigate = useNavigate();

  const handleNavigate = (campaign) => {
    navigate(`/campaign-details/${campaign.pId}`, { state: campaign });
  };

  return (
    <div>
      {!hideHeader && (
        <h1 className="font-display font-bold text-[22px] text-[#f3f5ef] text-left mb-5">
          {title} ({campaigns.length})
        </h1>
      )}

      {error && (
        <div className="mb-5 rounded-[14px] border border-red-400/35 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="w-full flex justify-center py-12">
          <img src={loader} alt="loading" className="w-[70px] h-[70px] object-contain" />
        </div>
      )}

      {!isLoading && !error && campaigns.length === 0 && (
        <div className="rounded-[20px] bg-[#121e18] border border-[rgba(226,239,226,0.09)] p-10 text-center">
          <p className="text-[14.5px] text-[#91a096]">{emptyMessage}</p>
        </div>
      )}

      {!isLoading && campaigns.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <FundCard
              key={campaign.pId}
              {...campaign}
              handleClick={() => handleNavigate(campaign)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default DisplayCampaigns;
