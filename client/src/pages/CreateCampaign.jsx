import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomButton, FormField, Loader } from "../components";
import { CAMPAIGN_CATEGORIES } from "../constants";
import { useStateContext } from "../context";
import { getIpfsMode, isIpfsUploadConfigured, uploadFileToIpfs, uploadJsonToIpfs } from "../services/ipfs";
import { parseWeb3Error } from "../utils";

const COVER_PRESETS = [
  { label: "Solar Library", path: "./images/cover-solar.jpg" },
  { label: "Eco Lab", path: "./images/cover-eco.jpg" },
  { label: "Clean Water", path: "./images/cover-water.jpg" },
  { label: "Documentary", path: "./images/cover-film.jpg" },
];

const getDefaultDeadline = () => {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const CreateCampaign = () => {
  const navigate = useNavigate();
  const { address, connect, createCampaign, activeNetwork, isContractConfigured, setIsTestnetModalOpen } =
    useStateContext();

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [supportingFiles, setSupportingFiles] = useState([]);

  const [form, setForm] = useState({
    name: "",
    title: "",
    category: CAMPAIGN_CATEGORIES[0],
    description: "",
    target: "",
    deadline: getDefaultDeadline(),
    image: COVER_PRESETS[0].path,
    metadataCid: "",
  });

  const ipfsMode = getIpfsMode();
  const ipfsUploadReady = isIpfsUploadConfigured();

  const handleFieldChange = (fieldName, e) => {
    setForm((prev) => ({ ...prev, [fieldName]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isContractConfigured) {
      setError(
        `Smart contract is not deployed on ${activeNetwork.name} yet. Open the Testnet Hub to deploy in 1 click or paste your 0x... address.`
      );
      setIsTestnetModalOpen(true);
      return;
    }

    if (!address) {
      try {
        await connect();
      } catch (err) {
        setError(parseWeb3Error(err));
        return;
      }
    }

    if (!form.title.trim()) {
      setError("Please enter a campaign title.");
      return;
    }

    const numericTarget = Number(form.target);
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setError("Goal amount must be a number greater than 0 ETH (e.g. 0.05).");
      return;
    }

    const deadlineMs = new Date(form.deadline).getTime();
    if (!Number.isFinite(deadlineMs) || deadlineMs <= Date.now()) {
      setError("End date & time must be in the future.");
      return;
    }

    if (!imageFile && !form.image.trim()) {
      setError("Please select a preset cover image, upload to IPFS, or paste an image URL / CID.");
      return;
    }

    if (imageFile && !ipfsUploadReady) {
      setError(
        "To upload a local file directly to IPFS, add your free Pinata JWT in the Testnet Hub — or clear the selected file and use a preset cover or image URL."
      );
      setIsTestnetModalOpen(true);
      return;
    }

    setIsLoading(true);
    try {
      let imageUri = form.image.trim();
      let metadataCid = form.metadataCid.trim();

      if (imageFile && ipfsUploadReady) {
        setLoadingMessage("Uploading cover image to IPFS...");
        const uploadedImage = await uploadFileToIpfs(imageFile);
        imageUri = uploadedImage.uri;
      }

      const uploadedAttachments = [];
      if (supportingFiles.length > 0 && ipfsUploadReady) {
        setLoadingMessage(`Uploading ${supportingFiles.length} supporting file(s) to IPFS...`);
        for (const file of supportingFiles) {
          const uploaded = await uploadFileToIpfs(file);
          uploadedAttachments.push({
            name: file.name,
            type: file.type,
            size: file.size,
            cid: uploaded.cid,
            uri: uploaded.uri,
          });
        }
      }

      if (ipfsUploadReady) {
        setLoadingMessage("Pinning campaign metadata JSON to IPFS...");
        const metadata = {
          version: 1,
          title: form.title.trim(),
          category: form.category,
          creatorName: form.name.trim(),
          description: form.description.trim(),
          image: imageUri,
          supportingFiles: uploadedAttachments,
          createdAt: new Date().toISOString(),
        };
        const uploadedMeta = await uploadJsonToIpfs(metadata, `${form.title.trim()}-metadata.json`);
        metadataCid = uploadedMeta.uri;
      }

      setLoadingMessage(`Confirm transaction on ${activeNetwork.shortName} in MetaMask...`);
      await createCampaign({ ...form, image: imageUri, metadataCid });
      navigate("/");
    } catch (err) {
      setError(parseWeb3Error(err));
    } finally {
      setIsLoading(false);
      setLoadingMessage("");
    }
  };

  return (
    <div className="glass-panel rounded-[26px] sm:p-10 p-5">
      {isLoading && <Loader message={loadingMessage || "Processing..."} />}

      <div className="max-w-2xl mb-8">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#78d7a2] font-semibold mb-1.5">
          Launch on {activeNetwork.shortName}
        </p>
        <h1 className="font-display font-extrabold text-[30px] sm:text-[36px] tracking-[-1.2px] text-[#f3f5ef]">
          Start a campaign.
        </h1>
        <p className="text-sm text-[#91a096] mt-2">
          Publish your project with smart contract escrow rules and IPFS content identifiers.
        </p>
      </div>

      <div className="mb-6 rounded-[14px] border border-[rgba(226,239,226,0.09)] bg-[#0c1511]/80 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#91a096]">
          IPFS Storage:{" "}
          <strong className={ipfsUploadReady ? "text-[#b7f36b]" : "text-amber-200"}>
            {ipfsMode === "pinata"
              ? "Pinata IPFS Upload Active"
              : ipfsMode === "local"
              ? "Local IPFS Node Active"
              : "Preset Covers / Manual CID Mode"}
          </strong>
        </span>
        {!ipfsUploadReady && (
          <button
            type="button"
            onClick={() => setIsTestnetModalOpen(true)}
            className="text-[#b7f36b] font-semibold hover:underline"
          >
            Add free Pinata JWT for file uploads ↗
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-[12px] border border-red-400/35 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full flex flex-col gap-6">
        <div className="flex flex-wrap gap-6">
          <FormField
            labelName="Your Name *"
            placeholder="Alex Rivera"
            inputType="text"
            value={form.name}
            handleChange={(e) => handleFieldChange("name", e)}
          />
          <FormField
            labelName="Campaign Title *"
            placeholder="Solar-Powered Community Library"
            inputType="text"
            value={form.title}
            handleChange={(e) => handleFieldChange("title", e)}
          />
        </div>

        <label className="w-full flex flex-col">
          <span className="font-medium text-[13px] text-[#91a096] mb-2">Category *</span>
          <select
            value={form.category}
            onChange={(e) => handleFieldChange("category", e)}
            className="py-3.5 px-4 outline-none border border-[rgba(226,239,226,0.1)] bg-[#0c1511]/80 text-[#f3f5ef] text-[14px] rounded-[12px] focus:border-[#b7f36b]/60"
          >
            {CAMPAIGN_CATEGORIES.map((category) => (
              <option key={category} value={category} className="bg-[#121e18]">
                {category}
              </option>
            ))}
          </select>
        </label>

        <FormField
          labelName="Story / Description *"
          placeholder="Tell backers what you are building, why it matters, and how funds will be used."
          isTextArea
          value={form.description}
          handleChange={(e) => handleFieldChange("description", e)}
        />

        <div className="rounded-[16px] bg-[#17241d] border border-[#b7f36b]/25 p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-[12px] bg-[#b7f36b] text-[#0c1511] flex items-center justify-center font-bold shrink-0">
            ✓
          </div>
          <div>
            <h4 className="font-display font-bold text-[16px] text-[#f3f5ef]">
              Smart Contract Escrow Protection
            </h4>
            <p className="text-[13px] text-[#91a096] mt-1">
              Contributions stay locked in the Solidity contract until the deadline. You withdraw 100% if the target is met; backers claim full refunds if it is not.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <FormField
            labelName="Funding Goal (ETH) *"
            placeholder="0.05"
            inputType="number"
            step="0.0001"
            min="0.0001"
            value={form.target}
            handleChange={(e) => handleFieldChange("target", e)}
          />
          <FormField
            labelName="Deadline (Date & Time) *"
            inputType="datetime-local"
            value={form.deadline}
            handleChange={(e) => handleFieldChange("deadline", e)}
          />
        </div>

        <div className="rounded-[16px] border border-[rgba(226,239,226,0.09)] bg-[#0c1511]/60 p-5 flex flex-col gap-5">
          <h3 className="font-display font-bold text-[#f3f5ef] text-[15px]">
            Campaign Media &amp; Supporting Files (IPFS)
          </h3>

          {/* Quick Preset Cover Images */}
          <div>
            <span className="text-[12.5px] text-[#91a096] block mb-2.5">
              Quick-pick a built-in cover image:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COVER_PRESETS.map((preset) => {
                const selected = !imageFile && form.image === preset.path;
                return (
                  <button
                    key={preset.path}
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setForm((prev) => ({ ...prev, image: preset.path }));
                    }}
                    className={`rounded-[12px] overflow-hidden border text-left transition ${
                      selected
                        ? "border-[#b7f36b] ring-2 ring-[#b7f36b]/40"
                        : "border-white/10 hover:border-white/30"
                    }`}
                  >
                    <img src={preset.path} alt={preset.label} className="w-full h-20 object-cover" />
                    <span className="block px-2 py-1.5 text-[11px] font-medium text-[#f3f5ef] bg-[#121e18] truncate">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Always-visible IPFS File Upload Pickers */}
          <div className="flex flex-wrap gap-6 pt-1 border-t border-[rgba(226,239,226,0.07)]">
            <label className="flex-1 min-w-[220px] flex flex-col">
              <span className="text-[12.5px] text-[#91a096] mb-2">
                Upload Cover Image to IPFS {!ipfsUploadReady && "(requires Pinata JWT)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="text-sm text-[#91a096] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#b7f36b] file:text-[#0c1511] file:font-semibold hover:file:bg-[#c6fa82]"
              />
              {imageFile && (
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-xs text-[#78d7a2]">Selected: {imageFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setImageFile(null)}
                    className="text-xs text-red-300 hover:underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </label>

            <label className="flex-1 min-w-[220px] flex flex-col">
              <span className="text-[12.5px] text-[#91a096] mb-2">
                Supporting Files (PDF, docs, images)
              </span>
              <input
                type="file"
                multiple
                onChange={(e) => setSupportingFiles(Array.from(e.target.files || []))}
                className="text-sm text-[#91a096] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[#17241d] file:text-[#f3f5ef] file:font-medium hover:file:bg-[#1f3027]"
              />
              {supportingFiles.length > 0 && (
                <span className="text-xs text-[#78d7a2] mt-1.5">
                  {supportingFiles.length} file(s) ready for IPFS
                </span>
              )}
            </label>
          </div>

          <FormField
            labelName="Cover Image IPFS CID or URL"
            placeholder="./images/cover-solar.jpg or ipfs://Qm... or https://..."
            inputType="text"
            required={!imageFile}
            value={form.image}
            handleChange={(e) => {
              setImageFile(null);
              handleFieldChange("image", e);
            }}
          />

          <FormField
            labelName="Existing IPFS Metadata CID (optional)"
            placeholder="ipfs://Qm... or bafy..."
            inputType="text"
            required={false}
            value={form.metadataCid}
            handleChange={(e) => handleFieldChange("metadataCid", e)}
          />
        </div>

        <div className="flex justify-start pt-2">
          <CustomButton
            btnType="submit"
            title={isLoading ? "Submitting..." : "Publish Campaign"}
            styles="bg-[#b7f36b] hover:bg-[#c6fa82] shadow-lime px-8"
            disabled={isLoading}
          />
        </div>
      </form>
    </div>
  );
};

export default CreateCampaign;
