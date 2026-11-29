// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CribbleSubscription
 * @notice Decentralized subscription & tier verification for Cribble Creative Suite.
 */
contract CribbleSubscription {
    enum Tier {
        Free,
        Pro,
        Enterprise
    }

    struct Subscription {
        Tier tier;
        uint256 startDate;
        uint256 endDate;
        bool active;
    }

    address public owner;
    uint256 public constant PERIOD = 30 days;

    mapping(Tier => uint256) public tierPrices;
    mapping(address => Subscription) public subscriptions;

    event Subscribed(address indexed user, Tier tier, uint256 expiresAt);
    event Renewed(address indexed user, Tier tier, uint256 expiresAt);
    event Cancelled(address indexed user, Tier previousTier);
    event PriceUpdated(Tier tier, uint256 newPrice);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not contract owner");
        _;
    }

    modifier onlySubscribed(Tier minTier) {
        Subscription memory sub = subscriptions[msg.sender];
        require(sub.active && sub.endDate >= block.timestamp && uint8(sub.tier) >= uint8(minTier), "Subscription tier insufficient");
        _;
    }

    constructor() {
        owner = msg.sender;
        tierPrices[Tier.Free] = 0;
        tierPrices[Tier.Pro] = 0.01 ether;
        tierPrices[Tier.Enterprise] = 0.05 ether;
    }

    function subscribe(Tier tier) external payable {
        uint256 price = tierPrices[tier];
        require(msg.value >= price, "Insufficient payment for tier");

        uint256 expiresAt = block.timestamp + PERIOD;
        subscriptions[msg.sender] = Subscription({
            tier: tier,
            startDate: block.timestamp,
            endDate: expiresAt,
            active: true
        });

        emit Subscribed(msg.sender, tier, expiresAt);
    }

    function renewSubscription() external payable {
        Subscription storage sub = subscriptions[msg.sender];
        require(sub.active, "No active subscription");
        uint256 price = tierPrices[sub.tier];
        require(msg.value >= price, "Insufficient renewal payment");

        uint256 baseTime = sub.endDate > block.timestamp ? sub.endDate : block.timestamp;
        sub.endDate = baseTime + PERIOD;
        emit Renewed(msg.sender, sub.tier, sub.endDate);
    }

    function cancelSubscription() external {
        Subscription storage sub = subscriptions[msg.sender];
        require(sub.active, "Not subscribed");
        Tier prev = sub.tier;
        sub.active = false;
        emit Cancelled(msg.sender, prev);
    }

    function getSubscription(address user) external view returns (Tier tier, uint256 startDate, uint256 endDate, bool active) {
        Subscription memory sub = subscriptions[user];
        bool stillValid = sub.active && (sub.tier == Tier.Free || sub.endDate >= block.timestamp);
        return (sub.tier, sub.startDate, sub.endDate, stillValid);
    }

    function setPrice(Tier tier, uint256 price) external onlyOwner {
        tierPrices[tier] = price;
        emit PriceUpdated(tier, price);
    }

    function withdraw() external onlyOwner {
        (bool ok, ) = payable(owner).call{value: address(this).balance}("");
        require(ok, "Withdraw failed");
    }
}
