// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CribbleNFT
 * @notice Decentralized design asset provenance, minting & royalty marketplace.
 */
contract CribbleNFT {
    struct Design {
        address creator;
        address owner;
        bytes32 designHash;
        string tokenURI;
        uint256 price;
        bool forSale;
        uint96 royaltyBps; // e.g., 500 = 5%
    }

    uint256 public nextTokenId = 1;
    mapping(uint256 => Design) public designs;
    mapping(address => uint256) public balances;

    event DesignMinted(uint256 indexed tokenId, address indexed creator, bytes32 designHash, string tokenURI);
    event DesignListed(uint256 indexed tokenId, uint256 price);
    event DesignDelisted(uint256 indexed tokenId);
    event DesignSold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);

    function mintDesign(string calldata tokenURI, bytes32 designHash, uint96 royaltyBps) external returns (uint256) {
        require(bytes(tokenURI).length > 0, "Empty tokenURI");
        require(royaltyBps <= 2000, "Max royalty 20%");

        uint256 tokenId = nextTokenId++;
        designs[tokenId] = Design({
            creator: msg.sender,
            owner: msg.sender,
            designHash: designHash,
            tokenURI: tokenURI,
            price: 0,
            forSale: false,
            royaltyBps: royaltyBps
        });
        balances[msg.sender] += 1;

        emit DesignMinted(tokenId, msg.sender, designHash, tokenURI);
        return tokenId;
    }

    function listForSale(uint256 tokenId, uint256 price) external {
        Design storage d = designs[tokenId];
        require(d.owner == msg.sender, "Not token owner");
        require(price > 0, "Price must be > 0");
        d.price = price;
        d.forSale = true;
        emit DesignListed(tokenId, price);
    }

    function delistDesign(uint256 tokenId) external {
        Design storage d = designs[tokenId];
        require(d.owner == msg.sender, "Not token owner");
        d.forSale = false;
        d.price = 0;
        emit DesignDelisted(tokenId);
    }

    function buyDesign(uint256 tokenId) external payable {
        Design storage d = designs[tokenId];
        require(d.forSale, "Design not for sale");
        require(msg.value >= d.price, "Insufficient ETH sent");
        require(msg.sender != d.owner, "Already owner");

        address seller = d.owner;
        uint256 royalty = (msg.value * d.royaltyBps) / 10000;
        uint256 sellerAmount = msg.value - royalty;

        d.owner = msg.sender;
        d.forSale = false;
        d.price = 0;
        balances[seller] -= 1;
        balances[msg.sender] += 1;

        if (royalty > 0) {
            (bool rOk, ) = payable(d.creator).call{value: royalty}("");
            require(rOk, "Royalty transfer failed");
        }
        (bool sOk, ) = payable(seller).call{value: sellerAmount}("");
        require(sOk, "Seller payout failed");

        emit DesignSold(tokenId, seller, msg.sender, msg.value);
    }
}
