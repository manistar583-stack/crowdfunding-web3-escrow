const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("CrowdFunding", function () {
  async function deployFixture() {
    const [owner, donor1, donor2, outsider] = await ethers.getSigners();
    const CrowdFunding = await ethers.getContractFactory("CrowdFunding");
    const contract = await CrowdFunding.deploy();
    await contract.waitForDeployment();

    const now = await time.latest();
    const deadline = now + 7 * 24 * 60 * 60; // 7 days from now
    const target = ethers.parseEther("2");

    return { contract, owner, donor1, donor2, outsider, now, deadline, target };
  }

  describe("createCampaign", function () {
    it("creates a campaign with msg.sender as owner and stores metadata", async function () {
      const { contract, owner, deadline, target } = await deployFixture();

      await expect(
        contract
          .connect(owner)
          .createCampaign(
            "Alice",
            "Solar Library",
            "Community",
            "Solar panels for a village library",
            target,
            deadline,
            "ipfs://QmImageCid",
            "ipfs://QmMetadataCid"
          )
      )
        .to.emit(contract, "CampaignCreated")
        .withArgs(0, owner.address, "Solar Library", "Community", target, deadline, "ipfs://QmMetadataCid");

      const campaign = await contract.getCampaign(0);
      expect(campaign.owner).to.equal(owner.address);
      expect(campaign.creatorName).to.equal("Alice");
      expect(campaign.title).to.equal("Solar Library");
      expect(campaign.category).to.equal("Community");
      expect(campaign.target).to.equal(target);
      expect(campaign.deadline).to.equal(deadline);
      expect(campaign.amountCollected).to.equal(0);
      expect(campaign.image).to.equal("ipfs://QmImageCid");
      expect(campaign.metadataCid).to.equal("ipfs://QmMetadataCid");
      expect(campaign.withdrawn).to.equal(false);
      expect(await contract.numberOfCampaigns()).to.equal(1);
    });

    it("rejects past deadline, zero target, or empty title", async function () {
      const { contract, now, deadline, target } = await deployFixture();

      await expect(
        contract.createCampaign("Alice", "Bad", "Community", "desc", target, now - 10, "", "")
      ).to.be.revertedWith("The deadline should be a date in the future.");

      await expect(
        contract.createCampaign("Alice", "Bad", "Community", "desc", 0, deadline, "", "")
      ).to.be.revertedWith("Target must be greater than zero.");

      await expect(
        contract.createCampaign("Alice", "", "Community", "desc", target, deadline, "", "")
      ).to.be.revertedWith("Title is required.");
    });
  });

  describe("donateToCampaign (escrow)", function () {
    it("holds donated ETH in escrow instead of forwarding immediately", async function () {
      const { contract, owner, donor1, deadline, target } = await deployFixture();
      await contract.connect(owner).createCampaign("Alice", "Solar", "Community", "desc", target, deadline, "", "");

      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
      const amount = ethers.parseEther("1");

      await expect(contract.connect(donor1).donateToCampaign(0, { value: amount }))
        .to.emit(contract, "DonationReceived")
        .withArgs(0, donor1.address, amount, amount);

      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      expect(ownerBalanceAfter).to.equal(ownerBalanceBefore);
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(amount);
      expect(await contract.getContribution(0, donor1.address)).to.equal(amount);
    });

    it("rejects zero donations, invalid IDs, and donations after deadline", async function () {
      const { contract, donor1, deadline, target } = await deployFixture();
      await contract.createCampaign("Alice", "Solar", "Community", "desc", target, deadline, "", "");

      await expect(contract.connect(donor1).donateToCampaign(0, { value: 0 })).to.be.revertedWith(
        "Donation must be greater than zero."
      );
      await expect(
        contract.connect(donor1).donateToCampaign(99, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Campaign does not exist.");

      await time.increaseTo(deadline);
      await expect(
        contract.connect(donor1).donateToCampaign(0, { value: ethers.parseEther("0.1") })
      ).to.be.revertedWith("Campaign deadline has passed.");
    });
  });

  describe("withdrawFunds (target met)", function () {
    it("allows only the creator to withdraw once after deadline when target is met", async function () {
      const { contract, owner, donor1, donor2, outsider, deadline, target } = await deployFixture();
      await contract.connect(owner).createCampaign("Alice", "Solar", "Community", "desc", target, deadline, "", "");

      await contract.connect(donor1).donateToCampaign(0, { value: ethers.parseEther("1.2") });
      await contract.connect(donor2).donateToCampaign(0, { value: ethers.parseEther("1.0") });

      // Before deadline -> blocked
      await expect(contract.connect(owner).withdrawFunds(0)).to.be.revertedWith("Campaign has not ended yet.");

      await time.increaseTo(deadline);
      expect(await contract.getCampaignStatus(0)).to.equal(1); // Successful

      // Non-owner blocked
      await expect(contract.connect(outsider).withdrawFunds(0)).to.be.revertedWith(
        "Only the campaign owner can withdraw funds."
      );

      // Refunds blocked when target met
      await expect(contract.connect(donor1).claimRefund(0)).to.be.revertedWith(
        "Funding target was reached; refunds unavailable."
      );

      const expectedAmount = ethers.parseEther("2.2");
      await expect(contract.connect(owner).withdrawFunds(0))
        .to.emit(contract, "FundsWithdrawn")
        .withArgs(0, owner.address, expectedAmount);

      expect(await contract.getCampaignStatus(0)).to.equal(3); // Withdrawn
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(0);

      // Cannot withdraw twice
      await expect(contract.connect(owner).withdrawFunds(0)).to.be.revertedWith(
        "Funds have already been withdrawn."
      );
    });
  });

  describe("claimRefund (target not met)", function () {
    it("allows donors to claim refunds once after deadline when target is missed", async function () {
      const { contract, owner, donor1, donor2, outsider, deadline, target } = await deployFixture();
      await contract.connect(owner).createCampaign("Alice", "Solar", "Community", "desc", target, deadline, "", "");

      const amount1 = ethers.parseEther("0.5");
      const amount2 = ethers.parseEther("0.4");
      await contract.connect(donor1).donateToCampaign(0, { value: amount1 });
      await contract.connect(donor2).donateToCampaign(0, { value: amount2 });

      // Before deadline -> blocked
      await expect(contract.connect(donor1).claimRefund(0)).to.be.revertedWith("Campaign has not ended yet.");

      await time.increaseTo(deadline);
      expect(await contract.getCampaignStatus(0)).to.equal(2); // Failed

      // Owner cannot withdraw
      await expect(contract.connect(owner).withdrawFunds(0)).to.be.revertedWith(
        "Funding target was not reached."
      );

      // Non-donor cannot refund
      await expect(contract.connect(outsider).claimRefund(0)).to.be.revertedWith(
        "No refundable contribution found."
      );

      // Donor1 refunds
      await expect(contract.connect(donor1).claimRefund(0))
        .to.emit(contract, "RefundClaimed")
        .withArgs(0, donor1.address, amount1);

      expect(await contract.getContribution(0, donor1.address)).to.equal(0);

      // Cannot refund twice
      await expect(contract.connect(donor1).claimRefund(0)).to.be.revertedWith(
        "No refundable contribution found."
      );

      // Contract still holds donor2's refund
      expect(await ethers.provider.getBalance(await contract.getAddress())).to.equal(amount2);
    });
  });
});
