export const daysLeft = (deadlineSeconds) => {
  const deadlineMs = Number(deadlineSeconds) * 1000;
  if (!Number.isFinite(deadlineMs)) return 0;

  const difference = deadlineMs - Date.now();
  if (difference <= 0) return 0;

  return Math.ceil(difference / (1000 * 60 * 60 * 24));
};

export const timeLeftLabel = (deadlineSeconds) => {
  const deadlineMs = Number(deadlineSeconds) * 1000;
  if (!Number.isFinite(deadlineMs)) return "Invalid date";

  const difference = deadlineMs - Date.now();
  if (difference <= 0) return "Ended";

  const totalMinutes = Math.floor(difference / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days >= 1) return `${days} day${days === 1 ? "" : "s"}`;
  if (hours >= 1) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)} min`;
};

export const calculateBarPercentage = (goalEth, raisedEth) => {
  const goal = Number(goalEth);
  const raised = Number(raisedEth);
  if (!Number.isFinite(goal) || goal <= 0 || !Number.isFinite(raised) || raised <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((raised * 100) / goal));
};

export const formatEth = (ethValue, maxDecimals = 4) => {
  const num = Number(ethValue);
  if (!Number.isFinite(num) || num === 0) return "0";
  if (Math.abs(num) > 0 && Math.abs(num) < 1 / 10 ** maxDecimals) {
    return num.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 8,
    });
  }
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
};

export const shortenAddress = (address) => {
  if (!address || typeof address !== "string" || address.length < 10) return address || "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

export const getCampaignStatus = (campaign) => {
  if (!campaign) {
    return {
      code: "active",
      label: "Active",
      badgeClass: "bg-[#b7f36b]/15 text-[#b7f36b] border border-[#b7f36b]/30",
    };
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const ended = nowSec >= Number(campaign.deadline);
  const targetMet = Number(campaign.amountCollected) >= Number(campaign.target);

  if (campaign.withdrawn) {
    return {
      code: "withdrawn",
      label: "Withdrawn",
      badgeClass: "bg-[#78d7a2]/15 text-[#78d7a2] border border-[#78d7a2]/30",
    };
  }
  if (!ended) {
    return {
      code: "active",
      label: "Active",
      badgeClass: "bg-[#b7f36b]/15 text-[#b7f36b] border border-[#b7f36b]/30",
    };
  }
  if (targetMet) {
    return {
      code: "successful",
      label: "Target Met",
      badgeClass: "bg-[#78d7a2]/20 text-[#9cf0c1] border border-[#78d7a2]/35",
    };
  }
  return {
    code: "failed",
    label: "Ended · Refunding",
    badgeClass: "bg-amber-400/15 text-amber-200 border border-amber-400/30",
  };
};

export const checkIfImage = (url, callback) => {
  if (!url) {
    callback(false);
    return;
  }
  const img = new Image();
  img.onload = () => callback(true);
  img.onerror = () => callback(false);
  img.src = url;
};

export const parseWeb3Error = (error) => {
  if (!error) return "Transaction failed.";
  if (error.code === 4001 || error?.cause?.code === 4001) {
    return "Transaction rejected in wallet.";
  }
  if (error.code === -32002 || error?.cause?.code === -32002) {
    return "A MetaMask request is already pending. Click the MetaMask fox icon in your browser toolbar to unlock and approve it.";
  }

  const raw =
    error?.data?.message ||
    error?.cause?.message ||
    error?.innerError?.message ||
    error?.message ||
    String(error);

  const revertMatch = raw.match(/reverted(?: with reason string)?[:\s]*['"]([^'"]+)['"]/i);
  if (revertMatch) return revertMatch[1];

  if (raw.includes("execution reverted")) {
    const cleaned = raw.replace(/^.*execution reverted:?\s*/i, "").trim();
    if (cleaned) return cleaned;
  }

  if (raw.includes("insufficient funds")) {
    return "Insufficient ETH balance for this transaction and gas.";
  }

  return raw.length > 180 ? `${raw.slice(0, 180)}...` : raw;
};

export const formatDateTime = (deadlineSeconds) => {
  const date = new Date(Number(deadlineSeconds) * 1000);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};
