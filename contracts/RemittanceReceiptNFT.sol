
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";


// Interface to the existing remittance escrow

interface IReceiptEscrow {

    enum Status {
        Pending,
        Claimed,
        Refunded
    }

    struct Remittance {
        address sender;
        address recipient;
        uint256 amount;
        uint256 createdAt;
        uint256 expiresAt;
        Status status;
    }

    function getRemittance(uint256 id)
        external
        view
        returns (Remittance memory);
}


// RemitChain digital transaction certificates

contract RemittanceReceiptNFT is ERC721 {

    using Strings for uint256;

    IReceiptEscrow public immutable escrow;

    uint256 public totalCertificates;

    event CertificateIssued(
        uint256 indexed remittanceId,
        address indexed recipient,
        uint256 amount
    );


    // Connect to the existing escrow contract

    constructor(address escrowAddress)
        ERC721("RemitChain Receipt", "RCR")
    {

        require(
            escrowAddress != address(0),
            "Invalid escrow address"
        );

        require(
            escrowAddress.code.length > 0,
            "Escrow must be a contract"
        );

        escrow = IReceiptEscrow(escrowAddress);

    }


    // Check whether a certificate already exists

    function certificateExists(uint256 remittanceId)
        public
        view
        returns (bool)
    {

        return _ownerOf(remittanceId) != address(0);

    }


    // Issue a certificate to the verified recipient

    function mintCertificate(uint256 remittanceId)
        external
    {

        require(
            remittanceId > 0,
            "Invalid remittance ID"
        );

        require(
            !certificateExists(remittanceId),
            "Certificate already issued"
        );

        IReceiptEscrow.Remittance memory remittance =
            escrow.getRemittance(remittanceId);

        require(
            remittance.status ==
                IReceiptEscrow.Status.Claimed,
            "Remittance not claimed"
        );

        require(
            msg.sender == remittance.recipient,
            "Only recipient can mint"
        );

        // NFT token ID equals the remittance ID.
        // Mint only to the requesting recipient.
        // No external receiver callback is required.

        _mint(msg.sender, remittanceId);

        totalCertificates++;

        emit CertificateIssued(
            remittanceId,
            msg.sender,
            remittance.amount
        );

    }


    // Prevent certificate transfers and burning

    function _update(
        address to,
        uint256 tokenId,
        address auth
    )
        internal
        override
        returns (address)
    {

        require(
            _ownerOf(tokenId) == address(0),
            "Certificate is non-transferable"
        );

        return super._update(to, tokenId, auth);

    }


    // Disable token approvals

    function approve(address, uint256)
        public
        pure
        override
    {

        revert("Certificate is non-transferable");

    }


    function setApprovalForAll(address, bool)
        public
        pure
        override
    {

        revert("Certificate is non-transferable");

    }


    // Generate the certificate artwork on-chain

    function generateCertificateImage(uint256 tokenId)
        internal
        pure
        returns (string memory)
    {

        string memory svg = string.concat(

            '<svg xmlns="http://www.w3.org/2000/svg" ',
            'width="800" height="500" viewBox="0 0 800 500">',

            '<rect width="800" height="500" fill="#075840"/>',

            '<rect x="20" y="20" width="760" height="460" ',
            'rx="12" fill="none" stroke="#C5DED3" stroke-width="2"/>',

            '<g font-family="Arial" text-anchor="middle" fill="white">',

            '<text x="400" y="85" font-size="30" font-weight="bold">',
            'REMITCHAIN PAKISTAN</text>',

            '<text x="400" y="135" font-size="18">',
            'DIGITAL TRANSACTION CERTIFICATE</text>',

            '<text x="400" y="245" font-size="46" font-weight="bold">',
            'Remittance #', tokenId.toString(), '</text>',

            '<text x="400" y="300" font-size="24">',
            'Claim verified</text>',

            '<text x="400" y="365" font-size="18">',
            'Non-transferable certificate</text>',

            '<text x="400" y="425" font-size="15">',
            'Educational testnet record - No real money transferred',
            '</text>',

            '</g></svg>'

        );

        return string.concat(
            "data:image/svg+xml;base64,",
            Base64.encode(bytes(svg))
        );

    }


    // Generate permanent on-chain NFT metadata

    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {

        require(
            certificateExists(tokenId),
            "Certificate does not exist"
        );

        string memory metadata = string.concat(

            '{"name":"RemitChain Certificate #',
            tokenId.toString(),

            '","description":"Non-transferable certificate ',
            'of a successfully claimed educational test-token ',
            'remittance. Not proof of real fiat payment.",',

            '"image":"',
            generateCertificateImage(tokenId),

            '","attributes":[',

            '{"trait_type":"Remittance ID","value":"',
            tokenId.toString(), '"},',

            '{"trait_type":"Status","value":"Claimed"},',

            '{"trait_type":"Transferability",',
            '"value":"Non-transferable"},',

            '{"trait_type":"Purpose",',
            '"value":"Educational demonstration"}',

            ']}'

        );

        return string.concat(
            "data:application/json;base64,",
            Base64.encode(bytes(metadata))
        );

    }

}
