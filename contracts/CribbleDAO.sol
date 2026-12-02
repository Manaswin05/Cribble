// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISubscriptionChecker {
    function getSubscription(address user) external view returns (uint8 tier, uint256 startDate, uint256 endDate, bool active);
}

/**
 * @title CribbleDAO
 * @notice Decentralized governance + open module/preset customization registry
 *         giving creators freedom of choice over plugins, themes & AI presets.
 */
contract CribbleDAO {
    struct Proposal {
        string description;
        address creator;
        uint256 forVotes;
        uint256 againstVotes;
        uint256 startTime;
        uint256 endTime;
        bool executed;
    }

    struct CustomModule {
        string name;
        string manifestURI;
        address author;
        bool approved;
    }

    ISubscriptionChecker public subscriptionContract;
    uint256 public nextProposalId = 1;
    uint256 public nextModuleId = 1;

    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => CustomModule) public modules;

    event ProposalCreated(uint256 indexed proposalId, address indexed creator, string description, uint256 endTime);
    event Voted(uint256 indexed proposalId, address indexed voter, bool support);
    event ProposalExecuted(uint256 indexed proposalId, bool passed);
    event ModuleRegistered(uint256 indexed moduleId, address indexed author, string name, string manifestURI);

    constructor(address _subscriptionContract) {
        subscriptionContract = ISubscriptionChecker(_subscriptionContract);
    }

    modifier onlySubscribedMember() {
        if (address(subscriptionContract) != address(0)) {
            (, , , bool active) = subscriptionContract.getSubscription(msg.sender);
            require(active, "Active subscription required");
        }
        _;
    }

    function createProposal(string calldata description, uint256 durationSeconds) external onlySubscribedMember returns (uint256) {
        require(bytes(description).length > 0, "Empty description");
        require(durationSeconds >= 1 hours && durationSeconds <= 30 days, "Invalid duration");

        uint256 pid = nextProposalId++;
        uint256 endTime = block.timestamp + durationSeconds;
        proposals[pid] = Proposal({
            description: description,
            creator: msg.sender,
            forVotes: 0,
            againstVotes: 0,
            startTime: block.timestamp,
            endTime: endTime,
            executed: false
        });

        emit ProposalCreated(pid, msg.sender, description, endTime);
        return pid;
    }

    function vote(uint256 proposalId, bool support) external onlySubscribedMember {
        Proposal storage p = proposals[proposalId];
        require(p.startTime > 0, "Proposal does not exist");
        require(block.timestamp <= p.endTime, "Voting ended");
        require(!hasVoted[proposalId][msg.sender], "Already voted");

        hasVoted[proposalId][msg.sender] = true;
        if (support) p.forVotes += 1;
        else p.againstVotes += 1;

        emit Voted(proposalId, msg.sender, support);
    }

    function executeProposal(uint256 proposalId) external {
        Proposal storage p = proposals[proposalId];
        require(p.startTime > 0, "Proposal does not exist");
        require(block.timestamp > p.endTime, "Voting still open");
        require(!p.executed, "Already executed");

        p.executed = true;
        emit ProposalExecuted(proposalId, p.forVotes > p.againstVotes);
    }

    function registerCustomModule(string calldata name, string calldata manifestURI) external returns (uint256) {
        require(bytes(name).length > 0 && bytes(manifestURI).length > 0, "Invalid module metadata");
        uint256 mid = nextModuleId++;
        modules[mid] = CustomModule({
            name: name,
            manifestURI: manifestURI,
            author: msg.sender,
            approved: true
        });
        emit ModuleRegistered(mid, msg.sender, name, manifestURI);
        return mid;
    }
}
