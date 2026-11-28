
// RemitChain Pakistan
// Blockchain and wallet integration

// ==========================================
// Blockchain configuration
// ==========================================

const SEPOLIA_CHAIN_ID = 11155111n;

const TOKEN_ADDRESS =
    "0xfb39a5dc25eb9e47deb572a6a622e26fa397b4d8";

const ESCROW_ADDRESS =
    "0xec674266966404249948c63324a45b8a0b2a346a";

const TOKEN_ABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)"
];

const ESCROW_ABI = [
    "function remitToken() view returns (address)",

    "function createRemittance(address recipient, uint256 amount, uint256 durationSeconds) returns (uint256)",

    "function claimRemittance(uint256 id)",

    "function refundExpired(uint256 id)",

    "function getRemittance(uint256 id) view returns (tuple(address sender, address recipient, uint256 amount, uint256 createdAt, uint256 expiresAt, uint8 status))",

    "function getRemittanceCount() view returns (uint256)",

    "function isClaimable(uint256 id) view returns (bool)",

    "event RemittanceCreated(uint256 indexed id, address indexed sender, address indexed recipient, uint256 amount, uint256 expiresAt)",

    "event RemittanceClaimed(uint256 indexed id, address indexed recipient, uint256 amount)",

    "event RemittanceRefunded(uint256 indexed id, address indexed sender, uint256 amount)"
];


// ==========================================
// Application state
// ==========================================

let walletProvider = null;
let tokenContract = null;
let connectedAccount = null;
let connectedChain = null;
let walletBalance = null;
let walletError = null;
let walletBusy = false;
let refreshVersion = 0;

// ==========================================
// Bilingual wallet messages
// ==========================================

Object.assign(englishTranslations, {
    walletConnected: "Wallet connected",
    wrongNetwork: "Wrong network",
    switchNetwork: "Switch to Sepolia",
    connectingWallet: "Connecting wallet...",
    metamaskMissing: "MetaMask was not detected. Open the app in a browser with MetaMask enabled.",
    connectionRejected: "Wallet request cancelled.",
    walletConnectionFailed: "Unable to connect to the wallet. Please try again.",
    balanceFailed: "Unable to read the RPK balance. Please try again.",
    networkSwitchFailed: "Unable to switch networks. Select Sepolia manually in MetaMask.",
    incorrectNetwork: "Please switch your wallet to the Sepolia testnet.",
    sepoliaNetwork: "Sepolia Testnet",
    otherNetwork: "Unsupported network",
    balanceLoading: "Loading..."
});

Object.assign(urduTranslations, {
    walletConnected: "والٹ منسلک ہے",
    wrongNetwork: "غلط نیٹ ورک",
    switchNetwork: "Sepolia پر جائیں",
    connectingWallet: "والٹ منسلک ہو رہا ہے...",
    metamaskMissing: "MetaMask دستیاب نہیں ہے۔ ایپ ایسے براؤزر میں کھولیں جہاں MetaMask فعال ہو۔",
    connectionRejected: "والٹ کی درخواست منسوخ کر دی گئی۔",
    walletConnectionFailed: "والٹ منسلک نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
    balanceFailed: "RPK بیلنس معلوم نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
    networkSwitchFailed: "نیٹ ورک تبدیل نہیں ہو سکا۔ MetaMask میں Sepolia منتخب کریں۔",
    incorrectNetwork: "براہ کرم اپنے والٹ میں Sepolia آزمائشی نیٹ ورک منتخب کریں۔",
    sepoliaNetwork: "Sepolia آزمائشی نیٹ ورک",
    otherNetwork: "غیر معاون نیٹ ورک",
    balanceLoading: "لوڈ ہو رہا ہے..."
});

// ==========================================
// Interface elements
// ==========================================

const connectWalletButton =
    document.getElementById("connectWallet");

const walletStatusElement =
    document.getElementById("walletStatus");

const networkStatusElement =
    document.getElementById("networkStatus");

const walletAddressElement =
    document.getElementById("walletAddress");

const rpkBalanceElement =
    document.getElementById("rpkBalance");

// Global wallet notification

const walletMessage = document.createElement("p");

walletMessage.id = "walletMessage";
walletMessage.setAttribute("role", "status");
walletMessage.hidden = true;

document.querySelector(".testnet-notice")
    .after(walletMessage);

// ==========================================
// Translation helper
// ==========================================

function walletText(key) {
    return window.remitI18n.t(key);
}

// ==========================================
// MetaMask detection
// ==========================================

function getMetaMask() {

    const injected = window.ethereum;

    if (!injected) {
        return null;
    }

    if (Array.isArray(injected.providers)) {
        return injected.providers.find(
            provider => provider.isMetaMask
        ) ?? null;
    }

    return injected.isMetaMask
        ? injected
        : null;

}

const metamask = getMetaMask();

// ==========================================
// Render wallet interface
// ==========================================

function renderWallet() {

    const isSepolia =
        connectedChain === SEPOLIA_CHAIN_ID;

    const isConnected =
        connectedAccount !== null;

    let statusKey = "notConnected";
    let buttonKey = "connectWallet";

    if (isConnected && isSepolia) {

        statusKey = "walletConnected";
        buttonKey = "disconnectWallet";

    } else if (isConnected && !isSepolia) {

        statusKey = "wrongNetwork";
        buttonKey = "switchNetwork";

    }

    if (walletBusy) {
        buttonKey = "connectingWallet";
    }

    walletStatusElement.dataset.i18n = statusKey;
    walletStatusElement.textContent =
        walletText(statusKey);

    connectWalletButton.dataset.i18n = buttonKey;
    connectWalletButton.textContent =
        walletText(buttonKey);

    connectWalletButton.disabled = walletBusy;

    walletStatusElement.classList.toggle(
        "status-success",
        isConnected && isSepolia
    );

    walletStatusElement.classList.toggle(
        "status-warning",
        isConnected && !isSepolia
    );

    walletAddressElement.textContent =
        connectedAccount ?? "--";

    networkStatusElement.textContent =
        !isConnected
            ? "--"
            : isSepolia
                ? walletText("sepoliaNetwork")
                : walletText("otherNetwork");

    if (!isConnected || !isSepolia) {

        rpkBalanceElement.textContent = "--";

    } else if (walletBalance === null) {

        rpkBalanceElement.textContent =
            walletError === "balanceFailed"
                ? "--"
                : walletText("balanceLoading");

    } else {

        rpkBalanceElement.textContent =
            walletBalance;

    }

    const messageKey = walletError ??
        (isConnected && !isSepolia
            ? "incorrectNetwork"
            : null);

    walletMessage.hidden = !messageKey;

    walletMessage.textContent = messageKey
        ? walletText(messageKey)
        : "";

}

// ==========================================
// Read blockchain wallet information
// ==========================================
let walletSessionApproved = false;

async function getApprovedWalletAccounts() {

    if (
        !metamask ||
        !walletSessionApproved ||
        !connectedAccount
    ) {
        return [];
    }

    const expectedAccount =
        connectedAccount.toLowerCase();

    const accounts = await metamask.request({
        method: "eth_accounts"
    });

    if (
        !walletSessionApproved ||
        connectedAccount?.toLowerCase() !== expectedAccount ||
        accounts[0]?.toLowerCase() !== expectedAccount
    ) {
        return [];
    }

    return accounts;

}

async function refreshWallet() {

    if (!metamask || !walletSessionApproved) {
        return;
    }

    const version = ++refreshVersion;

    try {

        const [accounts, chainId] =
            await Promise.all([

                metamask.request({
                    method: "eth_accounts"
                }),

                metamask.request({
                    method: "eth_chainId"
                })

            ]);

        if (version !== refreshVersion) {
            return;
        }

        const nextAccount = accounts[0] ?? null;
        const nextChain = BigInt(chainId);

        if (
            nextAccount !== connectedAccount ||
            nextChain !== connectedChain
        ) {
            walletBalance = null;
        }

        connectedAccount = nextAccount;
        connectedChain = nextChain;

        walletProvider = null;
        tokenContract = null;
        walletError = null;

        renderWallet();

        // Only communicate with contracts on Sepolia

        if (
            !connectedAccount ||
            connectedChain !== SEPOLIA_CHAIN_ID
        ) {
            return;
        }

        walletProvider =
            new ethers.BrowserProvider(metamask);

        tokenContract = new ethers.Contract(
            TOKEN_ADDRESS,
            TOKEN_ABI,
            walletProvider
        );

        const [balance, decimals] =
            await Promise.all([

                tokenContract.balanceOf(
                    connectedAccount
                ),

                tokenContract.decimals()

            ]);

        if (version !== refreshVersion) {
            return;
        }

        const formattedBalance =
            ethers.formatUnits(balance, decimals);

        walletBalance = formattedBalance
            .replace(/(\.\d*?)0+$/, "$1")
            .replace(/\.$/, "");

        renderWallet();

    } catch (error) {

        if (version !== refreshVersion) {
            return;
        }

        console.error("Wallet refresh failed:", error);

        walletBalance = null;
        walletError = "balanceFailed";

        renderWallet();

    }

}

// ==========================================
// Connect MetaMask
// ==========================================

async function connectMetaMask() {

    if (walletBusy) {
        return;
    }

    if (!metamask) {

        walletError = "metamaskMissing";
        renderWallet();

        return;

    }

    walletBusy = true;
    walletError = null;

    renderWallet();

    try {

        await metamask.request({
    method: "wallet_requestPermissions",
    params: [
        {
            eth_accounts: {}
        }
    ]
});

const approvedAccounts = await metamask.request({
    method: "eth_accounts"
});

if (!approvedAccounts.length) {
    throw new Error("No account authorized");
}

walletSessionApproved = true;

const chainId = await metamask.request({
    method: "eth_chainId"
});
        // Request Sepolia if another network is selected

        if (BigInt(chainId) !== SEPOLIA_CHAIN_ID) {

            try {

                await metamask.request({
                    method: "wallet_switchEthereumChain",
                    params: [
                        { chainId: "0xaa36a7" }
                    ]
                });

            } catch (error) {

                await refreshWallet();

                walletError =
                    error.code === 4001
                        ? "connectionRejected"
                        : "networkSwitchFailed";

                return;

            }

        }

        await refreshWallet();

    } catch (error) {

        console.error("Wallet connection failed:", error);

        walletError =
            error.code === 4001
                ? "connectionRejected"
                : "walletConnectionFailed";

    } finally {

        walletBusy = false;
        renderWallet();

    }

}

// ==========================================
// Event listeners
// ==========================================

connectWalletButton.addEventListener(
    "click",
    async () => {

        if (
            walletSessionApproved &&
            connectedAccount &&
            connectedChain === SEPOLIA_CHAIN_ID
        ) {

            walletSessionApproved = false;

            window.location.reload();

            return;

        }

        await connectMetaMask();

    }
);

document.addEventListener(
    "remit:languagechange",
    renderWallet
);

if (metamask) {

    metamask.on("accountsChanged", () => {

    if (walletSessionApproved && !walletBusy) {

        walletSessionApproved = false;

        window.location.reload();

    }

});

    metamask.on(
        "chainChanged",
        refreshWallet
    );

    metamask.on("disconnect", () => {

        refreshVersion++;

        connectedAccount = null;
        connectedChain = null;
        walletProvider = null;
        tokenContract = null;
        walletBalance = null;
        walletError = null;

        renderWallet();

    });

    // Refresh the balance every 15 seconds

    setInterval(() => {

        if (
            connectedAccount &&
            connectedChain === SEPOLIA_CHAIN_ID &&
            !walletBusy
        ) {
            refreshWallet();
        }

    }, 15000);

}

// ==========================================
// Application initialization
// ==========================================

englishTranslations.disconnectWallet =
    "Disconnect wallet";

urduTranslations.disconnectWallet =
    "والٹ منقطع کریں";

renderWallet();


// ==========================================
// Remittance sending functionality
// ==========================================

// Bilingual transaction messages

Object.assign(englishTranslations, {
    sendConnectFirst: "Connect your wallet on Sepolia first.",
    invalidRecipient: "Enter a valid recipient wallet address.",
    invalidAmount: "Enter a valid RPK amount.",
    invalidDeadline: "Select a valid claim deadline.",
    insufficientRPK: "Your RPK balance is insufficient.",
    approvalRequired: "Approve the required tokens before sending.",
    approvingTokens: "Confirm token approval in MetaMask.",
    approvalSuccessful: "Tokens approved. You can now send the transfer.",
    sendingTokens: "Confirm the transfer in MetaMask.",
    waitingConfirmation: "Waiting for blockchain confirmation...",
    transferSuccessful: "Transfer created successfully. Transfer ID:",
    transferConfirmed: "Transfer confirmed on the blockchain.",
    transactionCancelled: "Transaction cancelled.",
    transactionFailed: "Transaction could not be confirmed. Check MetaMask before retrying.",
    feeUnavailable: "Estimate unavailable",
    approvalFeeOnly: "Sepolia ETH (approval only)",
    sendingFeeOnly: "Sepolia ETH (sending only)",
    walletChanged: "Your wallet or network changed. Please try again.",
    contractMismatch: "Escrow contract configuration is incorrect.",
    quoteFailed: "Unable to check transfer details. Please try again."
});

Object.assign(urduTranslations, {
    sendConnectFirst: "پہلے Sepolia پر اپنا والٹ جوڑیں۔",
    invalidRecipient: "وصول کنندہ کا درست والٹ ایڈریس درج کریں۔",
    invalidAmount: "RPK کی درست مقدار درج کریں۔",
    invalidDeadline: "رقم وصول کرنے کی درست مدت منتخب کریں۔",
    insufficientRPK: "آپ کا RPK بیلنس ناکافی ہے۔",
    approvalRequired: "رقم بھیجنے سے پہلے ٹوکن کی اجازت دیں۔",
    approvingTokens: "MetaMask میں ٹوکن کی اجازت کی تصدیق کریں۔",
    approvalSuccessful: "اجازت مل گئی ہے۔ اب آپ رقم بھیج سکتے ہیں۔",
    sendingTokens: "MetaMask میں ٹرانسفر کی تصدیق کریں۔",
    waitingConfirmation: "بلاک چین کی تصدیق کا انتظار ہے...",
    transferSuccessful: "ٹرانسفر کامیابی سے بن گئی۔ ٹرانسفر آئی ڈی:",
    transferConfirmed: "بلاک چین پر ٹرانسفر کی تصدیق ہو گئی۔",
    transactionCancelled: "لین دین منسوخ کر دیا گیا۔",
    transactionFailed: "لین دین کی تصدیق نہیں ہو سکی۔ دوبارہ کوشش سے پہلے MetaMask دیکھیں۔",
    feeUnavailable: "فیس کا تخمینہ دستیاب نہیں",
    approvalFeeOnly: "Sepolia ETH (صرف اجازت کی فیس)",
    sendingFeeOnly: "Sepolia ETH (صرف رقم بھیجنے کی فیس)",
    walletChanged: "آپ کا والٹ یا نیٹ ورک تبدیل ہو گیا ہے۔ دوبارہ کوشش کریں۔",
    contractMismatch: "اسمارٹ کنٹریکٹ کی ترتیب درست نہیں ہے۔",
    quoteFailed: "ٹرانسفر کی تفصیلات معلوم نہیں ہو سکیں۔ دوبارہ کوشش کریں۔"
});


// Send page elements

const sendUI = {
    form: document.getElementById("sendForm"),
    recipient: document.getElementById("recipientAddress"),
    amount: document.getElementById("tokenAmount"),
    duration: document.getElementById("expiryMinutes"),
    approve: document.getElementById("approveButton"),
    submit: document.getElementById("sendButton"),
    status: document.getElementById("sendStatus"),
    summary: document.getElementById("summaryAmount"),
    receives: document.getElementById("recipientReceives"),
    fee: document.getElementById("networkFee")
};


// Transaction state

let sendBusy = false;
let sendQuote = null;
let sendNotice = null;
let sendQuoteVersion = 0;
let sendQuoteTimer = null;


// Display transaction messages

function setSendNotice(key, type = "", detail = "") {

    sendNotice = { key, type, detail };

    renderSendPage();

}


// Format token amounts without losing precision

function formatRPK(value) {

    const formatted = ethers.formatUnits(value, 18);

    const [whole, fraction] = formatted.split(".");

    const grouped = whole.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        ","
    );

    const remaining = (fraction ?? "").replace(/0+$/, "");

    return remaining
        ? `${grouped}.${remaining}`
        : grouped;

}


// Update the send interface

function renderSendPage() {

    const ready = sendQuote?.ready === true;

    sendUI.recipient.disabled = sendBusy;
    sendUI.amount.disabled = sendBusy;
    sendUI.duration.disabled = sendBusy;

    sendUI.approve.disabled =
        sendBusy || !ready || sendQuote.approved;

    sendUI.submit.disabled =
        sendBusy || !ready || !sendQuote.approved;

    sendUI.summary.textContent = ready
        ? `${formatRPK(sendQuote.amount)} RPK`
        : "-- RPK";

    sendUI.receives.textContent = ready
        ? `${formatRPK(sendQuote.amount)} RPK`
        : "-- RPK";

    if (ready && sendQuote.fee !== null) {

        const feeType = sendQuote.approved
            ? "sendingFeeOnly"
            : "approvalFeeOnly";

        sendUI.fee.textContent =
            `${ethers.formatEther(sendQuote.fee)} ${walletText(feeType)}`;

    } else {

        sendUI.fee.textContent = ready
            ? walletText("feeUnavailable")
            : "--";

    }

    const notice = sendNotice ?? (
        sendQuote?.error
            ? { key: sendQuote.error, type: "warning", detail: "" }
            : null
    );

    sendUI.status.className = "";

    sendUI.status.textContent = notice
        ? `${walletText(notice.key)} ${notice.detail ?? ""}`.trim()
        : "";

    if (notice?.type) {

        sendUI.status.classList.add(
            `status-${notice.type}`
        );

    }

}


// Validate wallet and transaction information

async function readSendDetails() {

    if (!metamask) {
        throw new Error("sendConnectFirst");
    }

    const [accounts, chainId] = await Promise.all([
        getApprovedWalletAccounts(),
        metamask.request({ method: "eth_chainId" })
    ]);

    if (
        !accounts.length ||
        BigInt(chainId) !== SEPOLIA_CHAIN_ID
    ) {
        throw new Error("sendConnectFirst");
    }

    const account = ethers.getAddress(accounts[0]);

    const recipient = sendUI.recipient.value.trim();

    if (
        !ethers.isAddress(recipient) ||
        recipient.toLowerCase() === ethers.ZeroAddress
    ) {
        throw new Error("invalidRecipient");
    }

    let amount;

    try {

        amount = ethers.parseUnits(
            sendUI.amount.value,
            18
        );

    } catch {

        throw new Error("invalidAmount");

    }

    if (amount <= 0n) {
        throw new Error("invalidAmount");
    }

    const duration =
        Number(sendUI.duration.value) * 60;

    if (
        !Number.isSafeInteger(duration) ||
        duration < 60 ||
        duration > 2592000
    ) {
        throw new Error("invalidDeadline");
    }

    const provider = new ethers.BrowserProvider(metamask);

    const signer = await provider.getSigner(account);

    const token = new ethers.Contract(
        TOKEN_ADDRESS,
        TOKEN_ABI,
        signer
    );

    const escrow = new ethers.Contract(
        ESCROW_ADDRESS,
        ESCROW_ABI,
        signer
    );

    const [balance, allowance, escrowToken] =
        await Promise.all([
            token.balanceOf(account),
            token.allowance(account, ESCROW_ADDRESS),
            escrow.remitToken()
        ]);

    if (
        escrowToken.toLowerCase() !==
        TOKEN_ADDRESS.toLowerCase()
    ) {
        throw new Error("contractMismatch");
    }

    if (balance < amount) {
        throw new Error("insufficientRPK");
    }

    return {
        account,
        recipient,
        amount,
        duration,
        provider,
        token,
        escrow,
        approved: allowance >= amount
    };

}


// Estimate network fees

async function estimateSendFee(details) {

    try {

        let gas;

        if (details.approved) {

            gas = await details.escrow
                .createRemittance.estimateGas(
                    details.recipient,
                    details.amount,
                    details.duration
                );

        } else {

            gas = await details.token.approve.estimateGas(
                ESCROW_ADDRESS,
                details.amount
            );

        }

        const feeData =
            await details.provider.getFeeData();

        const gasPrice =
            feeData.maxFeePerGas ?? feeData.gasPrice;

        return gasPrice === null
            ? null
            : gas * gasPrice;

    } catch (error) {

        console.error("Fee estimation failed:", error);

        return null;

    }

}


// Refresh the transaction quote

async function updateSendQuote() {

    if (sendBusy) {
        return;
    }

    const version = ++sendQuoteVersion;

    if (
        !sendUI.recipient.value.trim() ||
        !sendUI.amount.value
    ) {

        sendQuote = null;
        renderSendPage();

        return;

    }

    try {

        const details = await readSendDetails();

        const fee = await estimateSendFee(details);

        if (version !== sendQuoteVersion || sendBusy) {
            return;
        }

        sendQuote = {
            ready: true,
            amount: details.amount,
            approved: details.approved,
            fee
        };

    } catch (error) {

        if (version !== sendQuoteVersion || sendBusy) {
            return;
        }

        const key = Object.hasOwn(
            englishTranslations,
            error.message
        )
            ? error.message
            : "quoteFailed";

        sendQuote = {
            ready: false,
            error: key
        };

        console.error("Transfer validation:", error);

    }

    renderSendPage();

}


// Verify wallet immediately before submitting

async function verifySendWallet(expectedAccount) {

    const [accounts, chainId] = await Promise.all([
        getApprovedWalletAccounts(),
        metamask.request({ method: "eth_chainId" })
    ]);

    if (
        !accounts.length ||
        accounts[0].toLowerCase() !==
            expectedAccount.toLowerCase() ||
        BigInt(chainId) !== SEPOLIA_CHAIN_ID
    ) {
        throw new Error("walletChanged");
    }

}


// Approve tokens or send remittance

async function executeSendAction(action) {

    if (sendBusy) {
        return;
    }

    sendBusy = true;
    sendQuoteVersion++;

    clearTimeout(sendQuoteTimer);

    renderSendPage();

    try {

        const details = await readSendDetails();

        await verifySendWallet(details.account);

        if (action === "approve") {

            if (details.approved) {

                setSendNotice(
                    "approvalSuccessful",
                    "success"
                );

                return;

            }

            setSendNotice("approvingTokens");

            // Approve only the required token amount

            const tx = await details.token.approve(
                ESCROW_ADDRESS,
                details.amount
            );

            setSendNotice("waitingConfirmation");

            await tx.wait();

            setSendNotice(
                "approvalSuccessful",
                "success"
            );

        } else {

            if (!details.approved) {
                throw new Error("approvalRequired");
            }

            setSendNotice("sendingTokens");

            const tx = await details.escrow.createRemittance(
                details.recipient,
                details.amount,
                details.duration
            );

            setSendNotice("waitingConfirmation");

            const receipt = await tx.wait();

            let transferId = null;

            // Extract transfer ID from blockchain event

            for (const log of receipt.logs) {

                if (
                    log.address.toLowerCase() !==
                    ESCROW_ADDRESS.toLowerCase()
                ) {
                    continue;
                }

                try {

                    const event =
                        details.escrow.interface.parseLog(log);

                    if (event?.name === "RemittanceCreated") {

                        transferId =
                            event.args.id.toString();

                        break;

                    }

                } catch {

                    // Ignore unrelated events.

                }

            }

            if (transferId !== null) {

                document.getElementById(
                    "remittanceId"
                ).value = transferId;

                setSendNotice(
                    "transferSuccessful",
                    "success",
                    transferId
                );

            } else {

                setSendNotice(
                    "transferConfirmed",
                    "success"
                );

            }

        }

    } catch (error) {

        console.error("Transaction error:", error);

        let key = "transactionFailed";

        if (
            error.code === 4001 ||
            error.code === "ACTION_REJECTED"
        ) {

            key = "transactionCancelled";

        } else if (
            Object.hasOwn(
                englishTranslations,
                error.message
            )
        ) {

            key = error.message;

        }

        setSendNotice(key, "error");

    } finally {

        sendBusy = false;
        sendQuote = null;

        renderSendPage();

        await refreshWallet();
        await updateSendQuote();

    }

}


// Update when transfer information changes

function handleSendInput() {

    sendQuoteVersion++;
    sendQuote = null;
    sendNotice = null;

    renderSendPage();

    clearTimeout(sendQuoteTimer);

    sendQuoteTimer = setTimeout(
        updateSendQuote,
        400
    );

}

sendUI.form.addEventListener(
    "input",
    handleSendInput
);

sendUI.approve.addEventListener("click", () => {

    executeSendAction("approve");

});

sendUI.form.addEventListener("submit", event => {

    event.preventDefault();

    executeSendAction("send");

});


// Update after wallet or language changes

if (metamask) {

    metamask.on("accountsChanged", handleSendInput);

    metamask.on("chainChanged", handleSendInput);

}

document.addEventListener(
    "remit:languagechange",
    renderSendPage
);


// Periodically update balances, approvals and fees

setInterval(() => {

    if (
        !sendBusy &&
        document.querySelector("main").dataset.page === "send"
    ) {
        updateSendQuote();
    }

}, 15000);


// Initialize Send page

renderSendPage();
updateSendQuote();


// ==========================================
// Live remittance tracking
// ==========================================

Object.assign(englishTranslations, {
    invalidTransferId: "Enter a valid transfer ID.",
    transferNotFound: "Transfer not found.",
    searchingTransfer: "Retrieving transfer details...",
    transferFound: "Transfer details retrieved from the blockchain.",
    trackingFailed: "Unable to retrieve transfer details.",
    expiredAwaitingRefund: "Expired — awaiting refund"
});

Object.assign(urduTranslations, {
    invalidTransferId: "درست ٹرانسفر آئی ڈی درج کریں۔",
    transferNotFound: "ٹرانسفر نہیں ملی۔",
    searchingTransfer: "ٹرانسفر کی تفصیلات حاصل کی جا رہی ہیں...",
    transferFound: "بلاک چین سے ٹرانسفر کی تفصیلات حاصل ہو گئیں۔",
    trackingFailed: "ٹرانسفر کی تفصیلات حاصل نہیں ہو سکیں۔",
    expiredAwaitingRefund: "مدت ختم — رقم کی واپسی کا انتظار"
});


// Tracking interface

const trackUI = {
    form: document.getElementById("lookupForm"),
    id: document.getElementById("remittanceId"),
    lookup: document.getElementById("lookupButton"),
    result: document.getElementById("remittanceResult"),
    status: document.getElementById("statusText"),
    sender: document.getElementById("senderDisplay"),
    recipient: document.getElementById("recipientDisplay"),
    amount: document.getElementById("amountDisplay"),
    expiry: document.getElementById("expiryDisplay"),
    message: document.getElementById("trackStatus"),
    claim: document.getElementById("claimButton"),
    refund: document.getElementById("refundButton")
};


// Tracking state

let trackedRemittance = null;
let trackingBusy = false;
let trackingNotice = null;
let trackingVersion = 0;


// Render tracking interface

function renderTracking() {

    const walletReady =
        connectedAccount !== null &&
        connectedChain === SEPOLIA_CHAIN_ID;

    trackUI.lookup.disabled =
        !walletReady || trackingBusy;

    trackUI.result.hidden =
        trackedRemittance === null;

    // Enabled in the next development step

    const activeAccount =
    connectedAccount?.toLowerCase();

const pending =
    trackedRemittance?.status === 0;

const isRecipient =
    activeAccount ===
    trackedRemittance?.recipient.toLowerCase();

const isSender =
    activeAccount ===
    trackedRemittance?.sender.toLowerCase();

trackUI.claim.disabled = !(
    walletReady &&
    !trackingBusy &&
    pending &&
    isRecipient &&
    !trackedRemittance.expired
);

trackUI.refund.disabled = !(
    walletReady &&
    !trackingBusy &&
    pending &&
    isSender &&
    trackedRemittance.expired
);

trackUI.id.disabled = trackingBusy;

    if (trackedRemittance) {

        const r = trackedRemittance;

        let statusKey = "pending";

        if (r.status === 1) {

            statusKey = "claimed";

        } else if (r.status === 2) {

            statusKey = "refunded";

        } else if (r.expired) {

            statusKey = "expiredAwaitingRefund";

        }

        trackUI.status.textContent =
            walletText(statusKey);

        trackUI.status.className =
            r.status === 1
                ? "status-success"
                : r.status === 2 || r.expired
                    ? "status-warning"
                    : "";

        trackUI.sender.textContent = r.sender;

        trackUI.recipient.textContent = r.recipient;

        trackUI.amount.textContent =
            `${formatRPK(r.amount)} RPK`;

        const locale =
            window.remitI18n.language === "ur"
                ? "ur-PK"
                : "en-PK";

        trackUI.expiry.textContent =
            new Date(Number(r.expiresAt) * 1000)
                .toLocaleString(locale, {
                    timeZone: "Asia/Karachi"
                }) + " (PKT)";

    }

    trackUI.message.textContent =
        trackingNotice
            ? walletText(trackingNotice.key)
            : "";

    trackUI.message.className =
        trackingNotice?.type
            ? `status-${trackingNotice.type}`
            : "";

}


// Retrieve blockchain remittance details

async function lookupRemittance(silent = false) {

    if (trackingBusy) {
        return;
    }

    const version = ++trackingVersion;

    trackingBusy = true;

    if (!silent) {

        trackedRemittance = null;

        trackingNotice = {
            key: "searchingTransfer",
            type: ""
        };

    }

    renderTracking();

    try {

        if (!metamask) {
            throw new Error("sendConnectFirst");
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
            throw new Error("sendConnectFirst");
        }

        const rawId = trackUI.id.value.trim();

        if (!/^[1-9]\d*$/.test(rawId)) {
            throw new Error("invalidTransferId");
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
            throw new Error("transferNotFound");
        }

        const [remittance, block] =
            await Promise.all([

                escrow.getRemittance(id),

                provider.getBlock("latest")

            ]);

        if (!block) {
            throw new Error("trackingFailed");
        }

        if (version !== trackingVersion) {
            return;
        }

        trackedRemittance = {

            id: id,

            sender: remittance.sender,

            recipient: remittance.recipient,

            amount: remittance.amount,

            createdAt: remittance.createdAt,

            expiresAt: remittance.expiresAt,

            status: Number(remittance.status),

            expired:
                BigInt(block.timestamp) >=
                remittance.expiresAt

        };

        trackingNotice = {
            key: "transferFound",
            type: "success"
        };

    } catch (error) {

        if (version !== trackingVersion) {
            return;
        }

        console.error("Tracking error:", error);

        trackedRemittance = null;

        trackingNotice = {

            key: Object.hasOwn(
                englishTranslations,
                error.message
            )
                ? error.message
                : "trackingFailed",

            type: "error"

        };

    } finally {

        trackingBusy = false;

        renderTracking();

    }

}


// Find transfer button

trackUI.form.addEventListener("submit", event => {

    event.preventDefault();

    lookupRemittance();

});


// Clear outdated results when ID changes

trackUI.id.addEventListener("input", () => {

    trackingVersion++;

    trackedRemittance = null;

    trackingNotice = null;

    renderTracking();

});


// Update when language changes

document.addEventListener(
    "remit:languagechange",
    renderTracking
);


// Update when wallet changes

function resetTracking() {

    trackingVersion++;

    trackedRemittance = null;

    trackingNotice = null;

    renderTracking();

}

if (metamask) {

    metamask.on("accountsChanged", resetTracking);

    metamask.on("chainChanged", resetTracking);

    metamask.on("disconnect", resetTracking);

}


// Refresh tracking automatically

setInterval(() => {

    renderTracking();

    if (
        trackedRemittance &&
        !trackingBusy &&
        mainContainer.dataset.page === "track"
    ) {

        lookupRemittance(true);

    }

}, 15000);


// Initialize tracking interface

renderTracking();

refreshWallet().then(renderTracking);


// ==========================================
// Claim and refund functionality
// ==========================================

Object.assign(englishTranslations, {

    claimNotAllowed:
        "This wallet cannot claim the transfer.",

    refundNotAllowed:
        "This wallet cannot refund the transfer.",

    remittanceExpired:
        "The claim deadline has passed.",

    remittanceNotExpired:
        "The claim deadline has not passed yet.",

    remittanceNotPending:
        "This transfer has already been completed.",

    confirmClaim:
        "Confirm the token claim in MetaMask.",

    confirmRefund:
        "Confirm the refund in MetaMask.",

    claimSuccessful:
        "Tokens received successfully.",

    refundSuccessful:
        "Tokens returned to the sender successfully."

});

Object.assign(urduTranslations, {

    claimNotAllowed:
        "یہ والٹ ٹوکن وصول نہیں کر سکتا۔",

    refundNotAllowed:
        "یہ والٹ رقم واپس نہیں لے سکتا۔",

    remittanceExpired:
        "رقم وصول کرنے کی مدت ختم ہو گئی ہے۔",

    remittanceNotExpired:
        "رقم وصول کرنے کی مدت ابھی ختم نہیں ہوئی۔",

    remittanceNotPending:
        "یہ ٹرانسفر پہلے ہی مکمل ہو چکی ہے۔",

    confirmClaim:
        "MetaMask میں ٹوکن وصول کرنے کی تصدیق کریں۔",

    confirmRefund:
        "MetaMask میں رقم واپس لینے کی تصدیق کریں۔",

    claimSuccessful:
        "ٹوکن کامیابی سے وصول ہو گئے۔",

    refundSuccessful:
        "رقم کامیابی سے بھیجنے والے کو واپس کر دی گئی۔"

});


// Process claim or refund

async function executeSettlement(action) {

    if (trackingBusy || !trackedRemittance) {
        return;
    }

    const id = trackedRemittance.id;

    trackingBusy = true;

    let outcome = null;

    renderTracking();

    try {

        if (!metamask) {
            throw new Error("sendConnectFirst");
        }

        const [accounts, chainId] =
            await Promise.all([

                getApprovedWalletAccounts(),

                metamask.request({
                    method: "eth_chainId"
                })

            ]);

        if (
            !accounts.length ||
            BigInt(chainId) !== SEPOLIA_CHAIN_ID
        ) {
            throw new Error("sendConnectFirst");
        }

        const account =
            ethers.getAddress(accounts[0]);

        const provider =
            new ethers.BrowserProvider(metamask);

        const signer =
            await provider.getSigner(account);

        const escrow = new ethers.Contract(
            ESCROW_ADDRESS,
            ESCROW_ABI,
            signer
        );

        // Retrieve fresh blockchain information

        const [remittance, block] =
            await Promise.all([

                escrow.getRemittance(id),

                provider.getBlock("latest")

            ]);

        if (!block) {
            throw new Error("trackingFailed");
        }

        if (Number(remittance.status) !== 0) {
            throw new Error("remittanceNotPending");
        }

        const expired =
            BigInt(block.timestamp) >=
            remittance.expiresAt;

        let tx;

        if (action === "claim") {

            // Only the recipient can claim

            if (
                account.toLowerCase() !==
                remittance.recipient.toLowerCase()
            ) {
                throw new Error("claimNotAllowed");
            }

            if (expired) {
                throw new Error("remittanceExpired");
            }

            await verifySendWallet(account);

            trackingNotice = {
                key: "confirmClaim",
                type: ""
            };

            renderTracking();

            tx = await escrow.claimRemittance(id);

        } else if (action === "refund") {

            // Only the sender can request a refund

            if (
                account.toLowerCase() !==
                remittance.sender.toLowerCase()
            ) {
                throw new Error("refundNotAllowed");
            }

            if (!expired) {
                throw new Error("remittanceNotExpired");
            }

            await verifySendWallet(account);

            trackingNotice = {
                key: "confirmRefund",
                type: ""
            };

            renderTracking();

            tx = await escrow.refundExpired(id);

        } else {

            throw new Error("transactionFailed");

        }

        trackingNotice = {
            key: "waitingConfirmation",
            type: ""
        };

        renderTracking();

        const receipt = await tx.wait();

        if (!receipt || receipt.status !== 1) {
            throw new Error("transactionFailed");
        }

        outcome = {
            key: action === "claim"
                ? "claimSuccessful"
                : "refundSuccessful",

            type: "success"
        };

    } catch (error) {

        console.error("Settlement error:", error);

        let key = "transactionFailed";

        if (
            error.code === 4001 ||
            error.code === "ACTION_REJECTED"
        ) {

            key = "transactionCancelled";

        } else if (
            Object.hasOwn(
                englishTranslations,
                error.message
            )
        ) {

            key = error.message;

        }

        outcome = {
            key,
            type: "error"
        };

    } finally {

        trackingBusy = false;

        await refreshWallet();

        await lookupRemittance(true);

        if (outcome) {
            trackingNotice = outcome;
        }

        renderTracking();

    }

}


// Connect claim button

trackUI.claim.addEventListener("click", () => {

    executeSettlement("claim");

});


// Connect refund button

trackUI.refund.addEventListener("click", () => {

    executeSettlement("refund");

});


// Initialize settlement permissions

renderTracking();


// ==========================================
// Transaction history
// ==========================================

Object.assign(englishTranslations, {
    refreshHistory: "Refresh history",
    loadingHistory: "Loading transaction history...",
    historyFailed: "Unable to load transaction history.",
    incomingTransfer: "Incoming",
    outgoingTransfer: "Outgoing",
    selfTransfer: "Self transfer",
    viewDetails: "View details",
    historyConnect: "Connect your wallet on Sepolia to view your history.",
    historyScope: "Showing your transfers among the latest 50 platform remittances.",
    noMatchingTransfers: "No matching transfers found."
});

Object.assign(urduTranslations, {
    refreshHistory: "ریکارڈ تازہ کریں",
    loadingHistory: "لین دین کا ریکارڈ حاصل کیا جا رہا ہے...",
    historyFailed: "لین دین کا ریکارڈ حاصل نہیں ہو سکا۔",
    incomingTransfer: "وصول ہونے والی رقم",
    outgoingTransfer: "بھیجی گئی رقم",
    selfTransfer: "اپنے والٹ میں منتقلی",
    viewDetails: "تفصیلات دیکھیں",
    historyConnect: "ریکارڈ دیکھنے کے لیے Sepolia پر اپنا والٹ جوڑیں۔",
    historyScope: "پلیٹ فارم کی آخری 50 ترسیلات میں سے آپ کا ریکارڈ۔",
    noMatchingTransfers: "کوئی متعلقہ لین دین نہیں ملا۔"
});


// History interface

const historyBox =
    document.getElementById("transactionHistory");

const historyRefresh = document.createElement("button");

historyRefresh.type = "button";
historyRefresh.className = "btn btn-secondary";
historyRefresh.id = "refreshHistoryButton";

historyBox.before(historyRefresh);


// History state

let historyRecords = [];
let historyNotice = "historyConnect";
let historyLoading = false;
let historyVersion = 0;


// Render transaction history

function renderHistory() {

    historyRefresh.textContent =
        walletText("refreshHistory");

    historyRefresh.disabled = historyLoading;

    historyBox.replaceChildren();

    historyBox.classList.toggle(
        "empty-state",
        historyRecords.length === 0
    );

    if (historyNotice) {

        const message = document.createElement("p");

        message.textContent =
            walletText(historyNotice);

        historyBox.appendChild(message);

    }

    for (const record of historyRecords) {

        const row = document.createElement("article");

        row.className = "transaction-item history-row";

        // Transfer information

        const information =
            document.createElement("div");

        const heading = document.createElement("strong");

        heading.textContent =
            `#${record.id} — ${walletText(record.direction)}`;

        const amount = document.createElement("p");

        amount.textContent =
            `${formatRPK(record.amount)} RPK`;

        const date = document.createElement("small");

        date.textContent =
            new Date(Number(record.createdAt) * 1000)
                .toLocaleString(
                    window.remitI18n.language === "ur"
                        ? "ur-PK"
                        : "en-PK",
                    { timeZone: "Asia/Karachi" }
                );

        information.append(heading, amount, date);


        // Transaction status

        const actions = document.createElement("div");

        actions.className = "history-actions";

        const status = document.createElement("span");

        status.textContent =
            walletText(record.statusKey);

        status.className = "history-status";

        if (record.statusKey === "claimed") {

            status.classList.add("status-success");

        } else if (
            record.statusKey === "refunded" ||
            record.statusKey === "expiredAwaitingRefund"
        ) {

            status.classList.add("status-warning");

        }


        // View transfer details

        const detailsButton =
            document.createElement("button");

        detailsButton.type = "button";

        detailsButton.className =
            "btn btn-secondary";

        detailsButton.textContent =
            walletText("viewDetails");

        detailsButton.addEventListener("click", () => {

            if (trackingBusy) {
                return;
            }

            trackUI.id.value = record.id.toString();

            lookupRemittance();

            document.getElementById("track")
                .scrollIntoView({ behavior: "auto" });

        });

        actions.append(status, detailsButton);

        row.append(information, actions);

        historyBox.appendChild(row);

    }

    const scope = document.createElement("small");

    scope.className = "history-scope";

    scope.textContent = walletText("historyScope");

    historyBox.appendChild(scope);

}


// Retrieve transaction history from Sepolia

async function loadHistory() {

    const version = ++historyVersion;

    historyRecords = [];
    historyNotice = "loadingHistory";
    historyLoading = true;

    renderHistory();

    try {

        if (!metamask) {
            throw new Error("historyConnect");
        }

        const [accounts, chainId] =
            await Promise.all([

                getApprovedWalletAccounts(),

                metamask.request({
                    method: "eth_chainId"
                })

            ]);

        if (
            !accounts.length ||
            BigInt(chainId) !== SEPOLIA_CHAIN_ID
        ) {
            throw new Error("historyConnect");
        }

        const account = accounts[0].toLowerCase();

        const provider =
            new ethers.BrowserProvider(metamask);

        const escrow = new ethers.Contract(
            ESCROW_ADDRESS,
            ESCROW_ABI,
            provider
        );

        const block = await provider.getBlock("latest");

        if (!block) {
            throw new Error("historyFailed");
        }

        const total = await escrow.getRemittanceCount({
            blockTag: block.number
        });

        // Limit requests to the latest 50 transfers

        const lowestId = total > 50n
            ? total - 49n
            : 1n;

        const records = [];

        // Read records in small batches

        for (
            let start = total;
            start >= lowestId;
            start -= 5n
        ) {

            if (version !== historyVersion) {
                return;
            }

            const batch = [];

            for (
                let id = start;
                id >= lowestId && id > start - 5n;
                id--
            ) {

                batch.push(
                    escrow.getRemittance(id, {
                        blockTag: block.number
                    }).then(remittance => ({
                        id,
                        remittance
                    }))
                );

            }

            const results = await Promise.all(batch);

            for (const item of results) {

                const r = item.remittance;

                const isSender =
                    r.sender.toLowerCase() === account;

                const isRecipient =
                    r.recipient.toLowerCase() === account;

                if (!isSender && !isRecipient) {
                    continue;
                }

                let statusKey = "pending";

                if (Number(r.status) === 1) {

                    statusKey = "claimed";

                } else if (Number(r.status) === 2) {

                    statusKey = "refunded";

                } else if (
                    BigInt(block.timestamp) >= r.expiresAt
                ) {

                    statusKey = "expiredAwaitingRefund";

                }

                records.push({

                    id: item.id,

                    amount: r.amount,

                    createdAt: r.createdAt,

                    direction: isSender && isRecipient
                        ? "selfTransfer"
                        : isSender
                            ? "outgoingTransfer"
                            : "incomingTransfer",

                    statusKey

                });

            }

        }

        if (version !== historyVersion) {
            return;
        }

        historyRecords = records;

        historyNotice = records.length
            ? null
            : "noMatchingTransfers";

    } catch (error) {

        if (version !== historyVersion) {
            return;
        }

        console.error("History error:", error);

        historyRecords = [];

        historyNotice =
            error.message === "historyConnect"
                ? "historyConnect"
                : "historyFailed";

    } finally {

        if (version === historyVersion) {

            historyLoading = false;

            renderHistory();

        }

    }

}


// Refresh button

historyRefresh.addEventListener(
    "click",
    loadHistory
);


// Load history when Track page opens

function refreshHistoryOnTrack() {

    if (mainContainer.dataset.page === "track") {

        loadHistory();

    }

}

window.addEventListener(
    "hashchange",
    refreshHistoryOnTrack
);


// Reset history when wallet changes

function resetHistory() {

    historyVersion++;
    historyRecords = [];
    historyLoading = false;
    historyNotice = "historyConnect";

    renderHistory();

}

function handleHistoryWalletChange() {

    resetHistory();

    refreshHistoryOnTrack();

}

if (metamask) {

    metamask.on(
        "accountsChanged",
        handleHistoryWalletChange
    );

    metamask.on(
        "chainChanged",
        handleHistoryWalletChange
    );

    metamask.on("disconnect", resetHistory);

}


// Translate history when language changes

document.addEventListener(
    "remit:languagechange",
    renderHistory
);


// Initialize history

renderHistory();

refreshHistoryOnTrack();
