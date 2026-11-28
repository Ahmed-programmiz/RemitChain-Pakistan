
 // SPDX-License-Identifier: MIT
 pragma solidity ^0.8.24;

 import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
 import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
 import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

 contract RemittanceEscrow is ReentrancyGuard {

     using SafeERC20 for IERC20;

     IERC20 public immutable remitToken;

     uint256 public constant MIN_DURATION = 60;
     uint256 public constant MAX_DURATION = 30 days;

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

     uint256 private remittanceCount;

     mapping(uint256 => Remittance) private remittances;

     event RemittanceCreated(
         uint256 indexed id,
         address indexed sender,
         address indexed recipient,
         uint256 amount,
         uint256 expiresAt
     );

     event RemittanceClaimed(
         uint256 indexed id,
         address indexed recipient,
         uint256 amount
     );

     event RemittanceRefunded(
         uint256 indexed id,
         address indexed sender,
         uint256 amount
     );

     constructor(address tokenAddress) {
         require(tokenAddress != address(0), "Invalid token");
         require(tokenAddress.code.length > 0, "Token must be a contract");

         remitToken = IERC20(tokenAddress);
     }

     // 1. Create a new remittance
     function createRemittance(
         address recipient,
         uint256 amount,
         uint256 durationSeconds
     ) external nonReentrant returns (uint256) {

         require(recipient != address(0), "Invalid recipient");
         require(amount > 0, "Amount must be positive");

         require(
             durationSeconds >= MIN_DURATION &&
             durationSeconds <= MAX_DURATION,
             "Invalid duration"
         );

         uint256 expiresAt = block.timestamp + durationSeconds;

         remittanceCount++;

         uint256 id = remittanceCount;

         remittances[id] = Remittance({
             sender: msg.sender,
             recipient: recipient,
             amount: amount,
             createdAt: block.timestamp,
             expiresAt: expiresAt,
             status: Status.Pending
         });

         remitToken.safeTransferFrom(
             msg.sender,
             address(this),
             amount
         );

         emit RemittanceCreated(
             id,
             msg.sender,
             recipient,
             amount,
             expiresAt
         );

         return id;
     }

     // 2. Recipient claims tokens before expiry
     function claimRemittance(uint256 id) external nonReentrant {

         require(id > 0 && id <= remittanceCount, "Invalid ID");

         Remittance storage r = remittances[id];

         require(msg.sender == r.recipient, "Not recipient");
         require(r.status == Status.Pending, "Not pending");
         require(block.timestamp < r.expiresAt, "Expired");

         r.status = Status.Claimed;

         remitToken.safeTransfer(r.recipient, r.amount);

         emit RemittanceClaimed(id, r.recipient, r.amount);
     }

     // 3. Sender refunds an expired remittance
     function refundExpired(uint256 id) external nonReentrant {

         require(id > 0 && id <= remittanceCount, "Invalid ID");

         Remittance storage r = remittances[id];

         require(msg.sender == r.sender, "Not sender");
         require(r.status == Status.Pending, "Not pending");
         require(block.timestamp >= r.expiresAt, "Not expired");

         r.status = Status.Refunded;

         remitToken.safeTransfer(r.sender, r.amount);

         emit RemittanceRefunded(id, r.sender, r.amount);
     }

     // 4. Read a remittance
     function getRemittance(
         uint256 id
     ) external view returns (Remittance memory) {

         require(id > 0 && id <= remittanceCount, "Invalid ID");

         return remittances[id];
     }

     // 5. Check whether a remittance is claimable
     function isClaimable(uint256 id) external view returns (bool) {

         if (id == 0 || id > remittanceCount) {
             return false;
         }

         Remittance storage r = remittances[id];

         return (
             r.status == Status.Pending &&
             block.timestamp < r.expiresAt
         );
     }

     // 6. Return total number of remittances
     function getRemittanceCount() external view returns (uint256) {
         return remittanceCount;
     }
 }
