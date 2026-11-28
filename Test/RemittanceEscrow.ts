
import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } = await hre.network.create();

describe("RemittanceEscrow", function () {

  it("Should create a remittance and lock 100 RPK", async function () {

    // Step 1: Get test wallets
    const [sender, recipient] = await ethers.getSigners();

    // Step 2: Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Step 3: Deploy the escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Step 4: Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Step 5: Approve escrow to spend 100 RPK
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Step 6: Create remittance with 1-hour expiry
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Step 7: Verify remittance count
    expect(await escrow.getRemittanceCount()).to.equal(1n);

    // Step 8: Read remittance information
    const remittance = await escrow.getRemittance(1);

    expect(remittance.sender).to.equal(sender.address);
    expect(remittance.recipient).to.equal(recipient.address);
    expect(remittance.amount).to.equal(amount);
    expect(remittance.status).to.equal(0n);

    // Step 9: Verify tokens are locked in escrow
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Step 10: Verify sender's remaining balance
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("999900", 18));

    // Step 11: Recipient has not received tokens yet
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(0n);

  });

  it("Should allow recipient to claim 100 RPK", async function () {

    // Step 1: Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Step 2: Deploy the RPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Step 3: Deploy the escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Step 4: Define the transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Step 5: Approve escrow to receive 100 RPK
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Step 6: Create the remittance
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Step 7: Recipient claims the remittance
    await (
      await escrow.connect(recipient).claimRemittance(1)
    ).wait();

    // Step 8: Verify recipient receives 100 RPK
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(amount);

    // Step 9: Verify escrow balance is zero
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

    // Step 10: Verify status changed to Claimed
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(1n);

    // Step 11: Verify sender's remaining balance
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("999900", 18));

  });

  it("Should reject an unauthorized recipient claim", async function () {

    // Get three test wallets
    const [sender, recipient, attacker] = await ethers.getSigners();

    // Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Create a remittance for the real recipient
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Unauthorized wallet attempts to claim
    await expect(
      escrow.connect(attacker).claimRemittance(1)
    ).to.be.revertedWith("Not recipient");

    // Verify tokens are still locked
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Verify attacker received nothing
    expect(
      await token.balanceOf(attacker.address)
    ).to.equal(0n);

    // Verify remittance is still pending
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(0n);

  });

  it("Should prevent double claiming of the same remittance", async function () {

    // Step 1: Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Step 2: Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Step 3: Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Step 4: Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Step 5: Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Step 6: Create remittance
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Step 7: Recipient claims successfully
    await (
      await escrow.connect(recipient).claimRemittance(1)
    ).wait();

    // Step 8: Recipient attempts to claim again
    await expect(
      escrow.connect(recipient).claimRemittance(1)
    ).to.be.revertedWith("Not pending");

    // Step 9: Verify recipient received only 100 RPK
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(amount);

    // Step 10: Verify escrow is empty
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

    // Step 11: Verify status remains Claimed
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(1n);

  });

  it("Should refund sender after remittance expiry", async function () {

    // Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy RPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Define 100 RPK
    const amount = ethers.parseUnits("100", 18);

    // Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Create remittance with 1-hour deadline
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Confirm 100 RPK are locked
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Advance simulated blockchain time past expiry
    await networkHelpers.time.increase(3601);

    // Sender requests a refund
    await (
      await escrow.connect(sender).refundExpired(1)
    ).wait();

    // Sender receives full original supply back
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("1000000", 18));

    // Escrow balance is zero
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

    // Recipient receives nothing
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(0n);

    // Status changes to Refunded (2)
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(2n);

  });

  it("Should prevent refunds before expiry", async function () {

    // Get test wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy RPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Define 100 RPK
    const amount = ethers.parseUnits("100", 18);

    // Approve escrow to receive tokens
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Create remittance with one-hour expiry
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Sender attempts refund BEFORE expiry
    await expect(
      escrow.connect(sender).refundExpired(1)
    ).to.be.revertedWith("Not expired");

    // Verify 100 RPK are still locked
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Verify sender has not recovered the tokens
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("999900", 18));

    // Verify remittance remains Pending
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(0n);

  });

  it("Should prevent refunds after a successful claim", async function () {

    // Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Create remittance with 1-hour expiry
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Recipient claims successfully
    await (
      await escrow.connect(recipient).claimRemittance(1)
    ).wait();

    // Advance blockchain time beyond expiry
    await networkHelpers.time.increase(3601);

    // Sender attempts to refund an already claimed transfer
    await expect(
      escrow.connect(sender).refundExpired(1)
    ).to.be.revertedWith("Not pending");

    // Verify recipient still owns 100 RPK
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(amount);

    // Verify escrow balance is zero
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

    // Verify remittance remains Claimed
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(1n);

  });

  it("Should prevent recipient claims after expiry", async function () {

    // Step 1: Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Step 2: Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Step 3: Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Step 4: Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Step 5: Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Step 6: Create remittance with 1-hour expiry
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Step 7: Advance blockchain time past expiry
    await networkHelpers.time.increase(3601);

    // Step 8: Recipient attempts to claim
    await expect(
      escrow.connect(recipient).claimRemittance(1)
    ).to.be.revertedWith("Expired");

    // Step 9: Verify recipient received nothing
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(0n);

    // Step 10: Verify tokens remain locked
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Step 11: Verify remittance remains Pending
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(0n);

    // Step 12: Verify claim eligibility is false
    expect(await escrow.isClaimable(1)).to.equal(false);

  });

  it("Should prevent unauthorized refunds", async function () {

    // Step 1: Get three wallets
    const [sender, recipient, attacker] = await ethers.getSigners();

    // Step 2: Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Step 3: Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Step 4: Define transfer amount
    const amount = ethers.parseUnits("100", 18);

    // Step 5: Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Step 6: Create remittance
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Step 7: Advance time beyond expiry
    await networkHelpers.time.increase(3601);

    // Step 8: Attacker attempts refund
    await expect(
      escrow.connect(attacker).refundExpired(1)
    ).to.be.revertedWith("Not sender");

    // Step 9: Verify tokens remain in escrow
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(amount);

    // Step 10: Attacker receives nothing
    expect(
      await token.balanceOf(attacker.address)
    ).to.equal(0n);

    // Step 11: Verify remittance is still pending
    const remittance = await escrow.getRemittance(1);
    expect(remittance.status).to.equal(0n);

    // Step 12: Original sender successfully refunds
    await (
      await escrow.connect(sender).refundExpired(1)
    ).wait();

    // Step 13: Verify sender recovered all tokens
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("1000000", 18));

    // Step 14: Verify final status is Refunded
    const updated = await escrow.getRemittance(1);
    expect(updated.status).to.equal(2n);

  });

  it("Should prevent claiming a refunded remittance", async function () {

    // Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    // Define 100 RPK
    const amount = ethers.parseUnits("100", 18);

    // Approve escrow
    await (
      await token.approve(await escrow.getAddress(), amount)
    ).wait();

    // Create remittance with one-hour expiry
    await (
      await escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
    ).wait();

    // Advance time past expiry
    await networkHelpers.time.increase(3601);

    // Sender successfully refunds
    await (
      await escrow.connect(sender).refundExpired(1)
    ).wait();

    // Recipient attempts to claim refunded remittance
    await expect(
      escrow.connect(recipient).claimRemittance(1)
    ).to.be.revertedWith("Not pending");

    // Sender has recovered all tokens
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("1000000", 18));

    // Recipient received nothing
    expect(
      await token.balanceOf(recipient.address)
    ).to.equal(0n);

    // Escrow balance is zero
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

    // Remittance status remains Refunded
    const remittance = await escrow.getRemittance(1);

    expect(remittance.status).to.equal(2n);

  });

  it("Should reject invalid recipient and zero amount", async function () {

    // Get sender and recipient wallets
    const [sender, recipient] = await ethers.getSigners();

    // Deploy RPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    const amount = ethers.parseUnits("100", 18);

    // Test 1: Reject zero recipient address
    await expect(
      escrow.createRemittance(
        ethers.ZeroAddress,
        amount,
        3600
      )
    ).to.be.revertedWith("Invalid recipient");

    // Test 2: Reject zero token amount
    await expect(
      escrow.createRemittance(
        recipient.address,
        0n,
        3600
      )
    ).to.be.revertedWith("Amount must be positive");

    // Verify no remittances were created
    expect(
      await escrow.getRemittanceCount()
    ).to.equal(0n);

    // Verify sender still owns all RPK
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("1000000", 18));

    // Verify escrow contains no tokens
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

  });

  it("Should reject invalid deadlines and missing token approval", async function () {

    const [sender, recipient] = await ethers.getSigners();

    // Deploy RemitPK token
    const token = await ethers.deployContract("RemitPKToken");
    await token.waitForDeployment();

    // Deploy escrow contract
    const escrow = await ethers.deployContract(
      "RemittanceEscrow",
      [await token.getAddress()]
    );
    await escrow.waitForDeployment();

    const amount = ethers.parseUnits("100", 18);

    // Test 1: Reject deadline shorter than 60 seconds
    await expect(
      escrow.createRemittance(
        recipient.address,
        amount,
        59
      )
    ).to.be.revertedWith("Invalid duration");

    // Test 2: Reject deadline longer than 30 days
    await expect(
      escrow.createRemittance(
        recipient.address,
        amount,
        30 * 24 * 60 * 60 + 1
      )
    ).to.be.revertedWith("Invalid duration");

    // Test 3: Reject transfer without token approval
    await expect(
      escrow.createRemittance(
        recipient.address,
        amount,
        3600
      )
).to.revert(ethers);
    // Verify no remittances were created
    expect(
      await escrow.getRemittanceCount()
    ).to.equal(0n);

    // Verify sender retained all tokens
    expect(
      await token.balanceOf(sender.address)
    ).to.equal(ethers.parseUnits("1000000", 18));

    // Verify escrow balance remains zero
    expect(
      await token.balanceOf(await escrow.getAddress())
    ).to.equal(0n);

  });

});
