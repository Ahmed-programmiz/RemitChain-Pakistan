
import { expect } from "chai";
import hre from "hardhat";

const { ethers, networkHelpers } =
    await hre.network.create();

describe("RemittanceReceiptNFT", function () {

    // Deploy fresh contracts for each test

    async function setup() {

        const [sender, recipient, attacker] =
            await ethers.getSigners();

        const token =
            await ethers.deployContract("RemitPKToken");

        await token.waitForDeployment();

        const escrow = await ethers.deployContract(
            "RemittanceEscrow",
            [await token.getAddress()]
        );

        await escrow.waitForDeployment();

        const nft = await ethers.deployContract(
            "RemittanceReceiptNFT",
            [await escrow.getAddress()]
        );

        await nft.waitForDeployment();

        const amount = ethers.parseUnits("100", 18);

        await (
            await token.approve(
                await escrow.getAddress(),
                amount
            )
        ).wait();

        await (
            await escrow.createRemittance(
                recipient.address,
                amount,
                3600
            )
        ).wait();

        async function claim() {

            await (
                await escrow.connect(recipient)
                    .claimRemittance(1)
            ).wait();

        }

        async function mint() {

            await (
                await nft.connect(recipient)
                    .mintCertificate(1)
            ).wait();

        }

        return {
            sender,
            recipient,
            attacker,
            token,
            escrow,
            nft,
            claim,
            mint
        };

    }


    // Revert assertion helper compatible with Hardhat 3

    async function expectRevert(
        action: () => Promise<unknown>,
        reason: string
    ) {

        let failure: unknown;

        try {

            await action();

        } catch (error) {

            failure = error;

        }

        expect(
            failure,
            "Expected operation to revert"
        ).to.not.equal(undefined);

        expect(String(failure)).to.include(reason);

    }


    // TEST 1: Successful certificate generation

    it("Should mint a certificate for a claimed remittance",
        async function () {

        const { nft, recipient, claim, mint } =
            await setup();

        await claim();
        await mint();

        expect(await nft.ownerOf(1))
            .to.equal(recipient.address);

        expect(await nft.balanceOf(recipient.address))
            .to.equal(1n);

        expect(await nft.certificateExists(1))
            .to.equal(true);

        expect(await nft.totalCertificates())
            .to.equal(1n);

    });


    // TEST 2: Reject pending remittances

    it("Should reject certificates for pending remittances",
        async function () {

        const { nft, recipient } = await setup();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .mintCertificate(1)
            ).wait(),
            "Remittance not claimed"
        );

    });


    // TEST 3: Reject refunded remittances

    it("Should reject certificates for refunded remittances",
        async function () {

        const { nft, escrow, recipient } =
            await setup();

        await networkHelpers.time.increase(3601);

        await (
            await escrow.refundExpired(1)
        ).wait();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .mintCertificate(1)
            ).wait(),
            "Remittance not claimed"
        );

    });


    // TEST 4: Reject unauthorized users

    it("Should prevent unauthorized certificate minting",
        async function () {

        const { nft, sender, attacker, claim } =
            await setup();

        await claim();

        await expectRevert(
            async () => (
                await nft.connect(sender)
                    .mintCertificate(1)
            ).wait(),
            "Only recipient can mint"
        );

        await expectRevert(
            async () => (
                await nft.connect(attacker)
                    .mintCertificate(1)
            ).wait(),
            "Only recipient can mint"
        );

    });


    // TEST 5: Prevent duplicate certificates

    it("Should prevent duplicate certificates",
        async function () {

        const { nft, recipient, claim, mint } =
            await setup();

        await claim();
        await mint();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .mintCertificate(1)
            ).wait(),
            "Certificate already issued"
        );

        expect(await nft.totalCertificates())
            .to.equal(1n);

    });


    // TEST 6: Reject invalid transfer IDs

    it("Should reject invalid remittance IDs",
        async function () {

        const { nft, recipient } = await setup();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .mintCertificate(0)
            ).wait(),
            "Invalid remittance ID"
        );

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .mintCertificate(999)
            ).wait(),
            "Invalid ID"
        );

    });


    // TEST 7: Prevent certificate transfers

    it("Should prevent certificates from being transferred",
        async function () {

        const {
            nft,
            recipient,
            attacker,
            claim,
            mint
        } = await setup();

        await claim();
        await mint();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    .transferFrom(
                        recipient.address,
                        attacker.address,
                        1
                    )
            ).wait(),
            "Certificate is non-transferable"
        );

        expect(await nft.ownerOf(1))
            .to.equal(recipient.address);

    });


    // TEST 8: Prevent safe transfers

    it("Should prevent safe transfers of certificates",
        async function () {

        const {
            nft,
            recipient,
            attacker,
            claim,
            mint
        } = await setup();

        await claim();
        await mint();

        await expectRevert(
            async () => (
                await nft.connect(recipient)
                    ["safeTransferFrom(address,address,uint256)"](
                        recipient.address,
                        attacker.address,
                        1
                    )
            ).wait(),
            "Certificate is non-transferable"
        );

    });


    // TEST 9: Prevent NFT approvals

    it("Should prevent certificate spending approvals",
        async function () {

        const {
            nft,
            recipient,
            attacker,
            claim,
            mint
        } = await setup();

        await claim();
        await mint();

        await expectRevert(
            async () => nft.connect(recipient)
                .approve(attacker.address, 1),
            "Certificate is non-transferable"
        );

        await expectRevert(
            async () => nft.connect(recipient)
                .setApprovalForAll(attacker.address, true),
            "Certificate is non-transferable"
        );

    });


    // TEST 10: Verify on-chain metadata and artwork

    it("Should generate valid on-chain NFT metadata",
        async function () {

        const { nft, claim, mint } = await setup();

        await claim();
        await mint();

        const uri = await nft.tokenURI(1);

        const prefix =
            "data:application/json;base64,";

        expect(uri).to.match(/^data:application\/json;base64,/);

        const decoded = Buffer.from(
            uri.slice(prefix.length),
            "base64"
        ).toString("utf8");

        const metadata = JSON.parse(decoded);

        expect(metadata.name)
            .to.equal("RemitChain Certificate #1");

        expect(metadata.image)
            .to.match(/^data:image\/svg\+xml;base64,/);

        expect(metadata.description)
            .to.include("Not proof of real fiat payment");

        const svg = Buffer.from(
            metadata.image.split(",")[1],
            "base64"
        ).toString("utf8");

        expect(svg).to.include("REMITCHAIN PAKISTAN");
        expect(svg).to.include("Remittance #1");
        expect(svg).to.include("Claim verified");

    });

});
