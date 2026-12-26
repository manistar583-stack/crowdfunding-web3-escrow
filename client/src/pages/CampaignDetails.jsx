import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useStateContext } from "../context";
import { CountBox, CustomButton, Loader } from "../components";
import {
  calculateBarPercentage,
  formatDateTime,
  formatEth,
  getCampaignStatus,
  parseWeb3Error,
  shortenAddress,
  timeLeftLabel,
} from "../utils";
import { getExplorerAddressUrl } from "../config/network";
import { fetchIpfsMetadata, resolveIpfsUrl } from "../services/ipfs";
import { thirdweb } from "../assets";

const CampaignDetails = () => {
  const { id } = useParams();
  const { state } = useLocation();
  const {
    address,
    targetChainId,
    activeNetwork,
    contractAddress,
    isContractConfigured,
    connect,
    donate,
    withdrawFunds,
    claimRefund,
    getCampaignById,
    getDonations,
    getMyContribution,
  } = useStateContext();

  const [campaign, setCampaign] = useState(state || null);
  const [metadata, setMetadata] = useState(null);
  const [donators, setDonators] = useState([]);
  const [myContribution, setMyContribution] = useState("0");
  const [amount, setAmount] = useState("");
  const [isFetching, setIsFetching] = useState(!state);
  const [isTxLoading, setIsTxLoading] = useState(false);
  const [txMessage, setTxMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastLocalTx, setLastLocalTx] = useState(null);

  const campaignId = state?.pId ?? Number(id);

  const loadDetails = useCallback(async () => {
    setError("");
    if (!isContractConfigured) {
      setError(
        `Smart contract is not deployed on ${activeNetwork.name} yet. Open the Testnet Hub to deploy or switch networks.`
      );
      setIsFetching(false);
      return;
    }
    try {
      const [freshCampaign, donationList, contribution] = await Promise.all([
        getCampaignById(campaignId),
        getDonations(campaignId),
        address ? getMyContribution(campaignId) : Promise.resolve("0"),
      ]);

      if (!freshCampaign) {
        setError("Campaign not found.");
        return;
      }

      setCampaign(freshCampaign);
      setDonators(donationList);
      setMyContribution(contribution);

      if (freshCampaign.metadataCid) {
        const ipfsData = await fetchIpfsMetadata(freshCampaign.metadataCid);
        if (ipfsData) setMetadata(ipfsData);
      }
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setIsFetching(false);
    }
  }, [campaignId, address, isContractConfigured, activeNetwork.name, getCampaignById, getDonations, getMyContribution]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleDonate = async () => {
    setError("");
    setSuccess("");
    setLastLocalTx(null);
    if (!address) {
      try {
        await connect();
      } catch (err) {
        setError(parseWeb3Error(err));
      }
      return;
    }

    setIsTxLoading(true);
    setTxMessage(`Confirm contribution on ${activeNetwork.shortName} in MetaMask...`);
    try {
      const res = await donate(campaign.pId, amount);
      setAmount("");
      setLastLocalTx(res?.tx || null);
      setSuccess("Contribution confirmed and locked safely inside smart contract escrow.");
      await loadDetails();
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setIsTxLoading(false);
      setTxMessage("");
    }
  };

  const handleWithdraw = async () => {
    setError("");
    setSuccess("");
    setLastLocalTx(null);
    setIsTxLoading(true);
    setTxMessage(`Confirm withdrawal on ${activeNetwork.shortName} in MetaMask...`);
    try {
      const res = await withdrawFunds(campaign.pId);
      setLastLocalTx(res?.tx || null);
      setSuccess("Campaign funds withdrawn successfully!");
      await loadDetails();
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setIsTxLoading(false);
      setTxMessage("");
    }
  };

  const handleRefund = async () => {
    setError("");
    setSuccess("");
    setLastLocalTx(null);
    setIsTxLoading(true);
    setTxMessage(`Confirm refund claim on ${activeNetwork.shortName} in MetaMask...`);
    try {
      const res = await claimRefund(campaign.pId);
      setLastLocalTx(res?.tx || null);
      setSuccess("Your refund has been transferred back to your wallet.");
      await loadDetails();
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setIsTxLoading(false);
      setTxMessage("");
    }
  };

  if (isFetching) {
    return <Loader message="Loading campaign details from blockchain..." />;
  }

  if (!campaign) {
    return (
      <div className="glass-panel rounded-[20px] p-10 text-center">
        <p className="text-red-300">{error || "Campaign not found."}</p>
        <Link to="/" className="inline-block mt-4 text-[#b7f36b] hover:underline text-sm">
          ← Back to all campaigns
        </Link>
      </div>
    );
  }

  const status = getCampaignStatus(campaign);
  const progress = calculateBarPercentage(campaign.target, campaign.amountCollected);
  const isOwner = Boolean(address && address.toLowerCase() === campaign.owner.toLowerCase());
  const canWithdraw = isOwner && status.code === "successful" && !campaign.withdrawn;
  const canRefund = status.code === "failed" && Number(myContribution) > 0;
  const coverUrl = resolveIpfsUrl(metadata?.image || campaign.image);
  const supportingFiles = Array.isArray(metadata?.supportingFiles) ? metadata.supportingFiles : [];
  const metadataUrl = campaign.metadataCid ? resolveIpfsUrl(campaign.metadataCid) : "";
  const ownerExplorerUrl = getExplorerAddressUrl(targetChainId, campaign.owner);
  const contractExplorerUrl = getExplorerAddressUrl(targetChainId, contractAddress);

  return (
    <div className="space-y-8">
      {isTxLoading && <Loader message={txMessage} />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/" className="text-xs text-[#91a096] hover:text-[#b7f36b] inline-block mb-2">
            ← Back to Discover
          </Link>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#78d7a2] font-semibold">
            {campaign.category || "Community Projects"} · {activeNetwork.shortName}
          </p>
          <h1 className="font-display font-extrabold text-[30px] sm:text-[36px] tracking-[-1px] text-[#f3f5ef] mt-1">
            {campaign.title}
          </h1>
        </div>
        <span className={`px-3.5 py-1.5 rounded-full text-xs font-semibold mt-4 ${status.badgeClass}`}>
          {status.label}
        </span>
      </div>

      {error && (
        <div className="rounded-[12px] border border-red-400/35 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-[12px] border border-[#b7f36b]/35 bg-[#b7f36b]/10 p-4 text-sm text-[#e8f9cf] flex flex-wrap items-center justify-between gap-2">
          <span>{success}</span>
          {lastLocalTx?.explorerUrl && (
            <a href={lastLocalTx.explorerUrl} target="_blank" rel="noreferrer" className="text-[#b7f36b] underline font-semibold">
              Verify on Etherscan ↗
            </a>
          )}
        </div>
      )}

      <div className="flex md:flex-row flex-col gap-6">
        <div className="flex-1">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={campaign.title}
              className="w-full h-[390px] object-cover rounded-[22px] border border-[rgba(226,239,226,0.09)] bg-[#121e18]"
            />
          ) : (
            <div className="w-full h-[390px] rounded-[22px] border border-[rgba(226,239,226,0.09)] bg-[#121e18] flex items-center justify-center text-[#64746a]">
              No cover image
            </div>
          )}
          <div className="w-full h-[6px] bg-white/[0.08] mt-4 rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-[#b7f36b]" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-xs text-[#91a096]">
            <span>
              <strong className="text-[#b7f36b]">{progress}%</strong> funded · Ends {formatDateTime(campaign.deadline)}
            </span>
            {contractExplorerUrl && (
              <a href={contractExplorerUrl} target="_blank" rel="noreferrer" className="text-[#78d7a2] hover:underline">
                Escrow contract on Etherscan ↗
              </a>
            )}
          </div>
        </div>

        <div className="flex md:w-[160px] w-full flex-wrap md:flex-col gap-4">
          <CountBox title={status.code === "active" ? "Remaining" : "Status"} value={timeLeftLabel(campaign.deadline)} />
          <CountBox
            title={`Raised of ${formatEth(campaign.target, 3)} ETH`}
            value={`${formatEth(campaign.amountCollected, 3)} ETH`}
          />
          <CountBox title="Donations" value={donators.length} />
        </div>
      </div>

      <div className="flex lg:flex-row flex-col gap-7">
        <div className="flex-[2] flex flex-col gap-6">
          <div className="glass-panel rounded-[20px] p-6">
            <h4 className="font-display font-bold text-[15px] text-[#f3f5ef] mb-4">Creator</h4>
            <div className="flex items-center gap-3.5">
              <img src={thirdweb} alt="creator" className="w-12 h-12 rounded-full border border-white/10" />
              <div className="min-w-0">
                {campaign.creatorName && (
                  <p className="font-semibold text-[15px] text-[#f3f5ef]">{campaign.creatorName}</p>
                )}
                {ownerExplorerUrl ? (
                  <a href={ownerExplorerUrl} target="_blank" rel="noreferrer" className="text-xs text-[#b7f36b] hover:underline break-all">
                    {campaign.owner} ↗
                  </a>
                ) : (
                  <p className="text-xs text-[#91a096] break-all">{campaign.owner}</p>
                )}
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-[20px] p-6">
            <h4 className="font-display font-bold text-[15px] text-[#f3f5ef] mb-3">Story</h4>
            <p className="text-[15px] text-[#91a096] leading-[1.7] whitespace-pre-line">
              {metadata?.description || campaign.description}
            </p>
          </div>

          {(metadataUrl || supportingFiles.length > 0) && (
            <div className="glass-panel rounded-[20px] p-6">
              <h4 className="font-display font-bold text-[15px] text-[#f3f5ef] mb-3">
                IPFS Records &amp; Supporting Files
              </h4>
              {metadataUrl && (
                <p className="text-xs text-[#91a096] mb-3 break-all">
                  Metadata CID:{" "}
                  <a href={metadataUrl} target="_blank" rel="noreferrer" className="text-[#b7f36b] hover:underline">
                    {campaign.metadataCid} ↗
                  </a>
                </p>
              )}
              {supportingFiles.length > 0 && (
                <ul className="space-y-2">
                  {supportingFiles.map((file, index) => (
                    <li
                      key={`${file.cid}-${index}`}
                      className="flex items-center justify-between text-sm bg-[#0c1511]/80 px-3.5 py-2.5 rounded-[10px] border border-[rgba(226,239,226,0.08)]"
                    >
                      <span className="text-[#f3f5ef] truncate mr-3">{file.name || `Attachment ${index + 1}`}</span>
                      <a
                        href={resolveIpfsUrl(file.uri || file.cid)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#b7f36b] hover:underline shrink-0 text-xs"
                      >
                        Open on IPFS ↗
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="glass-panel rounded-[20px] p-6">
            <h4 className="font-display font-bold text-[15px] text-[#f3f5ef] mb-4">
              On-Chain Donations ({donators.length})
            </h4>
            <div className="space-y-2.5">
              {donators.length > 0 ? (
                donators.map((item, index) => {
                  const donorUrl = getExplorerAddressUrl(targetChainId, item.donator);
                  return (
                    <div
                      key={`${item.donator}-${index}`}
                      className="flex justify-between items-center gap-4 bg-[#0c1511]/70 border border-[rgba(226,239,226,0.07)] px-4 py-3 rounded-[12px]"
                    >
                      <p className="text-[13.5px] text-[#f3f5ef] break-all">
                        {index + 1}.{" "}
                        {donorUrl ? (
                          <a href={donorUrl} target="_blank" rel="noreferrer" className="hover:text-[#b7f36b] hover:underline">
                            {shortenAddress(item.donator)} ↗
                          </a>
                        ) : (
                          shortenAddress(item.donator)
                        )}
                      </p>
                      <p className="font-semibold text-[13.5px] text-[#b7f36b] shrink-0">
                        {formatEth(item.donation, 6)} ETH
                      </p>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-[#91a096]">No donations yet. Be the first supporter!</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Funding / Escrow Action Card */}
        <div className="flex-1">
          <div className="glass-panel rounded-[22px] p-6 sticky top-6 flex flex-col gap-4">
            <h4 className="font-display font-bold text-[18px] text-[#f3f5ef]">
              {status.code === "active" ? "Back this campaign" : "Campaign Escrow"}
            </h4>

            {Number(myContribution) > 0 && (
              <div className="rounded-[12px] bg-[#b7f36b]/10 border border-[#b7f36b]/25 px-3.5 py-2.5 text-xs text-[#e8f9cf]">
                Your escrow contribution:{" "}
                <strong className="text-[#b7f36b]">{formatEth(myContribution, 6)} ETH</strong>
              </div>
            )}

            {status.code === "active" && (
              <>
                <input
                  type="number"
                  placeholder="0.05 ETH"
                  step="0.01"
                  min="0.0001"
                  className="w-full py-3.5 px-4 outline-none border border-[rgba(226,239,226,0.12)] bg-[#0c1511]/85 text-[#f3f5ef] text-[18px] placeholder:text-[#64746a] rounded-[12px] focus:border-[#b7f36b]/60"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <div className="p-4 bg-[#17241d]/70 border border-[rgba(226,239,226,0.08)] rounded-[12px]">
                  <p className="text-[12.5px] font-semibold text-[#78d7a2]">
                    Smart contract escrow protected
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#91a096]">
                    If the goal isn&apos;t met by {formatDateTime(campaign.deadline)}, you can claim a full refund directly from the contract.
                  </p>
                </div>
                <CustomButton
                  btnType="button"
                  title={address ? "Fund campaign" : "Connect wallet to fund"}
                  styles="w-full bg-[#b7f36b] hover:bg-[#c6fa82] shadow-lime"
                  handleClick={handleDonate}
                />
              </>
            )}

            {status.code === "successful" && (
              <div className="p-4 bg-[#17241d]/70 border border-[#78d7a2]/30 rounded-[12px] text-sm text-[#91a096]">
                <p className="text-[#78d7a2] font-semibold mb-1">Funding target reached!</p>
                <p>
                  {isOwner
                    ? "You can now withdraw the collected ETH from escrow."
                    : "Waiting for the creator to withdraw the funds."}
                </p>
              </div>
            )}

            {canWithdraw && (
              <CustomButton
                btnType="button"
                title={`Withdraw ${formatEth(campaign.amountCollected)} ETH`}
                styles="w-full bg-[#b7f36b] hover:bg-[#c6fa82] shadow-lime"
                handleClick={handleWithdraw}
              />
            )}

            {status.code === "withdrawn" && (
              <div className="p-4 bg-[#17241d]/70 border border-[#78d7a2]/25 rounded-[12px] text-sm text-[#9cf0c1]">
                Target met and the creator has withdrawn the escrowed funds.
              </div>
            )}

            {status.code === "failed" && (
              <div className="p-4 bg-amber-400/10 border border-amber-400/25 rounded-[12px] text-sm text-amber-200">
                <p className="font-semibold mb-1">Funding goal was not met</p>
                <p className="text-[#d6dfd8] text-xs leading-relaxed">
                  {canRefund
                    ? "Claim your full ETH contribution back directly from the smart contract."
                    : "You have no refundable contribution remaining for this campaign."}
                </p>
              </div>
            )}

            {canRefund && (
              <CustomButton
                btnType="button"
                title={`Claim refund (${formatEth(myContribution, 6)} ETH)`}
                styles="w-full bg-amber-400 hover:bg-amber-300"
                handleClick={handleRefund}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CampaignDetails;
