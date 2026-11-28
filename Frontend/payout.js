
// RemitChain Pakistan
// Blockchain-based payout eligibility verification

(() => {

    const ui = {
        form: document.getElementById("payoutForm"),
        id: document.getElementById("payoutTransferId"),
        verify: document.getElementById("verifyPayoutButton"),
        status: document.getElementById("payoutStatus"),
        details: document.getElementById("payoutDetails"),
        verification: document.getElementById("payoutVerificationStatus"),
        amount: document.getElementById("payoutTokenAmount"),
        recipient: document.getElementById("payoutRecipientAddress"),
        method: document.getElementById("localPayoutMethod"),
        simulate: document.getElementById("simulatePayoutButton"),
        receipt: document.getElementById("payoutReceipt")
    };

    let verifiedPayout = null;
    let verificationBusy = false;
    let verificationVersion = 0;
    let notice = null;


    // English and Urdu verification messages

    Object.assign(englishTranslations, {

        payoutConnectWallet:
            "Connect your wallet on Sepolia Testnet.",

        payoutInvalidId:
            "Enter a valid transfer ID.",

        payoutNotFound:
            "Remittance not found.",

        payoutWrongRecipient:
            "Only the designated recipient can simulate a payout.",

        payoutNotClaimed:
            "The remittance must be claimed first.",

        payoutRefunded:
            "This remittance has been refunded.",

        payoutExpired:
            "This unclaimed remittance has expired.",

        payoutVerifying:
            "Verifying remittance on the blockchain...",

        payoutEligible:
            "Remittance verified. Eligible for simulated payout.",

        payoutVerified:
            "Verified",

        payoutVerificationFailed:
            "Unable to verify remittance. Please try again.",

        payoutWalletChanged:
            "Wallet or network changed. Verify the remittance again."

    });

    Object.assign(urduTranslations, {

        payoutConnectWallet:
            "Sepolia ٹیسٹ نیٹ پر اپنا والٹ جوڑیں۔",

        payoutInvalidId:
            "درست ٹرانسفر آئی ڈی درج کریں۔",

        payoutNotFound:
            "ترسیل نہیں ملی۔",

        payoutWrongRecipient:
            "صرف مقررہ وصول کنندہ ادائیگی کی نقل کر سکتا ہے۔",

        payoutNotClaimed:
            "پہلے ٹوکن وصول کرنا ضروری ہے۔",

        payoutRefunded:
            "یہ ترسیل واپس کی جا چکی ہے۔",

        payoutExpired:
            "اس غیر وصول شدہ ترسیل کی مدت ختم ہو گئی ہے۔",

        payoutVerifying:
            "بلاک چین پر ترسیل کی تصدیق ہو رہی ہے...",

        payoutEligible:
            "ترسیل کی تصدیق ہو گئی۔ آزمائشی ادائیگی ممکن ہے۔",

        payoutVerified:
            "تصدیق شدہ",

        payoutVerificationFailed:
            "ترسیل کی تصدیق نہیں ہو سکی۔ دوبارہ کوشش کریں۔",

        payoutWalletChanged:
            "والٹ یا نیٹ ورک تبدیل ہو گیا ہے۔ دوبارہ تصدیق کریں۔"

    });


    // Display the verification interface

    function renderPayout() {

        ui.verify.disabled = verificationBusy;
        ui.id.disabled = verificationBusy;

        ui.details.hidden = !verifiedPayout;

        // Update simulation availability and receipt.

        renderSimulation();

        ui.status.textContent = notice
            ? walletText(notice.key)
            : "";

        ui.status.className = notice?.type
            ? `status-${notice.type}`
            : "";

        if (verifiedPayout) {

            ui.verification.textContent =
                walletText("payoutVerified");

            ui.amount.textContent =
                formatRPK(verifiedPayout.amount) + " RPK";

            ui.recipient.textContent =
                verifiedPayout.recipient;

        }

    }


    // Clear outdated verification results

    function resetPayout() {

        verificationVersion++;

        verifiedPayout = null;
        notice = null;

        ui.method.value = "";

        ui.receipt.hidden = true;
        ui.receipt.replaceChildren();

        renderPayout();

    }


    // Verify remittance directly from Sepolia

    async function verifyPayout(event) {

        event.preventDefault();

        if (verificationBusy) return;

        resetPayout();

        const version = ++verificationVersion;

        verificationBusy = true;

        notice = {
            key: "payoutVerifying",
            type: ""
        };

        renderPayout();

        try {

            if (!metamask) {
                throw new Error("payoutConnectWallet");
            }

            const [accounts, chainId] = await Promise.all([

                getApprovedWalletAccounts(),

                metamask.request({
                    method: "eth_chainId"
                })

            ]);

            if (
                !accounts.length ||
                BigInt(chainId) !== SEPOLIA_CHAIN_ID
            ) {
                throw new Error("payoutConnectWallet");
            }

            const account =
                ethers.getAddress(accounts[0]);

            const rawId = ui.id.value.trim();

            if (!/^[1-9]\d*$/.test(rawId)) {
                throw new Error("payoutInvalidId");
            }

            const id = BigInt(rawId);

            const provider =
                new ethers.BrowserProvider(metamask);

            const escrow = new ethers.Contract(
                ESCROW_ADDRESS,
                ESCROW_ABI,
                provider
            );

            const total =
                await escrow.getRemittanceCount();

            if (id > total) {
                throw new Error("payoutNotFound");
            }

            const [remittance, block] =
                await Promise.all([

                    escrow.getRemittance(id),

                    provider.getBlock("latest")

                ]);

            if (!block) {
                throw new Error(
                    "payoutVerificationFailed"
                );
            }


            // Verify recipient ownership

            if (
                remittance.recipient.toLowerCase() !==
                account.toLowerCase()
            ) {
                throw new Error("payoutWrongRecipient");
            }


            // Check blockchain status

            const status = Number(remittance.status);

            if (status === 2) {
                throw new Error("payoutRefunded");
            }

            if (
                status === 0 &&
                BigInt(block.timestamp) >=
                remittance.expiresAt
            ) {
                throw new Error("payoutExpired");
            }

            if (status !== 1) {
                throw new Error("payoutNotClaimed");
            }


            // Recheck wallet and network

            const [latestAccounts, latestChain] =
                await Promise.all([

                    getApprovedWalletAccounts(),

                    metamask.request({
                        method: "eth_chainId"
                    })

                ]);

            if (
                !latestAccounts.length ||
                latestAccounts[0].toLowerCase() !==
                    account.toLowerCase() ||
                BigInt(latestChain) !== SEPOLIA_CHAIN_ID
            ) {
                throw new Error("payoutWalletChanged");
            }

            if (version !== verificationVersion) {
                return;
            }


            // Store verified demonstration details

            verifiedPayout = {

                id: id,

                sender: remittance.sender,

                recipient: remittance.recipient,

                amount: remittance.amount,

                verifiedAt: Date.now()

            };

            notice = {

                key: "payoutEligible",

                type: "success"

            };

            console.log(
                "Payout eligibility verified:",
                id.toString()
            );

        } catch (error) {

            if (version !== verificationVersion) {
                return;
            }

            console.error(
                "Payout verification error:",
                error
            );

            verifiedPayout = null;

            notice = {

                key: Object.hasOwn(
                    englishTranslations,
                    error.message
                )
                    ? error.message
                    : "payoutVerificationFailed",

                type: "error"

            };

        } finally {

            verificationBusy = false;

            renderPayout();

        }

    }

    
// ==========================================
// Local payout simulation and digital receipt
// ==========================================

Object.assign(englishTranslations, {

    payoutMethodBank: "Pakistani bank transfer",
    payoutMethodJazzCash: "JazzCash",
    payoutMethodEasypaisa: "Easypaisa",
    payoutMethodNayaPay: "NayaPay",
    payoutMethodSadaPay: "SadaPay",
    payoutMethodCash: "Cash collection",

    payoutReceiptTitle: "Simulated payout receipt",
    payoutReference: "Payout reference",
    payoutReceiptTransfer: "Transfer ID",
    payoutReceiptMethod: "Payout method",
    payoutReceiptAmount: "Claimed test tokens",
    payoutReceiptDate: "Date and time",
    payoutReceiptStatus: "Status",
    payoutSimulationComplete: "Simulation completed",
    payoutAlreadySimulated: "A simulation already exists for this remittance.",
    payoutSimulationSuccess: "Payout simulation completed successfully.",
    payoutSimulationFailed: "Unable to complete the simulation.",
    payoutSelectMethod: "Select a payout method.",
    payoutStorageError: "Local payout records are unavailable.",

    payoutReceiptDisclaimer:
        "Demonstration receipt only. No real money was transferred and no RPK tokens were deducted."

});

Object.assign(urduTranslations, {

    payoutMethodBank: "پاکستانی بینک ٹرانسفر",
    payoutMethodJazzCash: "JazzCash",
    payoutMethodEasypaisa: "Easypaisa",
    payoutMethodNayaPay: "NayaPay",
    payoutMethodSadaPay: "SadaPay",
    payoutMethodCash: "نقد رقم کی وصولی",

    payoutReceiptTitle: "آزمائشی ادائیگی کی رسید",
    payoutReference: "ادائیگی کا حوالہ نمبر",
    payoutReceiptTransfer: "ترسیل نمبر",
    payoutReceiptMethod: "ادائیگی کا طریقہ",
    payoutReceiptAmount: "وصول شدہ آزمائشی ٹوکن",
    payoutReceiptDate: "تاریخ اور وقت",
    payoutReceiptStatus: "حیثیت",
    payoutSimulationComplete: "آزمائشی ادائیگی مکمل",
    payoutAlreadySimulated: "اس ترسیل کی آزمائشی ادائیگی پہلے سے موجود ہے۔",
    payoutSimulationSuccess: "آزمائشی ادائیگی کامیابی سے مکمل ہو گئی۔",
    payoutSimulationFailed: "آزمائشی ادائیگی مکمل نہیں ہو سکی۔",
    payoutSelectMethod: "ادائیگی کا طریقہ منتخب کریں۔",
    payoutStorageError: "مقامی ادائیگی کا ریکارڈ دستیاب نہیں۔",

    payoutReceiptDisclaimer:
        "یہ صرف آزمائشی رسید ہے۔ کوئی حقیقی رقم منتقل نہیں ہوئی اور RPK ٹوکن نہیں کاٹے گئے۔"

});


const payoutMethods = {

    bank: "payoutMethodBank",
    jazzcash: "payoutMethodJazzCash",
    easypaisa: "payoutMethodEasypaisa",
    nayapay: "payoutMethodNayaPay",
    sadapay: "payoutMethodSadaPay",
    cash: "payoutMethodCash"

};

let simulationBusy = false;


// Create a unique local storage key for each remittance

function payoutStorageKey(id) {

    return "remitchain:payout:11155111:" +
        ESCROW_ADDRESS.toLowerCase() +
        ":" + id.toString();

}


// Retrieve an existing simulated payout

function readPayoutRecord(id) {

    const raw = localStorage.getItem(
        payoutStorageKey(id)
    );

    if (raw === null) {
        return null;
    }

    const record = JSON.parse(raw);

    if (
        record.transferId !== id.toString() ||
        !Object.hasOwn(payoutMethods, record.method) ||
        typeof record.reference !== "string" ||
        !Number.isFinite(Date.parse(record.createdAt))
    ) {
        throw new Error("payoutStorageError");
    }

    return record;

}


// Create a receipt information row

function addPayoutReceiptRow(container, label, value) {

    const row = document.createElement("div");

    row.className = "summary-row";

    const name = document.createElement("span");
    name.textContent = walletText(label);

    const content = document.createElement("strong");
    content.textContent = value;

    row.append(name, content);

    container.appendChild(row);

}


// Display the simulated payout receipt

function renderPayoutReceipt(record) {

    ui.receipt.replaceChildren();

    ui.receipt.hidden = false;

    ui.receipt.className = "payout-receipt";

    const heading = document.createElement("h3");

    heading.textContent =
        walletText("payoutReceiptTitle");

    const summary = document.createElement("div");

    summary.className = "transfer-summary";

    addPayoutReceiptRow(
        summary,
        "payoutReference",
        record.reference
    );

    addPayoutReceiptRow(
        summary,
        "payoutReceiptTransfer",
        "#" + record.transferId
    );

    addPayoutReceiptRow(
        summary,
        "payoutReceiptMethod",
        walletText(payoutMethods[record.method])
    );

    addPayoutReceiptRow(
        summary,
        "payoutReceiptAmount",
        formatRPK(verifiedPayout.amount) + " RPK"
    );

    addPayoutReceiptRow(
        summary,
        "payoutReceiptDate",
        new Date(record.createdAt).toLocaleString(
            window.remitI18n.language === "ur"
                ? "ur-PK"
                : "en-PK",
            {
                timeZone: "Asia/Karachi"
            }
        ) + " (PKT)"
    );

    addPayoutReceiptRow(
        summary,
        "payoutReceiptStatus",
        walletText("payoutSimulationComplete")
    );

    const disclaimer = document.createElement("div");

    disclaimer.className = "simulation-notice";

    disclaimer.textContent =
        walletText("payoutReceiptDisclaimer");

    ui.receipt.append(
        heading,
        summary,
        disclaimer
    );

}


// Update simulation controls

function renderSimulation() {

    ui.simulate.disabled = true;

    ui.method.disabled = simulationBusy;

    ui.receipt.hidden = true;

    if (!verifiedPayout) {
        return;
    }

    try {

        const existing = readPayoutRecord(
            verifiedPayout.id
        );

        if (existing) {

            ui.method.value = existing.method;
            ui.method.disabled = true;

            renderPayoutReceipt(existing);

            return;

        }

        ui.simulate.disabled =
            verificationBusy ||
            simulationBusy ||
            !Object.hasOwn(
                payoutMethods,
                ui.method.value
            );

    } catch (error) {

        ui.receipt.hidden = false;

        ui.receipt.textContent =
            walletText("payoutStorageError");

        console.error("Payout storage error:", error);

    }

}


// Process a simulated local payout

async function simulateLocalPayout() {

    if (
        simulationBusy ||
        verificationBusy ||
        !verifiedPayout
    ) {
        return;
    }

    const transfer = verifiedPayout;
    const method = ui.method.value;
    const version = verificationVersion;

    if (!Object.hasOwn(payoutMethods, method)) {

        notice = {
            key: "payoutSelectMethod",
            type: "error"
        };

        renderPayout();

        return;

    }

    simulationBusy = true;

    renderPayout();

    try {

        // Confirm wallet ownership again

        const [accounts, chainId] =
            await Promise.all([

                getApprovedWalletAccounts(),

                metamask.request({
                    method: "eth_chainId"
                })

            ]);

        if (
            version !== verificationVersion ||
            !accounts.length ||
            accounts[0].toLowerCase() !==
                transfer.recipient.toLowerCase() ||
            BigInt(chainId) !== SEPOLIA_CHAIN_ID
        ) {
            throw new Error("payoutWalletChanged");
        }

        // Prevent repeated local simulations

        if (readPayoutRecord(transfer.id)) {
            throw new Error("payoutAlreadySimulated");
        }

        const record = {

            reference:
                "RC-PAY-" +
                crypto.randomUUID().toUpperCase(),

            transferId:
                transfer.id.toString(),

            method: method,

            createdAt:
                new Date().toISOString(),

            simulated: true

        };

        // Save demonstration record only

        localStorage.setItem(
            payoutStorageKey(transfer.id),
            JSON.stringify(record)
        );

        notice = {

            key: "payoutSimulationSuccess",

            type: "success"

        };

        console.log(
            "Local payout simulation completed:",
            record.reference
        );

    } catch (error) {

        console.error("Payout simulation error:", error);

        if (version === verificationVersion) {

            notice = {

                key: Object.hasOwn(
                    englishTranslations,
                    error.message
                )
                    ? error.message
                    : "payoutSimulationFailed",

                type: "error"

            };

        }

    } finally {

        simulationBusy = false;

        renderPayout();

    }

}


// Enable simulation after method selection

ui.method.addEventListener(
    "change",
    renderSimulation
);


// Connect simulation button

ui.simulate.addEventListener(
    "click",
    simulateLocalPayout
);


// ==========================================
// Static payout interface translations
// ==========================================

Object.assign(englishTranslations, {

    localPayoutTitle:
        "Receive money in Pakistan",

    localPayoutDescription:
        "Explore local payout methods for your completed remittances.",

    localPayoutNotice:
        "Educational simulation only. No real PKR, bank or mobile wallet payment will be processed.",

    payoutTransferIdLabel:
        "Transfer ID",

    verifyPayout:
        "Verify remittance",

    payoutVerification:
        "Blockchain verification",

    payoutClaimedAmount:
        "Claimed amount",

    payoutRecipient:
        "Recipient wallet",

    selectPayoutMethod:
        "Select payout method",

    payoutMethodPlaceholder:
        "Select a method",

    simulatePayout:
        "Simulate payout"

});

Object.assign(urduTranslations, {

    localPayoutTitle:
        "پاکستان میں رقم وصول کریں",

    localPayoutDescription:
        "اپنی مکمل شدہ ترسیلات زر کے لیے مقامی ادائیگی کے طریقے دیکھیں۔",

    localPayoutNotice:
        "صرف تعلیمی مقاصد کے لیے آزمائشی ادائیگی۔ کوئی حقیقی پاکستانی رقم، بینک یا موبائل والٹ کی ادائیگی نہیں ہوگی۔",

    payoutTransferIdLabel:
        "ترسیل نمبر",

    verifyPayout:
        "ترسیل کی تصدیق کریں",

    payoutVerification:
        "بلاک چین کی تصدیق",

    payoutClaimedAmount:
        "وصول شدہ رقم",

    payoutRecipient:
        "وصول کنندہ کا والٹ",

    selectPayoutMethod:
        "ادائیگی کا طریقہ منتخب کریں",

    payoutMethodPlaceholder:
        "طریقہ منتخب کریں",

    simulatePayout:
        "آزمائشی ادائیگی کریں"

});


// Update payout interface language

function updatePayoutLanguage() {

    document.querySelectorAll(
        "#payout [data-i18n]"
    ).forEach(element => {

        const key = element.dataset.i18n;

        if (Object.hasOwn(englishTranslations, key)) {

            element.textContent = walletText(key);

        }

    });

    for (const option of ui.method.options) {

        const key = option.value === ""
            ? "payoutMethodPlaceholder"
            : payoutMethods[option.value];

        if (key) {

            option.textContent = walletText(key);

        }

    }

}


// Update when language changes

document.addEventListener(
    "remit:languagechange",
    updatePayoutLanguage
);

updatePayoutLanguage();


    // Register interface events

    ui.form.addEventListener(
        "submit",
        verifyPayout
    );

    ui.id.addEventListener(
        "input",
        resetPayout
    );

    if (metamask) {

        metamask.on(
            "accountsChanged",
            resetPayout
        );

        metamask.on(
            "chainChanged",
            resetPayout
        );

        metamask.on(
            "disconnect",
            resetPayout
        );

    }

    document.addEventListener(
        "remit:languagechange",
        renderPayout
    );

    renderPayout();

    console.log("Payout verification module ready");

})();
