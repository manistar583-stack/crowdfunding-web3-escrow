import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Web3 from "web3";
import {
  CONTRACT_ABI,
  CONTRACT_BYTECODE,
  DEFAULT_CHAIN_ID,
  getContractAddressForChain,
  getContractStorageKey,
  getExplorerTxUrl,
  getNetworkConfig,
} from "../config/network";
import { parseWeb3Error } from "../utils";

const NETWORK_STORAGE_KEY = "crowdfunding_selected_chain_id";
const StateContext = createContext();

const getInitialChainId = () => {
  try {
    const saved = Number(localStorage.getItem(NETWORK_STORAGE_KEY));
    if (saved === 11155111 || saved === 31337) {
      if (getContractAddressForChain(saved)) return saved;
      if (getContractAddressForChain(DEFAULT_CHAIN_ID)) return DEFAULT_CHAIN_ID;
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_CHAIN_ID;
};

const normalizeCampaign = (campaign, pId, web3Instance) => ({
  pId: Number(pId),
  owner: campaign.owner,
  creatorName: campaign.creatorName || "",
  title: campaign.title,
  category: campaign.category || "Community Projects",
  description: campaign.description,
  targetWei: campaign.target.toString(),
  target: web3Instance.utils.fromWei(campaign.target.toString(), "ether"),
  deadline: Number(campaign.deadline),
  amountCollectedWei: campaign.amountCollected.toString(),
  amountCollected: web3Instance.utils.fromWei(campaign.amountCollected.toString(), "ether"),
  image: campaign.image || "",
  metadataCid: campaign.metadataCid || "",
  withdrawn: Boolean(campaign.withdrawn),
  donatorsCount: Array.isArray(campaign.donators) ? campaign.donators.length : 0,
});

const getInjectedProvider = () => {
  if (typeof window === "undefined") return null;
  const { ethereum } = window;
  if (!ethereum) return null;

  // Handle multiple wallet extensions (MetaMask + Phantom/Coinbase/Brave)
  if (Array.isArray(ethereum.providers) && ethereum.providers.length > 0) {
    const metamask = ethereum.providers.find(
      (p) => p.isMetaMask && !p.isBraveWallet && !p.isPhantom
    );
    return metamask || ethereum.providers.find((p) => p.isMetaMask) || ethereum.providers[0];
  }
  return ethereum;
};

export const StateContextProvider = ({ children }) => {
  const [targetChainId, setTargetChainId] = useState(getInitialChainId);
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState("0");
  const [chainId, setChainId] = useState(null);
  const [walletWeb3, setWalletWeb3] = useState(null);
  const [walletProvider, setWalletProvider] = useState(null);
  const [eip6963MetaMask, setEip6963MetaMask] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [walletError, setWalletError] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastTx, setLastTx] = useState(null);
  const [isTestnetModalOpen, setIsTestnetModalOpen] = useState(false);
  const [contractVersion, setContractVersion] = useState(0);

  const activeNetwork = useMemo(() => getNetworkConfig(targetChainId), [targetChainId]);
  const contractAddress = useMemo(
    () => getContractAddressForChain(targetChainId),
    [targetChainId, contractVersion]
  );

  const readWeb3 = useMemo(() => {
    try {
      return new Web3(activeNetwork.rpcUrl);
    } catch {
      return null;
    }
  }, [activeNetwork.rpcUrl]);

  const isContractConfigured = Boolean(contractAddress && CONTRACT_ABI.length > 0);
  const isWrongNetwork = Boolean(address && chainId !== null && chainId !== targetChainId);

  const recordTx = useCallback(
    (action, receipt) => {
      const rawHash = receipt?.transactionHash;
      const hash = rawHash ? String(rawHash) : "";
      if (!hash) return null;
      const info = {
        action,
        hash,
        chainId: targetChainId,
        networkName: activeNetwork.shortName,
        explorerUrl: getExplorerTxUrl(targetChainId, hash),
      };
      setLastTx(info);
      return info;
    },
    [targetChainId, activeNetwork.shortName]
  );

  const refreshBalance = useCallback(
    async (addr, web3Instance, provider) => {
      if (!addr) {
        setBalance("0");
        return;
      }
      try {
        if (provider?.request) {
          const hexBalance = await provider.request({
            method: "eth_getBalance",
            params: [addr, "latest"],
          });
          setBalance(Web3.utils.fromWei(BigInt(hexBalance).toString(), "ether"));
          return;
        }
        if (web3Instance) {
          const wei = await web3Instance.eth.getBalance(addr);
          setBalance(web3Instance.utils.fromWei(wei.toString(), "ether"));
        }
      } catch {
        setBalance("0");
      }
    },
    []
  );

  const getReadContract = useCallback(() => {
    if (!isContractConfigured) return null;
    const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
    if (!provider) return null;
    return new provider.eth.Contract(CONTRACT_ABI, contractAddress);
  }, [isContractConfigured, walletWeb3, isWrongNetwork, readWeb3, contractAddress]);

  const getWriteContract = useCallback(() => {
    if (!isContractConfigured) {
      throw new Error(
        `Smart contract is not deployed on ${activeNetwork.name} yet. Open the Testnet Hub for deployment steps.`
      );
    }
    if (!walletWeb3 || !address) {
      throw new Error("Please connect your MetaMask wallet first.");
    }
    if (isWrongNetwork) {
      throw new Error(
        `Please switch your wallet to ${activeNetwork.name} (Chain ID ${targetChainId}).`
      );
    }
    return new walletWeb3.eth.Contract(CONTRACT_ABI, contractAddress);
  }, [isContractConfigured, activeNetwork.name, walletWeb3, address, isWrongNetwork, targetChainId, contractAddress]);

  const getActiveProvider = useCallback(
    () => walletProvider || eip6963MetaMask || getInjectedProvider(),
    [walletProvider, eip6963MetaMask]
  );

  // Listen for EIP-6963 wallet announcements (relies less on window.ethereum collisions)
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleAnnounce = (event) => {
      const detail = event?.detail;
      if (!detail?.provider) return;
      const rdns = (detail.info?.rdns || "").toLowerCase();
      const name = (detail.info?.name || "").toLowerCase();
      if (rdns.includes("metamask") || name.includes("metamask")) {
        setEip6963MetaMask(detail.provider);
      }
    };
    window.addEventListener("eip6963:announceProvider", handleAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    return () => window.removeEventListener("eip6963:announceProvider", handleAnnounce);
  }, []);

  const syncWalletState = useCallback(
    async (ethereum) => {
      if (!ethereum) return;
      const web3 = new Web3(ethereum);
      let accounts = [];
      try {
        accounts = await ethereum.request({ method: "eth_accounts" });
      } catch {
        accounts = await web3.eth.getAccounts();
      }
      let networkId = null;
      try {
        const hexChain = await ethereum.request({ method: "eth_chainId" });
        networkId = Number(BigInt(hexChain));
      } catch {
        networkId = Number(await web3.eth.getChainId());
      }
      const activeAccount = accounts[0] || "";

      setWalletProvider(ethereum);
      setWalletWeb3(web3);
      setChainId(networkId);
      setAddress(activeAccount);
      await refreshBalance(activeAccount, web3, ethereum);
    },
    [refreshBalance]
  );

  const switchToNetwork = useCallback(
    async (networkId) => {
      const ethereum = getActiveProvider();
      if (!ethereum) {
        throw new Error(
          "MetaMask was not detected in this browser. Open this link in Chrome/Edge/Brave with MetaMask installed."
        );
      }

      const net = getNetworkConfig(networkId);
      const isChainMissing = (err) =>
        err?.code === 4902 ||
        err?.data?.originalError?.code === 4902 ||
        err?.cause?.code === 4902 ||
        /unrecognized chain|has not been added/i.test(err?.message || "");

      try {
        await ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: net.chainIdHex }],
        });
      } catch (error) {
        if (isChainMissing(error)) {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: net.chainIdHex,
                chainName: net.name,
                rpcUrls: [net.rpcUrl],
                nativeCurrency: net.nativeCurrency,
                ...(net.blockExplorer ? { blockExplorerUrls: [net.blockExplorer] } : {}),
              },
            ],
          });
        } else {
          throw new Error(parseWeb3Error(error));
        }
      }

      // Give MetaMask a moment to finalize chain switch before re-reading state
      await new Promise((resolve) => setTimeout(resolve, 250));
      await syncWalletState(ethereum);
      setWalletError("");
    },
    [getActiveProvider, syncWalletState]
  );

  const switchToTargetNetwork = useCallback(
    () => switchToNetwork(targetChainId),
    [switchToNetwork, targetChainId]
  );

  const selectNetwork = useCallback(
    async (networkId) => {
      const numericId = Number(networkId);
      setTargetChainId(numericId);
      setWalletError("");
      try {
        localStorage.setItem(NETWORK_STORAGE_KEY, String(numericId));
      } catch {
        // Ignore storage errors
      }
      if (address && getActiveProvider()) {
        try {
          await switchToNetwork(numericId);
        } catch (err) {
          setWalletError(parseWeb3Error(err));
        }
      }
    },
    [address, getActiveProvider, switchToNetwork]
  );

  const connect = useCallback(async () => {
    setWalletError("");
    const ethereum = getActiveProvider();
    if (!ethereum) {
      const msg =
        "MetaMask was not detected in this browser. Open this link in Chrome/Edge/Brave with the MetaMask extension installed (or tap 'Open in MetaMask' on mobile).";
      setWalletError(msg);
      throw new Error(msg);
    }

    setIsConnecting(true);
    try {
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      if (!accounts || accounts.length === 0) {
        throw new Error("No wallet account selected. Unlock MetaMask and approve the connection.");
      }
      await syncWalletState(ethereum);
    } catch (error) {
      const msg = parseWeb3Error(error);
      setWalletError(msg);
      throw new Error(msg);
    } finally {
      setIsConnecting(false);
    }
  }, [getActiveProvider, syncWalletState]);

  const disconnect = useCallback(() => {
    setAddress("");
    setBalance("0");
    setWalletError("");
  }, []);

  useEffect(() => {
    const ethereum = getActiveProvider();
    if (!ethereum) return undefined;

    const init = async () => {
      try {
        const accounts = await ethereum.request({ method: "eth_accounts" });
        if (accounts && accounts.length > 0) {
          await syncWalletState(ethereum);
        }
      } catch {
        // Ignore silent wallet check failure on initial load
      }
    };
    init();

    const handleAccountsChanged = (accounts) => {
      const next = accounts && accounts.length > 0 ? accounts[0] : "";
      setAddress(next);
      if (next) {
        const web3 = new Web3(ethereum);
        setWalletWeb3(web3);
        refreshBalance(next, web3, ethereum);
      } else {
        setBalance("0");
      }
    };

    const handleChainChanged = (hexChainId) => {
      const web3 = new Web3(ethereum);
      setChainId(Number(BigInt(hexChainId)));
      setWalletWeb3(web3);
      ethereum
        .request({ method: "eth_accounts" })
        .then((accs) => {
          if (accs?.[0]) refreshBalance(accs[0], web3, ethereum);
        })
        .catch(() => {});
    };

    ethereum.on?.("accountsChanged", handleAccountsChanged);
    ethereum.on?.("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [getActiveProvider, syncWalletState, refreshBalance]);

  const publishCampaign = useCallback(
    async (form) => {
      const contract = getWriteContract();
      const targetWei = walletWeb3.utils.toWei(String(form.target).trim(), "ether");
      const deadlineSeconds = Math.floor(new Date(form.deadline).getTime() / 1000);

      if (!Number.isFinite(deadlineSeconds) || deadlineSeconds <= Math.floor(Date.now() / 1000)) {
        throw new Error("Please select a deadline in the future.");
      }

      const receipt = await contract.methods
        .createCampaign(
          (form.name || "").trim(),
          form.title.trim(),
          form.category || "Community Projects",
          form.description.trim(),
          targetWei,
          deadlineSeconds,
          (form.image || "").trim(),
          (form.metadataCid || "").trim()
        )
        .send({ from: address });

      await refreshBalance(address, walletWeb3);
      return { receipt, tx: recordTx("Campaign Created", receipt) };
    },
    [address, getWriteContract, walletWeb3, refreshBalance, recordTx]
  );

  const getCampaigns = useCallback(async () => {
    const contract = getReadContract();
    if (!contract) return [];
    const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
    const rawCampaigns = await contract.methods.getCampaigns().call();
    return rawCampaigns.map((campaign, i) => normalizeCampaign(campaign, i, provider));
  }, [getReadContract, walletWeb3, isWrongNetwork, readWeb3]);

  const getCampaignById = useCallback(
    async (pId) => {
      const contract = getReadContract();
      if (!contract) return null;
      const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
      const numericId = Number(pId);
      if (!Number.isInteger(numericId) || numericId < 0) return null;
      const campaign = await contract.methods.getCampaign(numericId).call();
      return normalizeCampaign(campaign, numericId, provider);
    },
    [getReadContract, walletWeb3, isWrongNetwork, readWeb3]
  );

  const getUserCampaigns = useCallback(async () => {
    if (!address) return [];
    const allCampaigns = await getCampaigns();
    return allCampaigns.filter((c) => c.owner.toLowerCase() === address.toLowerCase());
  }, [address, getCampaigns]);

  const getBackedCampaigns = useCallback(async () => {
    if (!address) return [];
    const contract = getReadContract();
    if (!contract) return [];
    const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
    const allCampaigns = await getCampaigns();

    const results = await Promise.all(
      allCampaigns.map(async (campaign) => {
        try {
          const contributionWei = await contract.methods.getContribution(campaign.pId, address).call();
          if (BigInt(contributionWei.toString()) > 0n) {
            return {
              ...campaign,
              myContribution: provider.utils.fromWei(contributionWei.toString(), "ether"),
            };
          }
          return null;
        } catch {
          return null;
        }
      })
    );

    return results.filter(Boolean);
  }, [address, getReadContract, getCampaigns, walletWeb3, isWrongNetwork, readWeb3]);

  const donate = useCallback(
    async (pId, amountEth) => {
      const contract = getWriteContract();
      const numericAmount = Number(amountEth);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error("Please enter a valid donation amount greater than 0 ETH.");
      }
      const valueWei = walletWeb3.utils.toWei(String(amountEth).trim(), "ether");
      const receipt = await contract.methods.donateToCampaign(Number(pId)).send({
        from: address,
        value: valueWei,
      });
      await refreshBalance(address, walletWeb3);
      return { receipt, tx: recordTx("Contribution Sent to Escrow", receipt) };
    },
    [address, getWriteContract, walletWeb3, refreshBalance, recordTx]
  );

  const withdrawFunds = useCallback(
    async (pId) => {
      const contract = getWriteContract();
      const receipt = await contract.methods.withdrawFunds(Number(pId)).send({ from: address });
      await refreshBalance(address, walletWeb3);
      return { receipt, tx: recordTx("Funds Withdrawn", receipt) };
    },
    [address, getWriteContract, walletWeb3, refreshBalance, recordTx]
  );

  const claimRefund = useCallback(
    async (pId) => {
      const contract = getWriteContract();
      const receipt = await contract.methods.claimRefund(Number(pId)).send({ from: address });
      await refreshBalance(address, walletWeb3);
      return { receipt, tx: recordTx("Refund Claimed", receipt) };
    },
    [address, getWriteContract, walletWeb3, refreshBalance, recordTx]
  );

  const getDonations = useCallback(
    async (pId) => {
      const contract = getReadContract();
      if (!contract) return [];
      const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
      const result = await contract.methods.getDonators(Number(pId)).call();
      const donators = result[0] || [];
      const donations = result[1] || [];

      return donators.map((donator, i) => ({
        donator,
        donation: provider.utils.fromWei(donations[i].toString(), "ether"),
      }));
    },
    [getReadContract, walletWeb3, isWrongNetwork, readWeb3]
  );

  const getMyContribution = useCallback(
    async (pId) => {
      if (!address) return "0";
      const contract = getReadContract();
      if (!contract) return "0";
      const provider = walletWeb3 && !isWrongNetwork ? walletWeb3 : readWeb3;
      const amountWei = await contract.methods.getContribution(Number(pId), address).call();
      return provider.utils.fromWei(amountWei.toString(), "ether");
    },
    [address, getReadContract, walletWeb3, isWrongNetwork, readWeb3]
  );

  const saveContractAddress = useCallback(
    async (newAddress, forChainId = targetChainId, skipCodeCheck = false) => {
      const cleaned = (newAddress || "").trim();
      if (!cleaned) {
        try {
          localStorage.removeItem(getContractStorageKey(forChainId));
        } catch {
          // Ignore storage error
        }
        setContractVersion((v) => v + 1);
        return "";
      }
      if (!Web3.utils.isAddress(cleaned)) {
        throw new Error("Invalid contract address. Please paste a valid 0x... Ethereum address.");
      }

      if (!skipCodeCheck) {
        const net = getNetworkConfig(forChainId);
        const checker = new Web3(net.rpcUrl);
        const code = await checker.eth.getCode(cleaned);
        if (!code || code === "0x" || code === "0x0") {
          throw new Error(
            `No smart contract was found at ${cleaned} on ${net.name}. Make sure you pasted the deployed CrowdFunding contract address (not your wallet address) and selected the right network.`
          );
        }
      }

      try {
        localStorage.setItem(getContractStorageKey(forChainId), cleaned);
      } catch {
        // Ignore storage error
      }
      setContractVersion((v) => v + 1);
      return cleaned;
    },
    [targetChainId]
  );

  const seedSampleCampaigns = useCallback(
    async (onProgress) => {
      const contract = getWriteContract();
      const nowSec = Math.floor(Date.now() / 1000);
      const day = 24 * 60 * 60;

      const samples = [
        {
          name: "Aarav Mehta",
          title: "Solar-Powered Community Library",
          category: "Community Projects",
          description:
            "Installing rooftop solar panels, LED lighting, and 12 study desks so neighborhood students can read safely every evening.",
          target: "0.05",
          deadline: nowSec + 14 * day,
          image: "./images/cover-solar.jpg",
          metadataCid: "",
        },
        {
          name: "Priya Nair",
          title: "Campus Biodegradable Packaging Lab",
          category: "Student Ventures",
          description:
            "Building a student-run prototype lab that converts agricultural husk waste into compostable food containers for campus canteens.",
          target: "0.03",
          deadline: nowSec + 9 * day,
          image: "./images/cover-eco.jpg",
          metadataCid: "",
        },
        {
          name: "Rohan Verma",
          title: "Clean Drinking Water Filters",
          category: "Social Causes",
          description:
            "Deploying gravity-fed ceramic filtration stations across three rural primary schools with transparent on-chain tracking.",
          target: "0.04",
          deadline: nowSec + 21 * day,
          image: "./images/cover-water.jpg",
          metadataCid: "",
        },
        {
          name: "Meera Kapoor",
          title: "Indie Documentary: Voices of the River",
          category: "Creative Work",
          description:
            "An open-access short film documenting community river restoration efforts, fishermen stories, and ecology tools.",
          target: "0.02",
          deadline: nowSec + 5 * day,
          image: "./images/cover-film.jpg",
          metadataCid: "",
        },
      ];

      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        onProgress?.(`Approve campaign ${i + 1}/4 in MetaMask: ${s.title}`);
        const targetWei = walletWeb3.utils.toWei(s.target, "ether");
        await contract.methods
          .createCampaign(
            s.name,
            s.title,
            s.category,
            s.description,
            targetWei,
            s.deadline,
            s.image,
            s.metadataCid
          )
          .send({ from: address });
      }

      await refreshBalance(address, walletWeb3, getActiveProvider());
      setContractVersion((v) => v + 1);
      return samples.length;
    },
    [address, getWriteContract, walletWeb3, refreshBalance, getActiveProvider]
  );

  const deployContractWithWallet = useCallback(async () => {
    if (!CONTRACT_BYTECODE || CONTRACT_BYTECODE.length < 10) {
      throw new Error("Contract bytecode is not bundled. Run Hardhat compile and sync first.");
    }
    const ethereum = getActiveProvider();
    if (!ethereum) {
      throw new Error("MetaMask was not detected in this browser.");
    }
    let activeAddr = address;
    let activeWeb3 = walletWeb3;
    if (!activeAddr || !activeWeb3) {
      await ethereum.request({ method: "eth_requestAccounts" });
      await syncWalletState(ethereum);
      activeWeb3 = new Web3(ethereum);
      const accounts = await ethereum.request({ method: "eth_accounts" });
      activeAddr = accounts[0] || "";
    }
    if (!activeAddr) {
      throw new Error("Please unlock MetaMask and select an account.");
    }

    const currentChain = Number(BigInt(await ethereum.request({ method: "eth_chainId" })));
    if (currentChain !== targetChainId) {
      await switchToNetwork(targetChainId);
    }

    const deployerContract = new activeWeb3.eth.Contract(CONTRACT_ABI);
    const deployed = await deployerContract
      .deploy({ data: CONTRACT_BYTECODE })
      .send({ from: activeAddr });

    const deployedAddress = deployed?.options?.address;
    if (!deployedAddress) {
      throw new Error("Deployment succeeded, but no contract address was returned.");
    }

    await saveContractAddress(deployedAddress, targetChainId, true);
    await refreshBalance(activeAddr, activeWeb3, ethereum);

    const txInfo = {
      action: "Escrow Contract Deployed",
      hash: "",
      chainId: targetChainId,
      networkName: activeNetwork.shortName,
      explorerUrl: "",
    };
    setLastTx(null);
    return { address: deployedAddress, tx: txInfo };
  }, [
    getActiveProvider,
    address,
    walletWeb3,
    syncWalletState,
    targetChainId,
    switchToNetwork,
    saveContractAddress,
    refreshBalance,
    activeNetwork.shortName,
  ]);

  const value = {
    address,
    balance,
    chainId,
    targetChainId,
    activeNetwork,
    contractAddress,
    isContractConfigured,
    isWrongNetwork,
    isConnecting,
    walletError,
    setWalletError,
    lastTx,
    setLastTx,
    isTestnetModalOpen,
    setIsTestnetModalOpen,
    searchQuery,
    setSearchQuery,
    connect,
    disconnect,
    selectNetwork,
    switchToTargetNetwork,
    saveContractAddress,
    deployContractWithWallet,
    seedSampleCampaigns,
    createCampaign: publishCampaign,
    getCampaigns,
    getCampaignById,
    getUserCampaigns,
    getBackedCampaigns,
    donate,
    withdrawFunds,
    claimRefund,
    getDonations,
    getMyContribution,
  };

  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
};

export const useStateContext = () => useContext(StateContext);
