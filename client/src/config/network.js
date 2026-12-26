import contractArtifact from "../contracts/CrowdFunding.json";

export const DEFAULT_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 11155111);

export const NETWORK_CONFIGS = {
  11155111: {
    chainId: 11155111,
    chainIdHex: "0xaa36a7",
    name: "Ethereum Sepolia",
    shortName: "Sepolia Testnet",
    badge: "Testnet",
    rpcUrl:
      import.meta.env.VITE_SEPOLIA_RPC_URL ||
      import.meta.env.VITE_RPC_URL ||
      "https://ethereum-sepolia-rpc.publicnode.com",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    blockExplorer: "https://sepolia.etherscan.io",
    isTestnet: true,
  },
  31337: {
    chainId: 31337,
    chainIdHex: "0x7a69",
    name: "Hardhat Localhost",
    shortName: "Local Hardhat",
    badge: "Local",
    rpcUrl: import.meta.env.VITE_LOCAL_RPC_URL || "http://127.0.0.1:8545",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    blockExplorer: "",
    isTestnet: true,
  },
};

export const SUPPORTED_NETWORKS = [NETWORK_CONFIGS[11155111], NETWORK_CONFIGS[31337]];

export const SEPOLIA_FAUCETS = [
  {
    name: "Google Cloud Web3 Faucet",
    url: "https://cloud.google.com/application/web3/faucet/ethereum/sepolia",
    note: "Free Sepolia ETH with a Google account (no mainnet balance required).",
  },
  {
    name: "Alchemy Sepolia Faucet",
    url: "https://www.alchemy.com/faucets/ethereum-sepolia",
    note: "Fast daily drip for developers testing smart contracts.",
  },
  {
    name: "Chainlink Sepolia Faucet",
    url: "https://faucets.chain.link/sepolia",
    note: "Reliable testnet ETH faucet supporting MetaMask directly.",
  },
  {
    name: "Sepolia PoW Faucet",
    url: "https://sepolia-faucet.pk910.de/",
    note: "Browser mining faucet — no sign-in required.",
  },
];

export const getNetworkConfig = (chainId) =>
  NETWORK_CONFIGS[Number(chainId)] || {
    chainId: Number(chainId),
    chainIdHex: `0x${Number(chainId).toString(16)}`,
    name: `Chain ${chainId}`,
    shortName: `Chain ${chainId}`,
    badge: "Custom",
    rpcUrl: import.meta.env.VITE_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    blockExplorer: "",
    isTestnet: true,
  };

export const getContractStorageKey = (chainId) => `crowdfunding_contract_${chainId}`;

export const getContractAddressForChain = (chainId) => {
  const id = String(chainId);
  try {
    const saved = localStorage.getItem(getContractStorageKey(id));
    if (saved && /^0x[a-fA-F0-9]{40}$/.test(saved.trim())) {
      return saved.trim();
    }
  } catch {
    // Ignore storage access errors
  }
  if (id === "11155111" && import.meta.env.VITE_SEPOLIA_CONTRACT_ADDRESS) {
    return import.meta.env.VITE_SEPOLIA_CONTRACT_ADDRESS.trim();
  }
  if (id === "31337" && import.meta.env.VITE_LOCAL_CONTRACT_ADDRESS) {
    return import.meta.env.VITE_LOCAL_CONTRACT_ADDRESS.trim();
  }
  if (
    import.meta.env.VITE_CONTRACT_ADDRESS &&
    Number(import.meta.env.VITE_CHAIN_ID || DEFAULT_CHAIN_ID) === Number(chainId)
  ) {
    return import.meta.env.VITE_CONTRACT_ADDRESS.trim();
  }
  return (contractArtifact?.addresses?.[id] || "").trim();
};

export const getExplorerTxUrl = (chainId, txHash) => {
  if (!txHash) return "";
  const explorer = getNetworkConfig(chainId).blockExplorer;
  return explorer ? `${explorer}/tx/${txHash}` : "";
};

export const getExplorerAddressUrl = (chainId, address) => {
  if (!address) return "";
  const explorer = getNetworkConfig(chainId).blockExplorer;
  return explorer ? `${explorer}/address/${address}` : "";
};

export const CONTRACT_ABI = contractArtifact?.abi || [];
export const CONTRACT_BYTECODE = contractArtifact?.bytecode || "";

// Backwards-compatible exports for any direct imports
export const TARGET_CHAIN_ID = DEFAULT_CHAIN_ID;
export const ACTIVE_NETWORK = getNetworkConfig(DEFAULT_CHAIN_ID);
export const CONTRACT_ADDRESS = getContractAddressForChain(DEFAULT_CHAIN_ID);
