import React, { useRef, useState } from "react";
import { thirdweb } from "../assets";
import { resolveIpfsUrl } from "../services/ipfs";
import {
  calculateBarPercentage,
  formatEth,
  getCampaignStatus,
  shortenAddress,
  timeLeftLabel,
} from "../utils";

const FundCard = ({
  owner,
  creatorName,
  title,
  category,
  description,
  target,
  deadline,
  amountCollected,
  image,
  withdrawn,
  myContribution,
  handleClick,
}) => {
  const cardRef = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, active: false });

  const status = getCampaignStatus({ deadline, target, amountCollected, withdrawn });
  const progress = calculateBarPercentage(target, amountCollected);
  const imageUrl = resolveIpfsUrl(image);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 7,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, active: false });
  };

  return (
    <div style={{ perspective: "1000px" }} className="w-full">
      <article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) ${
            tilt.active ? "translateY(-4px)" : "translateY(0)"
          }`,
        }}
        className="glass-card-3d rounded-[20px] overflow-hidden cursor-pointer flex flex-col h-full group"
      >
        {/* Cover Image */}
        <div className="relative h-[176px] w-full bg-gradient-to-br from-[#172820] to-[#0f1914] overflow-hidden shrink-0">
          {imageUrl && !imgFailed ? (
            <img
              src={imageUrl}
              alt={title}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#64746a] gap-2">
              <div className="w-11 h-11 rounded-full border border-[#b7f36b]/25 flex items-center justify-center text-[#b7f36b] font-display font-bold">
                C
              </div>
              <span className="text-[11px] uppercase tracking-wider">IPFS Project</span>
            </div>
          )}

          {/* Category Pill */}
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#0c1511]/75 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#f3f5ef]">
            <svg className="w-3 h-3 text-[#b7f36b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
            </svg>
            {(category || "Community").split(" ")[0]}
          </span>

          {/* Corner Arrow */}
          <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-[#0c1511]/75 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#f3f5ef] text-xs group-hover:bg-[#b7f36b] group-hover:text-[#0c1511] group-hover:border-[#b7f36b] transition">
            ↗
          </span>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col flex-1">
          <h3 className="font-display font-bold text-[17.5px] text-[#f3f5ef] leading-snug tracking-[-0.3px] truncate">
            {title}
          </h3>
          <p className="mt-1.5 text-[13.5px] text-[#91a096] leading-[1.5] line-clamp-2 min-h-[40px]">
            {description}
          </p>

          {/* Progress */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <p className="text-[13px] text-[#91a096]">
                <strong className="text-[#f3f5ef] font-semibold text-[15px]">
                  {formatEth(amountCollected, 4)}
                </strong>{" "}
                ETH raised
              </p>
              <span className="text-[12.5px] font-bold text-[#b7f36b]">{progress}%</span>
            </div>
            <div className="w-full h-[5px] rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#b7f36b] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {myContribution && Number(myContribution) > 0 && (
            <div className="mt-3 rounded-[10px] bg-[#b7f36b]/10 border border-[#b7f36b]/25 px-3 py-1.5 text-[12px] text-[#b7f36b]">
              Your contribution: {formatEth(myContribution, 4)} ETH
            </div>
          )}

          {/* Creator & Status */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={thirdweb}
                alt="creator"
                className="w-7 h-7 rounded-full border border-white/10 shrink-0"
              />
              <p className="text-[12px] text-[#91a096] truncate">
                by <span className="text-[#f3f5ef] font-medium">{creatorName || shortenAddress(owner)}</span>
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 ${status.badgeClass}`}>
              {status.code === "active" ? `◷ ${timeLeftLabel(deadline)}` : status.label}
            </span>
          </div>

          {/* Goal Footer */}
          <div className="mt-4 pt-3.5 border-t border-[rgba(226,239,226,0.08)] flex items-center justify-between text-[12.5px]">
            <span className="text-[#64746a]">
              Goal <strong className="text-[#f3f5ef] font-semibold">{formatEth(target, 4)} ETH</strong>
            </span>
            <span className="text-[#78d7a2] text-[11px] font-medium">Escrow</span>
          </div>
        </div>
      </article>
    </div>
  );
};

export default FundCard;
