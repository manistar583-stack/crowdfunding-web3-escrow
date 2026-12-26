const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const artifactPath = path.resolve(__dirname, "../../client/src/contracts/CrowdFunding.json");
  if (!fs.existsSync(artifactPath)) {
    throw new Error("Run `npm run deploy:local` before running seed.js.");
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const network = await hre.ethers.provider.getNetwork();
  const chainId = String(network.chainId);
  const contractAddress = artifact.addresses?.[chainId] || artifact.address;

  if (!contractAddress) {
    throw new Error(`No deployed contract address found for chainId ${chainId}.`);
  }

  const contract = await hre.ethers.getContractAt("CrowdFunding", contractAddress);
  const existingCount = Number(await contract.numberOfCampaigns());
  if (existingCount > 0) {
    console.log(`Contract already has ${existingCount} campaign(s); skipping duplicate seed.`);
    return;
  }

  const [creator1, creator2, backer1, backer2, backer3] = await hre.ethers.getSigners();
  const latestBlock = await hre.ethers.provider.getBlock("latest");
  const now = latestBlock.timestamp;
  const day = 24 * 60 * 60;

  const campaigns = [
    {
      signer: creator1,
      creatorName: "Aarav Mehta",
      title: "Solar-Powered Community Library",
      category: "Community Projects",
      description:
        "Installing rooftop solar panels, LED lighting, and 12 study desks so students in our neighborhood can read safely every evening with zero electricity outages.",
      target: "5",
      deadline: now + 14 * day,
      image: "./images/cover-solar.jpg",
      metadataCid: "",
      donations: [
        { signer: backer1, eth: "1.5" },
        { signer: backer2, eth: "1.35" },
      ],
    },
    {
      signer: creator2,
      creatorName: "Priya Nair",
      title: "Campus Biodegradable Packaging Lab",
      category: "Student Ventures",
      description:
        "Building a student-run prototype lab that converts agricultural husk waste into compostable food containers for local campus canteens.",
      target: "3",
      deadline: now + 9 * day,
      image: "./images/cover-eco.jpg",
      metadataCid: "",
      donations: [
        { signer: backer1, eth: "1.1" },
        { signer: backer3, eth: "1.3" },
      ],
    },
    {
      signer: creator1,
      creatorName: "Rohan Verma",
      title: "Clean Drinking Water Filters",
      category: "Social Causes",
      description:
        "Deploying gravity-fed ceramic filtration stations across three rural primary schools, with maintenance training and transparent on-chain expense tracking.",
      target: "4",
      deadline: now + 21 * day,
      image: "./images/cover-water.jpg",
      metadataCid: "",
      donations: [{ signer: backer2, eth: "1.2" }],
    },
    {
      signer: creator2,
      creatorName: "Meera Kapoor",
      title: "Indie Documentary: Voices of the River",
      category: "Creative Work",
      description:
        "An open-access short film documenting community river restoration efforts, fishermen stories, and low-cost ecology tools shared under Creative Commons.",
      target: "2",
      deadline: now + 5 * day,
      image: "./images/cover-film.jpg",
      metadataCid: "",
      donations: [
        { signer: backer1, eth: "1.25" },
        { signer: backer3, eth: "0.85" },
      ],
    },
  ];

  console.log(`Seeding ${campaigns.length} campaigns to CrowdFunding at ${contractAddress}...`);

  for (let i = 0; i < campaigns.length; i++) {
    const c = campaigns[i];
    const tx = await contract
      .connect(c.signer)
      .createCampaign(
        c.creatorName,
        c.title,
        c.category,
        c.description,
        hre.ethers.parseEther(c.target),
        c.deadline,
        c.image,
        c.metadataCid
      );
    await tx.wait();

    for (const d of c.donations) {
      const dTx = await contract
        .connect(d.signer)
        .donateToCampaign(i, { value: hre.ethers.parseEther(d.eth) });
      await dTx.wait();
    }

    const total = c.donations.reduce((s, d) => s + Number(d.eth), 0);
    console.log(`  [${i}] ${c.title} (${total}/${c.target} ETH escrowed)`);
  }

  const escrowBalance = await hre.ethers.provider.getBalance(contractAddress);
  console.log(`Seed complete! Contract escrow balance: ${hre.ethers.formatEther(escrowBalance)} ETH`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
