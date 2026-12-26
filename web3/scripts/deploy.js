const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log(`Deploying CrowdFunding with account: ${deployer.address}`);
  console.log(`Network: ${hre.network.name} (chainId: ${chainId})`);

  const CrowdFunding = await hre.ethers.getContractFactory("CrowdFunding");
  const contract = await CrowdFunding.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`CrowdFunding deployed to: ${address}`);

  const artifact = await hre.artifacts.readArtifact("CrowdFunding");
  const outputDir = path.resolve(__dirname, "../../client/src/contracts");
  fs.mkdirSync(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, "CrowdFunding.json");
  let existing = {};
  if (fs.existsSync(outputPath)) {
    try {
      existing = JSON.parse(fs.readFileSync(outputPath, "utf8"));
    } catch {
      existing = {};
    }
  }

  const deployedAddresses = {
    ...(existing.addresses || {}),
    [String(chainId)]: address,
  };

  const payload = {
    contractName: "CrowdFunding",
    address,
    chainId,
    network: hre.network.name,
    addresses: deployedAddresses,
    abi: artifact.abi,
    bytecode: artifact.bytecode,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2));
  console.log(`Synced ABI and deployment info to ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
