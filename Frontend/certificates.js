
// ==========================================
// RemitChain Pakistan - NFT Certificates
// ==========================================

(() => {

    const NFT_ADDRESS =
        "0x6e3818af23c279b3b04e2a4bade61eb98ae3af0e";

    const NFT_ABI = [

        "function name() view returns (string)",

        "function symbol() view returns (string)",

        "function escrow() view returns (address)",

        "function totalCertificates() view returns (uint256)",

        "function certificateExists(uint256 remittanceId) view returns (bool)",

        "function ownerOf(uint256 tokenId) view returns (address)",

        "function balanceOf(address owner) view returns (uint256)",

        "function tokenURI(uint256 tokenId) view returns (string)",

        "function mintCertificate(uint256 remittanceId)",

        "event CertificateIssued(uint256 indexed remittanceId, address indexed recipient, uint256 amount)"

    ];


    // Establish a read-only contract connection

    async function getContract() {

        if (!metamask) {

            throw new Error("MetaMask is unavailable");

        }

        const provider =
            new ethers.BrowserProvider(metamask);

        const network = await provider.getNetwork();

        if (network.chainId !== 11155111n) {

            throw new Error("Please select Sepolia");

        }

        return new ethers.Contract(
            NFT_ADDRESS,
            NFT_ABI,
            provider
        );

    }


    // Verify the deployed NFT contract

    async function verifyDeployment() {

        const nft = await getContract();

        const provider = nft.runner;

        const bytecode =
            await provider.getCode(NFT_ADDRESS);

        if (bytecode === "0x") {

            throw new Error("NFT contract not found");

        }

        const [
            name,
            symbol,
            escrowAddress,
            total
        ] = await Promise.all([

            nft.name(),
            nft.symbol(),
            nft.escrow(),
            nft.totalCertificates()

        ]);

        const escrowMatches =
            escrowAddress.toLowerCase() ===
            ESCROW_ADDRESS.toLowerCase();

        if (!escrowMatches) {

            throw new Error("Escrow address mismatch");

        }

        return {

            Network: "Sepolia",

            Contract: NFT_ADDRESS,

            Name: name,

            Symbol: symbol,

            Escrow: escrowAddress,

            EscrowVerified: escrowMatches,

            TotalCertificates: total.toString()

        };

    }


    // Make certificate functions available to the app

    window.remitCertificates = Object.freeze({

        address: NFT_ADDRESS,

        abi: NFT_ABI,

        getContract,

        verifyDeployment

    });

    console.log("NFT certificate module ready");

})();


// ==========================================
// Certificate eligibility and interface
// ==========================================

(() => {

    const ui = {

        form: document.getElementById("certificateForm"),
        id: document.getElementById("certificateTransferId"),
        verify: document.getElementById("verifyCertificateButton"),
        status: document.getElementById("certificateStatus"),
        total: document.getElementById("certificateTotalCount"),
        details: document.getElementById("certificateDetails"),
        eligibility: document.getElementById("certificateEligibilityStatus"),
        recipient: document.getElementById("certificateRecipientAddress"),
        amount: document.getElementById("certificateTokenAmount"),
        mint: document.getElementById("mintCertificateButton"),
        display: document.getElementById("certificateDisplay")

    };


    let verifiedCertificate = null;
    let verificationBusy = false;
    let verificationVersion = 0;


    // Display status messages

    function showStatus(message, type = "") {

        ui.status.textContent = message;

        ui.status.className = type
            ? `status-${type}`
            : "";

    }


    // Reset certificate eligibility

    function resetCertificate() {

        verificationVersion++;

        verifiedCertificate = null;

        ui.details.hidden = true;
        ui.display.hidden = true;
        ui.mint.disabled = true;

        showStatus("");

    }


    // Retrieve live certificate statistics

    
async function refreshCertificateCount() {

    // Handle visitors without MetaMask

    if (!metamask) {

        ui.total.textContent = "--";

        return;

    }

    try {

        const nft =
            await window.remitCertificates.getContract();

        const total =
            await nft.totalCertificates();

        ui.total.textContent = total.toString();

    } catch (error) {

        ui.total.textContent = "--";

        console.error(
            "Certificate count error:",
            error
        );

    }

}



    // Verify eligibility directly from Sepolia

    async function verifyCertificate(event) {

        event.preventDefault();

        if (verificationBusy) return;

        resetCertificate();

        const version = verificationVersion;

        verificationBusy = true;
        ui.verify.disabled = true;
        ui.id.disabled = true;

        showStatus("Checking blockchain eligibility...");

        try {

            if (!metamask) {

                throw new Error(
                    "MetaMask is unavailable."
                );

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

                throw new Error(
                    "Connect your test wallet to Sepolia."
                );

            }

            const account =
                ethers.getAddress(accounts[0]);

            const rawId = ui.id.value.trim();

            if (!/^[1-9]\d*$/.test(rawId)) {

                throw new Error(
                    "Enter a valid remittance ID."
                );

            }

            const id = BigInt(rawId);

            const provider =
                new ethers.BrowserProvider(metamask);

            const escrow = new ethers.Contract(
                ESCROW_ADDRESS,
                ESCROW_ABI,
                provider
            );

            const nft =
                await window.remitCertificates.getContract();

            const total =
                await escrow.getRemittanceCount();

            if (id > total) {

                throw new Error(
                    "Remittance does not exist."
                );

            }

            const remittance =
                await escrow.getRemittance(id);

            if (
                remittance.recipient.toLowerCase() !==
                account.toLowerCase()
            ) {

                throw new Error(
                    "Only the remittance recipient can generate its certificate."
                );

            }

            if (Number(remittance.status) === 2) {

                throw new Error(
                    "Refunded remittances are not eligible."
                );

            }

            if (Number(remittance.status) !== 1) {

                throw new Error(
                    "The remittance must be successfully claimed first."
                );

            }

            const alreadyIssued =
                await nft.certificateExists(id);


            // Confirm wallet and network have not changed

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

                throw new Error(
                    "Wallet or network changed. Verify again."
                );

            }

            if (version !== verificationVersion) return;


            verifiedCertificate = {

                id,

                recipient: remittance.recipient,

                amount: remittance.amount,

                alreadyIssued

            };


            // Display verified information

            ui.details.hidden = false;

            ui.eligibility.textContent =
                alreadyIssued
                    ? "Already issued"
                    : "Eligible";

            ui.recipient.textContent =
                remittance.recipient;

            ui.amount.textContent =
                formatRPK(remittance.amount) + " RPK";


            // Minting will be connected in the next step

            ui.mint.disabled = alreadyIssued;

            showStatus(

                alreadyIssued

                    ? "A certificate already exists for this remittance."

                    : "Remittance verified. Eligible for an NFT certificate.",

                "success"

            );

            console.log(
                "Certificate eligibility verified:",
                id.toString()
            );

            if (alreadyIssued) {
                await displayCertificate(id, version);
        }

        } catch (error) {

            if (version !== verificationVersion) return;

            verifiedCertificate = null;

            ui.details.hidden = true;

            showStatus(error.message, "error");

            console.error(
                "Certificate verification error:",
                error
            );

        } finally {

            verificationBusy = false;

            ui.verify.disabled = false;
            ui.id.disabled = false;

        }

    }


// ==========================================
// NFT certificate generation and display
// ==========================================

const certificateImage =
    document.getElementById("certificateImage");

const certificateMetadata =
    document.getElementById("certificateMetadata");

const certificateExplorerLink =
    document.getElementById("certificateExplorerLink");


// Add a certificate information row

function addCertificateRow(label, value) {

    const row = document.createElement("div");

    row.className = "summary-row";

    const name = document.createElement("span");
    name.textContent = label;

    const content = document.createElement("strong");
    content.textContent = value;

    row.append(name, content);

    certificateMetadata.appendChild(row);

}


// Retrieve NFT artwork and metadata from Sepolia

async function displayCertificate(id, version) {

    const nft =
        await window.remitCertificates.getContract();

    const [uri, owner] = await Promise.all([

        nft.tokenURI(id),

        nft.ownerOf(id)

    ]);

    if (version !== verificationVersion) return;

    if (
        !verifiedCertificate ||
        owner.toLowerCase() !==
            verifiedCertificate.recipient.toLowerCase()
    ) {

        throw new Error("Certificate ownership mismatch.");

    }

    const prefix =
        "data:application/json;base64,";

    if (!uri.startsWith(prefix)) {

        throw new Error("Invalid certificate metadata.");

    }

    const metadata = JSON.parse(
        atob(uri.slice(prefix.length))
    );

    if (
        typeof metadata.image !== "string" ||
        !metadata.image.startsWith(
            "data:image/svg+xml;base64,"
        )
    ) {

        throw new Error("Invalid certificate artwork.");

    }

    certificateImage.src = metadata.image;

    certificateMetadata.replaceChildren();

    addCertificateRow(
        "Certificate",
        metadata.name
    );

    addCertificateRow(
        "Token ID",
        "#" + id.toString()
    );

    addCertificateRow(
        "Certificate owner",
        owner
    );

    addCertificateRow(
        "Claimed test tokens",
        formatRPK(verifiedCertificate.amount) + " RPK"
    );

    addCertificateRow(
        "Network",
        "Sepolia"
    );

    addCertificateRow(
        "Transferability",
        "Non-transferable"
    );

    addCertificateRow(
        "Storage",
        "On-chain"
    );

    addCertificateRow(
        "Status",
        "Issued"
    );

    certificateExplorerLink.href =
        "https://sepolia.etherscan.io/nft/" +
        window.remitCertificates.address +
        "/" + id.toString();

    ui.display.hidden = false;

    ui.mint.disabled = true;

}


// Mint a certificate on the educational testnet

async function mintCertificate() {

    if (
        verificationBusy ||
        !verifiedCertificate ||
        verifiedCertificate.alreadyIssued
    ) return;

    const transfer = verifiedCertificate;

    const version = verificationVersion;

    verificationBusy = true;

    ui.mint.disabled = true;
    ui.verify.disabled = true;
    ui.id.disabled = true;

    try {

        showStatus("Checking certificate requirements...");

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
            BigInt(chainId) !== 11155111n
        ) {

            throw new Error(
                "Wallet or network changed. Verify again."
            );

        }

        const nft =
            await window.remitCertificates.getContract();

        if (await nft.certificateExists(transfer.id)) {

            if (version !== verificationVersion) return;

            transfer.alreadyIssued = true;

            ui.eligibility.textContent = "Already issued";

            await displayCertificate(
                transfer.id,
                version
            );

            showStatus(
                "Existing certificate retrieved.",
                "success"
            );

            return;

        }

        const provider =
            new ethers.BrowserProvider(metamask);

        const signer =
            await provider.getSigner(transfer.recipient);

        if (
            (await provider.getNetwork()).chainId !==
                11155111n ||
            version !== verificationVersion
        ) {

            throw new Error("Sepolia wallet required.");

        }

        const writableNFT = new ethers.Contract(

            window.remitCertificates.address,

            window.remitCertificates.abi,

            signer

        );

        showStatus(
            "Waiting for testnet wallet confirmation..."
        );

        const tx = await writableNFT.mintCertificate(
            transfer.id
        );

        if (version === verificationVersion) {

            showStatus(
                "Waiting for blockchain confirmation..."
            );

        }

        const receipt = await tx.wait();

        if (!receipt || receipt.status !== 1) {

            throw new Error(
                "Certificate transaction failed."
            );

        }

        await refreshCertificateCount();

        if (version !== verificationVersion) return;

        transfer.alreadyIssued = true;

        ui.eligibility.textContent = "Issued";

        await displayCertificate(
            transfer.id,
            version
        );

        if (version !== verificationVersion) return;

        showStatus(
            "NFT certificate generated successfully.",
            "success"
        );

        console.log(
            "Certificate transaction:",
            tx.hash
        );

    } catch (error) {

        console.error(
            "Certificate generation error:",
            error
        );

        if (version === verificationVersion) {

            showStatus(
                "Certificate operation incomplete. Verify the remittance again.",
                "error"
            );

        }

    } finally {

        verificationBusy = false;

        ui.verify.disabled = false;
        ui.id.disabled = false;

        ui.mint.disabled = true;

    }

}


// Connect the certificate generation button

ui.mint.addEventListener(
    "click",
    mintCertificate
);


    // Register interface events

    ui.form.addEventListener(
        "submit",
        verifyCertificate
    );

    ui.id.addEventListener(
        "input",
        resetCertificate
    );

    if (metamask) {

        metamask.on(
            "accountsChanged",
            resetCertificate
        );

        metamask.on(
            "chainChanged",
            () => {

                resetCertificate();

                refreshCertificateCount();

            }
        );

        metamask.on(
            "disconnect",
            () => {

                resetCertificate();

                ui.total.textContent = "--";

            }
        );

    }


    // Initialize certificate interface

    ui.verify.disabled = false;

    refreshCertificateCount();

    console.log(
        "Certificate eligibility module ready"
    );

})();


// ==========================================
// English and Urdu certificate translations
// ==========================================

(() => {

    const translations = {

        certificateTitle: [
            "Digital transaction certificates",
            "ڈیجیٹل ترسیلات زر کے سرٹیفکیٹس"
        ],

        certificateDescription: [
            "Generate and verify permanent blockchain certificates for completed remittances.",
            "مکمل شدہ ترسیلات زر کے مستقل بلاک چین سرٹیفکیٹس بنائیں اور ان کی تصدیق کریں۔"
        ],

        certificateNotice: [
            "Educational Sepolia certificates only. These certificates are non-transferable and do not represent real financial payments.",
            "صرف تعلیمی مقاصد کے لیے سیپولیا سرٹیفکیٹس۔ یہ ناقابل منتقلی ہیں اور حقیقی مالی ادائیگیوں کی نمائندگی نہیں کرتے۔"
        ],

        certificateNetwork: [
            "Blockchain network",
            "بلاک چین نیٹ ورک"
        ],

        certificateStandard: [
            "Certificate standard",
            "سرٹیفکیٹ کا معیار"
        ],

        certificateTotal: [
            "Total certificates issued",
            "جاری کردہ سرٹیفکیٹس کی تعداد"
        ],

        certificateTransferLabel: [
            "Remittance ID",
            "ترسیل نمبر"
        ],

        verifyCertificate: [
            "Check certificate eligibility",
            "سرٹیفکیٹ کی اہلیت چیک کریں"
        ],

        certificateEligibility: [
            "Eligibility",
            "اہلیت"
        ],

        certificateRecipient: [
            "Recipient wallet",
            "وصول کنندہ کا والٹ"
        ],

        certificateAmount: [
            "Claimed test tokens",
            "وصول شدہ آزمائشی ٹوکن"
        ],

        mintCertificate: [
            "Generate NFT certificate",
            "این ایف ٹی سرٹیفکیٹ بنائیں"
        ],

        certificateYourNFT: [
            "Transaction certificate",
            "ترسیل کا سرٹیفکیٹ"
        ],

        certificateViewBlockchain: [
            "View on blockchain",
            "بلاک چین پر دیکھیں"
        ]

    };


    // Register static translations

    for (const [key, values] of Object.entries(translations)) {

        englishTranslations[key] = values[0];
        urduTranslations[key] = values[1];

    }


    // Dynamic status and metadata translations

    const dynamicTranslations = {

        "Eligible": "اہل",

        "Already issued": "پہلے سے جاری شدہ",

        "Issued": "جاری شدہ",

        "Certificate": "سرٹیفکیٹ",

        "Token ID": "ٹوکن نمبر",

        "Certificate owner": "سرٹیفکیٹ کا مالک",

        "Claimed test tokens": "وصول شدہ آزمائشی ٹوکن",

        "Network": "نیٹ ورک",

        "Transferability": "منتقلی کی صلاحیت",

        "Non-transferable": "ناقابل منتقلی",

        "Storage": "ذخیرہ",

        "On-chain": "بلاک چین پر محفوظ",

        "Status": "حیثیت",

        "Checking blockchain eligibility...":
            "بلاک چین پر اہلیت کی جانچ ہو رہی ہے۔۔۔",

        "Remittance verified. Eligible for an NFT certificate.":
            "ترسیل کی تصدیق ہو گئی۔ این ایف ٹی سرٹیفکیٹ کے لیے اہل ہے۔",

        "A certificate already exists for this remittance.":
            "اس ترسیل کا سرٹیفکیٹ پہلے سے موجود ہے۔",

        "Existing certificate retrieved.":
            "موجودہ سرٹیفکیٹ حاصل کر لیا گیا۔",

        "NFT certificate generated successfully.":
            "این ایف ٹی سرٹیفکیٹ کامیابی سے جاری ہو گیا۔",

        "Checking certificate requirements...":
            "سرٹیفکیٹ کی شرائط چیک کی جا رہی ہیں۔۔۔",

        "Waiting for testnet wallet confirmation...":
            "آزمائشی والٹ کی تصدیق کا انتظار ہے۔۔۔",

        "Waiting for blockchain confirmation...":
            "بلاک چین کی تصدیق کا انتظار ہے۔۔۔",

        "Connect your test wallet to Sepolia.":
            "اپنے آزمائشی والٹ کو سیپولیا سے منسلک کریں۔",

        "Enter a valid remittance ID.":
            "درست ترسیل نمبر درج کریں۔",

        "Remittance does not exist.":
            "یہ ترسیل موجود نہیں ہے۔",

        "Only the remittance recipient can generate its certificate.":
            "صرف وصول کنندہ اس ترسیل کا سرٹیفکیٹ بنا سکتا ہے۔",

        "Refunded remittances are not eligible.":
            "واپس کی گئی ترسیلات اہل نہیں ہیں۔",

        "The remittance must be successfully claimed first.":
            "پہلے ترسیل کی کامیاب وصولی ضروری ہے۔",

        "Wallet or network changed. Verify again.":
            "والٹ یا نیٹ ورک تبدیل ہو گیا ہے۔ دوبارہ تصدیق کریں۔",

        "Certificate operation incomplete. Verify the remittance again.":
            "سرٹیفکیٹ کا عمل نامکمل ہے۔ ترسیل کی دوبارہ تصدیق کریں۔",

        "MetaMask is unavailable.":
            "میٹا ماسک دستیاب نہیں ہے۔",

        "Certificate ownership mismatch.":
            "سرٹیفکیٹ کی ملکیت مطابقت نہیں رکھتی۔",

        "Invalid certificate metadata.":
            "سرٹیفکیٹ کی معلومات درست نہیں ہیں۔",

        "Invalid certificate artwork.":
            "سرٹیفکیٹ کی تصویر درست نہیں ہے۔"

    };


    const reverseTranslations = Object.fromEntries(
        Object.entries(dynamicTranslations)
            .map(([en, ur]) => [ur, en])
    );


    function updateCertificateLanguage() {

        const isUrdu =
            window.remitI18n.language === "ur";

        // Static interface

        document.querySelectorAll(
            "#certificates [data-i18n]"
        ).forEach(element => {

            const values =
                translations[element.dataset.i18n];

            if (!values) return;

            const desired = values[isUrdu ? 1 : 0];

            if (element.textContent !== desired) {

                element.textContent = desired;

            }

        });


        // Dynamic interface

        document.querySelectorAll(

            "#certificateStatus, " +
            "#certificateEligibilityStatus, " +
            "#certificateMetadata .summary-row span, " +
            "#certificateMetadata .summary-row strong"

        ).forEach(element => {

            const current = element.textContent.trim();

            const english =
                reverseTranslations[current] || current;

            const desired = isUrdu

                ? dynamicTranslations[english] || english

                : english;

            if (element.textContent !== desired) {

                element.textContent = desired;

            }

        });

    }


    // Translate newly generated blockchain information

    const observer = new MutationObserver(
        updateCertificateLanguage
    );

    observer.observe(
        document.getElementById("certificates"),
        {
            childList: true,
            subtree: true,
            characterData: true
        }
    );


    document.addEventListener(
        "remit:languagechange",
        updateCertificateLanguage
    );

    updateCertificateLanguage();

    console.log(
        "Certificate translations ready"
    );

})();
