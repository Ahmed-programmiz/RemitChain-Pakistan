
// RemitChain Pakistan
// Actual blockchain transaction cost analysis

(() => {

    const TRANSFER_ID = 3n;

    const transactions = [
        {
            name: "Token approval",
            hash: "0x6d2d6ba3f230e97ad422bfd0a2b437211b1f4bebbe1126441cfe6c5b290fa298",
            element: "measuredApprovalGas"
        },
        {
            name: "Remittance creation",
            hash: "0x539e9b32b399058f2a1361ddea2d36a2f0f987215ba828be649aeaf8ba8967e7",
            element: "measuredSendGas"
        },
        {
            name: "Recipient claim",
            hash: "0xf03069316315bdb29f801473c0e21ee0f96a8a469daff5154354f0bd54e48259",
            element: "measuredClaimGas"
        }
    ];

    const totalElement =
        document.getElementById("measuredTotalGas");

    const panel = totalElement.closest("article");

    const measurementNote =
        document.createElement("small");

    measurementNote.id = "blockchainMeasurementNote";

    panel.appendChild(measurementNote);

    let loading = false;
    let verified = false;

    function sameAddress(a, b) {
        return a?.toLowerCase() === b?.toLowerCase();
    }

    function formatFee(fee) {
        return Number(ethers.formatEther(fee))
            .toFixed(10) + " Sepolia ETH";
    }

    function requireValid(condition, message) {
        if (!condition) {
            throw new Error(message);
        }
    }

    function findEvent(receipt, contractInterface, eventName) {

        for (const log of receipt.logs) {

            if (!sameAddress(log.address, ESCROW_ADDRESS)) {
                continue;
            }

            try {

                const event = contractInterface.parseLog(log);

                if (event?.name === eventName) {
                    return event;
                }

            } catch {
                // Ignore unrelated events.
            }

        }

        return null;
    }

    async function loadBlockchainCosts() {

        if (loading || verified) {
            return;
        }

        loading = true;

        measurementNote.textContent =
            "Retrieving verified blockchain receipts...";

        let provider;

        try {

            if (!metamask) {
                throw new Error("MetaMask unavailable");
            }

            const chainId = await metamask.request({
                method: "eth_chainId"
            });

            requireValid(
                BigInt(chainId) === SEPOLIA_CHAIN_ID,
                "Select Sepolia in MetaMask"
            );

            provider = new ethers.BrowserProvider(metamask);

            const tokenInterface =
                new ethers.Interface(TOKEN_ABI);

            const escrowInterface =
                new ethers.Interface(ESCROW_ABI);

            const results = [];

            // Retrieve original transactions and receipts

            for (const item of transactions) {

                const tx = await provider.getTransaction(
                    item.hash
                );

                const receipt =
                    await provider.getTransactionReceipt(
                        item.hash
                    );

                requireValid(
                    tx && receipt && receipt.status === 1,
                    "Successful transaction unavailable"
                );

                results.push({ item, tx, receipt });

            }

            const approval = results[0];
            const creation = results[1];
            const claim = results[2];

            // Verify contract destinations


    
// Verify approval and creation destinations

requireValid(
    sameAddress(approval.tx.to, TOKEN_ADDRESS) &&
    sameAddress(creation.tx.to, ESCROW_ADDRESS),
    "Unexpected approval or creation destination"
);

// Decode direct contract calls

const approvalCall = tokenInterface.parseTransaction({
    data: approval.tx.data,
    value: approval.tx.value
});

const creationCall = escrowInterface.parseTransaction({
    data: creation.tx.data,
    value: creation.tx.value
});

requireValid(
    approvalCall?.name === "approve" &&
    creationCall?.name === "createRemittance",
    "Unexpected smart contract function"
);

// Verify approval belongs to the sender

requireValid(
    sameAddress(approval.tx.from, creation.tx.from),
    "Approval sender mismatch"
);

requireValid(
    sameAddress(approvalCall.args[0], ESCROW_ADDRESS),
    "Approval spender mismatch"
);

requireValid(
    approvalCall.args[1] === creationCall.args[1],
    "Approved amount mismatch"
);

// Verify remittance creation event

const createdEvent = findEvent(
    creation.receipt,
    escrowInterface,
    "RemittanceCreated"
);

requireValid(
    createdEvent &&
    createdEvent.args.id === TRANSFER_ID,
    "Incorrect created transfer ID"
);

requireValid(
    sameAddress(
        createdEvent.args.sender,
        creation.tx.from
    ),
    "Creation sender mismatch"
);

// Verify claim using the escrow event

const claimedEvent = findEvent(
    claim.receipt,
    escrowInterface,
    "RemittanceClaimed"
);

requireValid(
    claimedEvent &&
    claimedEvent.args.id === TRANSFER_ID,
    "Incorrect claimed transfer ID"
);

// Verify the actual recipient

requireValid(
    sameAddress(
        createdEvent.args.recipient,
        claimedEvent.args.recipient
    ) &&
    sameAddress(
        creationCall.args[0],
        claimedEvent.args.recipient
    ),
    "Recipient mismatch"
);

// Verify the claimed amount

requireValid(
    createdEvent.args.amount ===
        claimedEvent.args.amount &&
    createdEvent.args.amount ===
        creationCall.args[1],
    "Claimed amount mismatch"
);

// Identify direct or routed claim transaction

const routedClaim = !sameAddress(
    claim.tx.to,
    ESCROW_ADDRESS
);

if (!routedClaim) {

    const claimCall = escrowInterface.parseTransaction({
        data: claim.tx.data,
        value: claim.tx.value
    });

    requireValid(
        claimCall?.name === "claimRemittance" &&
        claimCall.args[0] === TRANSFER_ID &&
        sameAddress(
            claim.tx.from,
            claimedEvent.args.recipient
        ),
        "Invalid direct claim"
    );

}

// Verify chronological order

requireValid(
    approval.receipt.blockNumber <
        creation.receipt.blockNumber &&
    creation.receipt.blockNumber <
        claim.receipt.blockNumber,
    "Unexpected transaction order"
);

console.log(
    "Claim verification:",
    routedClaim
        ? "Verified escrow event in routed transaction"
        : "Verified direct claim"
);
            // Confirm network did not change

            const finalNetwork = await provider.getNetwork();

            requireValid(
                finalNetwork.chainId === SEPOLIA_CHAIN_ID,
                "Network changed during verification"
            );

            // Calculate actual gas expenditure

            let totalFee = 0n;
            let totalGas = 0n;

            for (const result of results) {

                const receipt = result.receipt;

                const fee =
                    receipt.gasUsed * receipt.gasPrice;

                totalFee += fee;
                totalGas += receipt.gasUsed;

                document.getElementById(
                    result.item.element
                ).textContent = formatFee(fee);

            }

            totalElement.textContent = formatFee(totalFee);

            measurementNote.textContent =
                "Verified Sepolia receipts — Transfer #3 | " +
                formatRPK(createdEvent.args.amount) + " RPK | " +
                totalGas.toLocaleString("en-US") +
                " total gas units.";
            
if (routedClaim) {

    measurementNote.textContent +=
        " The claim fee represents the full routed " +
        "transaction fee and may include additional operations.";

    document.getElementById("measuredClaimGas")
        .closest(".summary-row")
        .querySelector("span")
        .textContent = "Claim transaction fee (routed)";

}


            verified = true;
            showMainnetProjection(totalGas);


            // Add blockchain evidence links

            const evidence = document.createElement("div");

            evidence.className = "contract-links";

            for (const item of transactions) {

                const link = document.createElement("a");

                link.href =
                    "https://sepolia.etherscan.io/tx/" +
                    item.hash;

                link.target = "_blank";
                link.rel = "noopener noreferrer";

                link.textContent =
                    "View " + item.name.toLowerCase() +
                    " transaction";

                evidence.appendChild(link);

            }

            panel.appendChild(evidence);

            console.log(
                "Blockchain cost verification successful"
            );

            console.log(
                "Total gas:", totalGas.toString()
            );

            console.log(
                "Total fee:",
                ethers.formatEther(totalFee),
                "Sepolia ETH"
            );

        } catch (error) {

            console.error(
                "Blockchain cost verification failed:",
                error
            );

            for (const item of transactions) {

                document.getElementById(
                    item.element
                ).textContent = "Unavailable";

            }

            totalElement.textContent = "Unavailable";

            measurementNote.textContent =
                "Unable to verify transaction receipts. " +
                "Check your Sepolia connection and reopen " +
                "the comparison page.";

        } finally {

            loading = false;

        }

    }

// ==========================================
// Dynamic Ethereum mainnet cost projection
// ==========================================

function showMainnetProjection(totalGas) {

    const section = document.createElement("div");

    section.className = "transfer-summary";

    section.id = "mainnetProjection";

    section.innerHTML = `
        <h3>Ethereum mainnet cost estimate</h3>

        <div class="summary-row">
            <span>Measured gas workload</span>
            <strong id="projectionGasUnits">--</strong>
        </div>

        <div class="summary-row">
            <span>Current mainnet gas price</span>
            <strong id="projectionGasPrice">--</strong>
        </div>

        <div class="summary-row">
            <span>ETH reference price</span>
            <strong id="projectionEthPrice">--</strong>
        </div>

        <div class="summary-row">
            <span>Estimated network expenditure</span>
            <strong id="projectionEthCost">--</strong>
        </div>

        <div class="summary-row total">
            <span>Estimated network cost (USD)</span>
            <strong id="projectionUsdCost">--</strong>
        </div>

        <small id="projectionTimestamp"></small>

        <small>
            Gas data: PublicNode.
            ETH price: Coinbase.
        </small>

        <p id="projectionStatus" role="status"></p>

        <button type="button"
            id="refreshNetworkCosts"
            class="btn btn-secondary">
            Refresh network prices
        </button>

        <div class="simulation-notice"
            style="margin-top: 16px; margin-bottom: 0;">
            Network cost projection only.
            Currency conversion, liquidity, compliance
            and local payout costs are excluded.
            The measured workload includes a routed claim.
        </div>
    `;

    panel.appendChild(section);

    const refreshButton =
        document.getElementById("refreshNetworkCosts");

    const status =
        document.getElementById("projectionStatus");

    const timestamp =
        document.getElementById("projectionTimestamp");

    document.getElementById(
        "projectionGasUnits"
    ).textContent = totalGas.toLocaleString("en-US");

    let loadingMarketData = false;

    let expiryTimer = null;


    function updateValue(id, value) {

        document.getElementById(id).textContent = value;

    }


    function clearMarketValues() {

        updateValue("projectionGasPrice", "--");
        updateValue("projectionEthPrice", "--");
        updateValue("projectionEthCost", "--");
        updateValue("projectionUsdCost", "--");

    }


    async function refreshNetworkCosts() {

        if (loadingMarketData) {
            return;
        }

        loadingMarketData = true;

        window.remitCostChart.setNetwork(null);

        refreshButton.disabled = true;

        clearTimeout(expiryTimer);

        status.className = "";

        status.textContent =
            "Retrieving current network prices...";

        try {

            const response = await fetch(
                "/api/network-costs",
                {
                    signal: AbortSignal.timeout(40000),
                    cache: "no-store"
                }
            );

            if (!response.ok) {
                throw new Error("Market data unavailable");
            }

            const data = await response.json();

            const gasPrice = BigInt(data.gasPriceWei);

            const ethPrice = Number(data.ethUsd);

            const retrievedAt =
                Date.parse(data.retrievedAt);

            if (
                data.network !== "Ethereum Mainnet" ||
                gasPrice <= 0n ||
                !Number.isFinite(ethPrice) ||
                ethPrice <= 0 ||
                !Number.isFinite(retrievedAt) ||
                Date.now() - retrievedAt > 120000
            ) {

                throw new Error(
                    "Invalid or outdated market data"
                );

            }


            // Calculate network expenditure

            const estimatedWei =
                totalGas * gasPrice;

            const estimatedEth =
                Number(ethers.formatEther(estimatedWei));

            const estimatedUsd =
                estimatedEth * ethPrice;

            window.remitCostChart.setNetwork({
                cost: estimatedUsd
            });


            // Display current market values

            updateValue(
                "projectionGasPrice",
                ethers.formatUnits(gasPrice, "gwei")
                    + " Gwei"
            );

            updateValue(
                "projectionEthPrice",
                "$" + ethPrice.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                })
            );

            updateValue(
                "projectionEthCost",
                estimatedEth.toFixed(10) + " ETH"
            );

            updateValue(
                "projectionUsdCost",
                "$" + estimatedUsd.toFixed(2)
            );

            timestamp.textContent =
                "Retrieved: " +
                new Date(retrievedAt).toLocaleString(
                    "en-PK",
                    { timeZone: "Asia/Karachi" }
                ) + " (PKT)";

            status.className = "status-success";

            status.textContent =
                "Market data retrieved successfully.";


            // Mark the estimate as outdated after two minutes

            expiryTimer = setTimeout(() => {

                window.remitCostChart.setNetwork(null);

                status.className = "status-warning";

                status.textContent =
                    "Prices may have changed. Refresh the estimate.";

            }, Math.max(
                0,
                120000 - (Date.now() - retrievedAt)
            ));

        } catch (error) {

            console.error(
                "Mainnet projection failed:",
                error
            );

            clearMarketValues();

            timestamp.textContent = "";

            status.className = "status-error";

            status.textContent =
                "Current market data unavailable. Please retry.";

        } finally {

            loadingMarketData = false;

            refreshButton.disabled = false;

        }

    }

    refreshButton.addEventListener(
        "click",
        refreshNetworkCosts
    );

    // Retrieve prices once when the panel is created

    refreshNetworkCosts();

}

    // Load measurements only on the comparison page

    function initializeCosts() {

        if (mainContainer.dataset.page === "compare") {

            loadBlockchainCosts();

        }

    }

    window.addEventListener(
        "hashchange",
        initializeCosts
    );

    initializeCosts();

})();
