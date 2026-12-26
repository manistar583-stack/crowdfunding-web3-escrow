import React, { useState } from "react";
import {
  SEPOLIA_FAUCETS,
  SUPPORTED_NETWORKS,
  getExplorerAddressUrl,
  getNetworkConfig,
} from "../config/network";
import { useStateContext } from "../context";
import { formatEth, parseWeb3Error, shortenAddress } from "../utils";

import { getSavedPinataJwt, savePinataJwt } from "../services/ipfs";

const TestnetModal = ({ isOpen, onClose }) => {
  const {
    address,
    balance,
    chainId,
    targetChainId,
    activeNetwork,
    contractAddress,
    isContractConfigured,
    isWrongNetwork,
    selectNetwork,
    switchToTargetNetwork,
    connect,
    saveContractAddress,
    deployContractWithWallet,
    seedSampleCampaigns,
  } = useStateContext();

  const [actionBusy, setActionBusy] = useState(false);
  const [deployBusy, setDeployBusy] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedStatus, setSeedStatus] = useState("");
  const [customAddress, setCustomAddress] = useState("");
  const [pinataJwtInput, setPinataJwtInput] = useState(() => getSavedPinataJwt());
  const [copied, setCopied] = useState(false);
  const [modalError, setModalError] = useState("");
  const [modalSuccess, setModalSuccess] = useState("");

  if (!isOpen) return null;

  const contractExplorerUrl = getExplorerAddressUrl(targetChainId, contractAddress);
  const walletNetworkName =
    chainId !== null ? getNetworkConfig(chainId).name : "Unknown";

  const handleConnect = async () => {
    setModalError("");
    setModalSuccess("");
    setActionBusy(true);
    try {
      await connect();
      setModalSuccess("MetaMask connected successfully!");
    } catch (err) {
      setModalError(parseWeb3Error(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleSync = async () => {
    setModalError("");
    setModalSuccess("");
    setActionBusy(true);
    try {
      await switchToTargetNetwork();
      setModalSuccess(`MetaMask synced to ${activeNetwork.name} (Chain ID ${targetChainId})!`);
    } catch (err) {
      setModalError(parseWeb3Error(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeploy = async () => {
    setModalError("");
    setModalSuccess("");
    setDeployBusy(true);
    try {
      const result = await deployContractWithWallet();
      setModalSuccess(
        `Escrow contract deployed & synced on ${activeNetwork.shortName}: ${result.address}. You can now create campaigns!`
      );
    } catch (err) {
      setModalError(parseWeb3Error(err));
    } finally {
      setDeployBusy(false);
    }
  };

  const handleSaveCustomAddress = async (e) => {
    e.preventDefault();
    setModalError("");
    setModalSuccess("");
    setActionBusy(true);
    try {
      const saved = await saveContractAddress(customAddress, targetChainId);
      setCustomAddress("");
      setModalSuccess(
        saved
          ? `Verified & synced contract on ${activeNetwork.shortName}: ${saved}`
          : `Cleared custom contract address for ${activeNetwork.shortName}.`
      );
    } catch (err) {
      setModalError(parseWeb3Error(err));
    } finally {
      setActionBusy(false);
    }
  };

  const handleSeedSamples = async () => {
    setModalError("");
    setModalSuccess("");
    setSeedBusy(true);
    setSeedStatus("Starting...");
    try {
      const count = await seedSampleCampaigns((msg) => setSeedStatus(msg));
      setModalSuccess(`Created ${count} sample campaigns on ${activeNetwork.shortName}! Close this modal to view them.`);
    } catch (err) {
      setModalError(parseWeb3Error(err));
    } finally {
      setSeedBusy(false);
      setSeedStatus("");
    }
  };

  const handleSavePinata = (e) => {
    e.preventDefault();
    savePinataJwt(pinataJwtInput);
    setModalSuccess(
      pinataJwtInput.trim()
        ? "Pinata IPFS JWT saved in this browser! Direct image & file uploads to IPFS are now enabled."
        : "Pinata JWT cleared (switched back to preset covers / manual CID mode)."
    );
  };

  const handleCopyAddress = async () => {
    if (!contractAddress) return;
    try {
      await navigator.clipboard.writeText(contractAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b08]/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[24px] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#b7f36b]/15 border border-[#b7f36b]/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#b7f36b]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b] pulse-dot" />
              Testnet Testing Hub
            </span>
            <h2 className="mt-2.5 font-display font-extrabold text-2xl tracking-[-0.6px] text-[#f3f5ef]">
              Test safely on Sepolia Testnet
            </h2>
            <p className="mt-1 text-sm text-[#91a096]">
              Connect MetaMask, deploy or link your escrow contract, and test with free Sepolia ETH.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/5 border border-white/10 px-3.5 py-1.5 text-xs font-medium text-[#91a096] hover:text-[#f3f5ef] hover:bg-white/10"
          >
            Close
          </button>
        </div>

        {/* Network Selector */}
        <div className="mb-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#64746a] mb-2.5 font-semibold">
            Active Network
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {SUPPORTED_NETWORKS.map((net) => {
              const selected = net.chainId === targetChainId;
              return (
                <button
                  key={net.chainId}
                  type="button"
                  onClick={() => {
                    setModalError("");
                    setModalSuccess("");
                    selectNetwork(net.chainId);
                  }}
                  className={`rounded-[14px] p-4 text-left border transition ${
                    selected
                      ? "border-[#b7f36b]/60 bg-[#b7f36b]/10"
                      : "border-[rgba(226,239,226,0.09)] bg-[#17241d]/60 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#f3f5ef] text-sm">{net.name}</span>
                    <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-white/10 text-[#91a096]">
                      ID {net.chainId}
                    </span>
                  </div>
                  <p className="text-xs text-[#91a096] mt-1">
                    {net.chainId === 11155111
                      ? "Public Ethereum testnet with Etherscan links."
                      : "Local Hardhat node (http://127.0.0.1:8545)."}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Feedback */}
        {modalError && (
          <div className="mb-4 rounded-[12px] border border-red-400/35 bg-red-500/10 p-3.5 text-xs text-red-200 leading-relaxed flex flex-wrap items-center justify-between gap-2">
            <span>{modalError}</span>
            {modalError.toLowerCase().includes("not detected") && (
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-[#b7f36b] px-3 py-1 font-bold text-[#0c1511] hover:bg-[#c6fa82] shrink-0"
              >
                Install MetaMask ↗
              </a>
            )}
          </div>
        )}
        {modalSuccess && (
          <div className="mb-4 rounded-[12px] border border-[#b7f36b]/35 bg-[#b7f36b]/10 p-3.5 text-xs text-[#e8f9cf] break-all">
            {modalSuccess}
          </div>
        )}

        {/* Wallet & Contract Status */}
        <div className="mb-5 rounded-[14px] bg-[#0c1511]/90 border border-[rgba(226,239,226,0.09)] p-4 text-sm space-y-2.5">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="text-[#91a096]">Wallet</span>
            <span className="text-[#f3f5ef] font-medium">
              {address ? `${shortenAddress(address)} (${formatEth(balance, 4)} ETH)` : "Not connected"}
            </span>
          </div>
          {address && (
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-[#91a096]">MetaMask Network</span>
              <span className={isWrongNetwork ? "text-amber-300 font-medium" : "text-[#78d7a2] font-medium"}>
                {walletNetworkName} {chainId !== null ? `(ID ${chainId})` : ""}
                {isWrongNetwork ? " · Mismatch" : " · Synced ✓"}
              </span>
            </div>
          )}
          <div className="flex flex-wrap justify-between items-center gap-2">
            <span className="text-[#91a096]">Contract ({activeNetwork.shortName})</span>
            {isContractConfigured ? (
              <div className="flex items-center gap-2">
                {contractExplorerUrl ? (
                  <a
                    href={contractExplorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#b7f36b] hover:underline font-medium"
                  >
                    {shortenAddress(contractAddress)} ↗
                  </a>
                ) : (
                  <span className="text-[#b7f36b] font-medium">{shortenAddress(contractAddress)}</span>
                )}
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="text-[11px] rounded-md bg-white/10 px-2 py-0.5 text-[#d6dfd8] hover:bg-white/20"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            ) : (
              <span className="text-amber-200 font-medium">Not deployed yet</span>
            )}
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            {!address ? (
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConnect}
                className="rounded-full bg-[#b7f36b] px-4 py-2 text-xs font-bold text-[#0c1511] hover:bg-[#c6fa82] disabled:opacity-60"
              >
                {actionBusy ? "Connecting..." : "Connect MetaMask"}
              </button>
            ) : isWrongNetwork ? (
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleSync}
                className="rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-[#0c1511] hover:bg-amber-300 disabled:opacity-60"
              >
                {actionBusy ? "Switching..." : `Switch to ${activeNetwork.shortName}`}
              </button>
            ) : (
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleSync}
                className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-[#f3f5ef] hover:bg-white/15 disabled:opacity-60"
              >
                {actionBusy ? "Syncing..." : `Re-sync ${activeNetwork.shortName}`}
              </button>
            )}

            <button
              type="button"
              disabled={deployBusy}
              onClick={handleDeploy}
              className="rounded-full bg-[#b7f36b] px-4 py-2 text-xs font-bold text-[#0c1511] hover:bg-[#c6fa82] disabled:opacity-60"
            >
              {deployBusy
                ? "Deploying in MetaMask..."
                : isContractConfigured
                ? "Deploy New Contract"
                : "1-Click Deploy Contract via MetaMask"}
            </button>

            {isContractConfigured && (
              <button
                type="button"
                disabled={seedBusy}
                onClick={handleSeedSamples}
                className="rounded-full bg-[#17241d] border border-[#78d7a2]/40 px-4 py-2 text-xs font-semibold text-[#78d7a2] hover:bg-[#1f3328] disabled:opacity-60"
              >
                {seedBusy ? seedStatus || "Creating..." : "Seed 4 Sample Campaigns"}
              </button>
            )}
          </div>

          {/* Paste existing deployed address (Remix / Hardhat) */}
          <form onSubmit={handleSaveCustomAddress} className="pt-3 mt-2 border-t border-[rgba(226,239,226,0.08)] flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customAddress}
              onChange={(e) => setCustomAddress(e.target.value)}
              placeholder="Or paste deployed contract address (0x...)"
              className="flex-1 rounded-[10px] border border-[rgba(226,239,226,0.12)] bg-[#121e18] px-3 py-2 text-xs text-[#f3f5ef] placeholder:text-[#64746a] outline-none focus:border-[#b7f36b]/60"
            />
            <button
              type="submit"
              disabled={actionBusy}
              className="rounded-[10px] bg-white/10 border border-white/10 px-3.5 py-2 text-xs font-semibold text-[#f3f5ef] hover:bg-white/15 shrink-0 disabled:opacity-60"
            >
              {actionBusy ? "Verifying..." : "Verify & Sync"}
            </button>
          </form>

          {/* Optional Pinata IPFS JWT for browser uploads */}
          <form onSubmit={handleSavePinata} className="pt-3 mt-2 border-t border-[rgba(226,239,226,0.08)] space-y-2">
            <p className="text-[11px] text-[#91a096]">
              Optional: paste a free{" "}
              <a href="https://app.pinata.cloud/" target="_blank" rel="noreferrer" className="text-[#b7f36b] hover:underline">
                Pinata JWT ↗
              </a>{" "}
              to upload images &amp; supporting files directly to IPFS (stored only in your browser):
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                value={pinataJwtInput}
                onChange={(e) => setPinataJwtInput(e.target.value)}
                placeholder="eyJhbGciOi... (Pinata JWT)"
                className="flex-1 rounded-[10px] border border-[rgba(226,239,226,0.12)] bg-[#121e18] px-3 py-2 text-xs text-[#f3f5ef] placeholder:text-[#64746a] outline-none focus:border-[#b7f36b]/60"
              />
              <button
                type="submit"
                className="rounded-[10px] bg-white/10 border border-white/10 px-3.5 py-2 text-xs font-semibold text-[#f3f5ef] hover:bg-white/15 shrink-0"
              >
                Save IPFS Key
              </button>
            </div>
          </form>
        </div>

        {/* Manual MetaMask Network Details */}
        <div className="mb-5 rounded-[14px] bg-[#17241d]/55 border border-[rgba(226,239,226,0.08)] p-4 text-xs text-[#91a096] space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#78d7a2] font-semibold mb-1">
            Manual MetaMask Network Settings ({activeNetwork.shortName})
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>
              Name: <strong className="text-[#f3f5ef]">{activeNetwork.name}</strong>
            </span>
            <span>
              Chain ID: <strong className="text-[#f3f5ef]">{activeNetwork.chainId}</strong>
            </span>
            <span>
              Symbol: <strong className="text-[#f3f5ef]">ETH</strong>
            </span>
          </div>
          <p className="break-all">
            RPC URL: <code className="text-[#b7f36b]">{activeNetwork.rpcUrl}</code>
          </p>
        </div>

        {/* Faucets */}
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#64746a] mb-2.5 font-semibold">
            Free Sepolia Faucets
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {SEPOLIA_FAUCETS.map((faucet) => (
              <a
                key={faucet.url}
                href={faucet.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-[14px] bg-[#17241d]/70 border border-[rgba(226,239,226,0.08)] p-3.5 hover:border-[#b7f36b]/45 transition group"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#f3f5ef] group-hover:text-[#b7f36b]">
                  <span>{faucet.name}</span>
                  <span>↗</span>
                </div>
                <p className="text-xs text-[#91a096] mt-1">{faucet.note}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestnetModal;
