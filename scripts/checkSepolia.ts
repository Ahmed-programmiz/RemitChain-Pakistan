
import { network } from "hardhat";

const { ethers, networkName } = await network.create();

// Check blockchain connection
const blockchain = await ethers.provider.getNetwork();

// Get deployment wallet
const [deployer] = await ethers.getSigners();

// Check wallet balance
const balance = await ethers.provider.getBalance(deployer.address);

console.log("Connected network:", networkName);
console.log("Chain ID:", blockchain.chainId.toString());
console.log("Deployment wallet:", deployer.address);
console.log("Wallet balance:", ethers.formatEther(balance), "ETH");

if (blockchain.chainId !== 11155111n) {
  throw new Error("Wrong network! Expected Ethereum Sepolia.");
}

console.log("Sepolia connection verified successfully!");
