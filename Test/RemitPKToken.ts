
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("RemitPK Token", function () {

  it("Should create 1,000,000 RPK tokens and assign them to the deployer", async function () {

    const [owner] = await ethers.getSigners();

    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    expect(await token.name()).to.equal("RemitPK");
    expect(await token.symbol()).to.equal("RPK");

    const expectedSupply = ethers.parseUnits("1000000", 18);

    expect(await token.totalSupply()).to.equal(expectedSupply);
    expect(await token.balanceOf(owner.address)).to.equal(expectedSupply);

  });

  it("Should transfer 250 RPK from sender to recipient", async function () {

    // Get two test wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy our token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Define the transfer amount
    const amount = ethers.parseUnits("250", 18);

    // Send RPK to the recipient
    await (await token.transfer(recipient.address, amount)).wait();

    // Verify recipient balance
    expect(await token.balanceOf(recipient.address)).to.equal(amount);

    // Verify sender balance
    const remaining = ethers.parseUnits("999750", 18);

    expect(await token.balanceOf(sender.address)).to.equal(remaining);

  });

  it("Should approve and transfer 100 RPK using transferFrom", async function () {

    // Get three test wallets
    const [sender, recipient, spender] = await ethers.getSigners();

    // Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Define amount
    const amount = ethers.parseUnits("100", 18);

    // Sender approves spender
    await (await token.approve(spender.address, amount)).wait();

    // Verify approval
    expect(
      await token.allowance(sender.address, spender.address)
    ).to.equal(amount);

    // Spender transfers tokens on sender's behalf
    await (
      await token.connect(spender).transferFrom(
        sender.address,
        recipient.address,
        amount
      )
    ).wait();

    // Verify recipient balance
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(amount);

    // Verify sender's remaining balance
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("999900", 18));

    // Verify approval has been used
    expect(
      await token.allowance(sender.address, spender.address)
    ).to.equal(0n);

  });

});
