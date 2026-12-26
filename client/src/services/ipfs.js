const DEFAULT_GATEWAY = "https://ipfs.io/ipfs/";
const PINATA_STORAGE_KEY = "crowdfunding_pinata_jwt";

const normalizeGateway = (gateway) => {
  const value = (gateway || DEFAULT_GATEWAY).trim();
  return value.endsWith("/") ? value : `${value}/`;
};

export const IPFS_GATEWAY = normalizeGateway(import.meta.env.VITE_IPFS_GATEWAY);
const ENV_PINATA_JWT = (import.meta.env.VITE_PINATA_JWT || "").trim();
const IPFS_API_URL = (import.meta.env.VITE_IPFS_API_URL || "").trim();

export const getSavedPinataJwt = () => {
  try {
    return (localStorage.getItem(PINATA_STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
};

export const savePinataJwt = (jwt) => {
  const cleaned = (jwt || "").trim();
  try {
    if (cleaned) localStorage.setItem(PINATA_STORAGE_KEY, cleaned);
    else localStorage.removeItem(PINATA_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return cleaned;
};

const getActivePinataJwt = () => getSavedPinataJwt() || ENV_PINATA_JWT;

export const getIpfsMode = () => {
  if (getActivePinataJwt()) return "pinata";
  if (IPFS_API_URL) return "local";
  return "manual";
};

export const isIpfsUploadConfigured = () => getIpfsMode() !== "manual";

export const extractCid = (value) => {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (trimmed.startsWith("ipfs://")) {
    return trimmed.slice("ipfs://".length).replace(/^ipfs\//, "");
  }
  const ipfsPathMatch = trimmed.match(/\/ipfs\/([^?#]+)/);
  if (ipfsPathMatch) return ipfsPathMatch[1];
  if (/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-zA-Z0-9]{20,})/.test(trimmed)) {
    return trimmed;
  }
  return "";
};

export const resolveIpfsUrl = (value) => {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("ipfs://")) {
    const cid = trimmed.slice("ipfs://".length).replace(/^ipfs\//, "");
    return `${IPFS_GATEWAY}${cid}`;
  }

  if (/^(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-zA-Z0-9]{20,})/.test(trimmed)) {
    return `${IPFS_GATEWAY}${trimmed}`;
  }

  return trimmed;
};

export const uploadFileToIpfs = async (file) => {
  const mode = getIpfsMode();
  const pinataJwt = getActivePinataJwt();

  if (mode === "pinata" && pinataJwt) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pinataJwt}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata upload failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const cid = data.IpfsHash;
    return {
      cid,
      uri: `ipfs://${cid}`,
      url: resolveIpfsUrl(`ipfs://${cid}`),
      name: file.name,
      type: file.type,
      size: file.size,
    };
  }

  if (mode === "local") {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(IPFS_API_URL, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Local IPFS upload failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const cid = data.Hash;
    return {
      cid,
      uri: `ipfs://${cid}`,
      url: resolveIpfsUrl(`ipfs://${cid}`),
      name: file.name,
      type: file.type,
      size: file.size,
    };
  }

  throw new Error(
    "IPFS upload needs a free Pinata JWT (add it in the Testnet Hub or below), or pick one of the preset cover images / paste an image URL."
  );
};

export const uploadJsonToIpfs = async (json, name = "campaign-metadata.json") => {
  const mode = getIpfsMode();
  const pinataJwt = getActivePinataJwt();

  if (mode === "pinata" && pinataJwt) {
    const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${pinataJwt}`,
      },
      body: JSON.stringify({
        pinataMetadata: { name },
        pinataContent: json,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata metadata upload failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const cid = data.IpfsHash;
    return {
      cid,
      uri: `ipfs://${cid}`,
      url: resolveIpfsUrl(`ipfs://${cid}`),
    };
  }

  if (mode === "local") {
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
    const file = new File([blob], name, { type: "application/json" });
    return uploadFileToIpfs(file);
  }

  throw new Error(
    "IPFS upload needs a free Pinata JWT (add it in the Testnet Hub or below)."
  );
};

export const fetchIpfsMetadata = async (cidOrUri) => {
  const cid = extractCid(cidOrUri);
  if (!cid && !cidOrUri) return null;

  const url = resolveIpfsUrl(cidOrUri);
  if (!url) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
};
