// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CrowdFunding
 * @notice Decentralized escrow-based crowdfunding smart contract.
 *         Funds are held inside the contract until the deadline:
 *         - If target is met by the deadline, only the campaign creator can withdraw.
 *         - If target is not met by the deadline, contributors can claim refunds.
 *         Campaign media, descriptions, and supporting files are referenced via IPFS CIDs.
 */
contract CrowdFunding {
    enum CampaignStatus {
        Active,
        Successful,
        Failed,
        Withdrawn
    }

    struct Campaign {
        address owner;
        string creatorName;
        string title;
        string category;
        string description;
        uint256 target;
        uint256 deadline; // Unix timestamp in seconds
        uint256 amountCollected;
        string image; // IPFS CID / ipfs:// URI / URL
        string metadataCid; // IPFS CID pointing to full campaign JSON metadata
        bool withdrawn;
        address[] donators;
        uint256[] donations;
    }

    mapping(uint256 => Campaign) private campaigns;
    mapping(uint256 => mapping(address => uint256)) public contributions;

    uint256 public numberOfCampaigns;
    bool private _locked;

    event CampaignCreated(
        uint256 indexed id,
        address indexed owner,
        string title,
        string category,
        uint256 target,
        uint256 deadline,
        string metadataCid
    );

    event DonationReceived(
        uint256 indexed id,
        address indexed donor,
        uint256 amount,
        uint256 totalCollected
    );

    event FundsWithdrawn(
        uint256 indexed id,
        address indexed owner,
        uint256 amount
    );

    event RefundClaimed(
        uint256 indexed id,
        address indexed donor,
        uint256 amount
    );

    modifier nonReentrant() {
        require(!_locked, "Reentrant call.");
        _locked = true;
        _;
        _locked = false;
    }

    modifier campaignExists(uint256 _id) {
        require(_id < numberOfCampaigns, "Campaign does not exist.");
        _;
    }

    function createCampaign(
        string memory _creatorName,
        string memory _title,
        string memory _category,
        string memory _description,
        uint256 _target,
        uint256 _deadline,
        string memory _image,
        string memory _metadataCid
    ) public returns (uint256) {
        require(bytes(_title).length > 0, "Title is required.");
        require(_target > 0, "Target must be greater than zero.");
        require(_deadline > block.timestamp, "The deadline should be a date in the future.");

        uint256 campaignId = numberOfCampaigns;
        Campaign storage campaign = campaigns[campaignId];

        campaign.owner = msg.sender;
        campaign.creatorName = _creatorName;
        campaign.title = _title;
        campaign.category = bytes(_category).length > 0 ? _category : "Community";
        campaign.description = _description;
        campaign.target = _target;
        campaign.deadline = _deadline;
        campaign.amountCollected = 0;
        campaign.image = _image;
        campaign.metadataCid = _metadataCid;
        campaign.withdrawn = false;

        numberOfCampaigns++;

        emit CampaignCreated(
            campaignId,
            msg.sender,
            _title,
            campaign.category,
            _target,
            _deadline,
            _metadataCid
        );

        return campaignId;
    }

    function donateToCampaign(uint256 _id)
        public
        payable
        campaignExists(_id)
        nonReentrant
    {
        Campaign storage campaign = campaigns[_id];

        require(block.timestamp < campaign.deadline, "Campaign deadline has passed.");
        require(msg.value > 0, "Donation must be greater than zero.");

        campaign.donators.push(msg.sender);
        campaign.donations.push(msg.value);
        contributions[_id][msg.sender] += msg.value;
        campaign.amountCollected += msg.value;

        emit DonationReceived(_id, msg.sender, msg.value, campaign.amountCollected);
    }

    function withdrawFunds(uint256 _id)
        public
        campaignExists(_id)
        nonReentrant
    {
        Campaign storage campaign = campaigns[_id];

        require(msg.sender == campaign.owner, "Only the campaign owner can withdraw funds.");
        require(block.timestamp >= campaign.deadline, "Campaign has not ended yet.");
        require(campaign.amountCollected >= campaign.target, "Funding target was not reached.");
        require(!campaign.withdrawn, "Funds have already been withdrawn.");

        uint256 amount = campaign.amountCollected;
        campaign.withdrawn = true;

        (bool sent, ) = payable(campaign.owner).call{value: amount}("");
        require(sent, "ETH transfer failed.");

        emit FundsWithdrawn(_id, campaign.owner, amount);
    }

    function claimRefund(uint256 _id)
        public
        campaignExists(_id)
        nonReentrant
    {
        Campaign storage campaign = campaigns[_id];

        require(block.timestamp >= campaign.deadline, "Campaign has not ended yet.");
        require(campaign.amountCollected < campaign.target, "Funding target was reached; refunds unavailable.");

        uint256 contributed = contributions[_id][msg.sender];
        require(contributed > 0, "No refundable contribution found.");

        contributions[_id][msg.sender] = 0;

        (bool sent, ) = payable(msg.sender).call{value: contributed}("");
        require(sent, "Refund transfer failed.");

        emit RefundClaimed(_id, msg.sender, contributed);
    }

    function getDonators(uint256 _id)
        public
        view
        campaignExists(_id)
        returns (address[] memory, uint256[] memory)
    {
        return (campaigns[_id].donators, campaigns[_id].donations);
    }

    function getContribution(uint256 _id, address _contributor)
        public
        view
        campaignExists(_id)
        returns (uint256)
    {
        return contributions[_id][_contributor];
    }

    function getCampaignStatus(uint256 _id)
        public
        view
        campaignExists(_id)
        returns (CampaignStatus)
    {
        Campaign storage campaign = campaigns[_id];

        if (campaign.withdrawn) {
            return CampaignStatus.Withdrawn;
        }
        if (block.timestamp < campaign.deadline) {
            return CampaignStatus.Active;
        }
        if (campaign.amountCollected >= campaign.target) {
            return CampaignStatus.Successful;
        }
        return CampaignStatus.Failed;
    }

    function getCampaign(uint256 _id)
        public
        view
        campaignExists(_id)
        returns (Campaign memory)
    {
        return campaigns[_id];
    }

    function getCampaigns() public view returns (Campaign[] memory) {
        Campaign[] memory allCampaigns = new Campaign[](numberOfCampaigns);

        for (uint256 i = 0; i < numberOfCampaigns; i++) {
            allCampaigns[i] = campaigns[i];
        }

        return allCampaigns;
    }
}
