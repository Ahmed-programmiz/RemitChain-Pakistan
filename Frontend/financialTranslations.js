
// RemitChain Pakistan
// Dynamic financial dashboard translations

(() => {

    const section = document.getElementById("compare");

    if (!section) return;

    const labels = {

        // Wise financial results

        "Payment method": "ادائیگی کا طریقہ",
        "Transfer budget": "رقم بھیجنے کا بجٹ",
        "Wise service fee": "Wise کی سروس فیس",
        "Payment processing fee": "ادائیگی کی پروسیسنگ فیس",
        "Total quoted fees": "بتائی گئی کل فیس",
        "Wise exchange rate": "Wise کی شرح مبادلہ",
        "FX markup vs reference": "حوالہ جاتی شرح سے فرق",
        "Exchange rate difference": "شرح مبادلہ میں فرق",
        "FX and rounding difference": "شرح مبادلہ اور راؤنڈنگ کا فرق",
        "Effective total transfer cost": "منتقلی کی مؤثر کل لاگت",
        "Effective cost percentage": "مؤثر لاگت کا فیصد",
        "Recipient receives": "وصول کنندہ کو ملنے والی رقم",
        "Estimated delivery": "رقم پہنچنے کا متوقع وقت",
        "Unavailable": "دستیاب نہیں",

        // Payment methods

        "Bank transfer": "بینک ٹرانسفر",
        "Debit card": "ڈیبٹ کارڈ",
        "Credit card": "کریڈٹ کارڈ",
        "Card": "کارڈ",
        "Visa credit card": "ویزا کریڈٹ کارڈ",
        "Mastercard credit card": "ماسٹر کارڈ کریڈٹ کارڈ",
        "Visa debit or prepaid": "ویزا ڈیبٹ یا پری پیڈ کارڈ",
        "Mastercard debit or prepaid": "ماسٹر کارڈ ڈیبٹ یا پری پیڈ کارڈ",
        "International credit card": "بین الاقوامی کریڈٹ کارڈ",
        "International debit card": "بین الاقوامی ڈیبٹ کارڈ",

        "VISA BUSINESS CREDIT": "ویزا بزنس کریڈٹ کارڈ",
        "VISA BUSINESS DEBIT": "ویزا بزنس ڈیبٹ کارڈ",
        "MC BUSINESS CREDIT": "ماسٹر کارڈ بزنس کریڈٹ",
        "MC BUSINESS DEBIT": "ماسٹر کارڈ بزنس ڈیبٹ",
        "INT CREDIT WITH EUROPEAN CARD": "یورپی کریڈٹ کارڈ",
        "INT DEBIT WITH EUROPEAN CARD": "یورپی ڈیبٹ کارڈ",

        // Financial notifications

        "Retrieve a quote to view available payment methods.":
            "ادائیگی کے دستیاب طریقے دیکھنے کے لیے قیمت معلوم کریں۔",

        "Retrieving current provider pricing...":
            "تازہ ترین فیس حاصل کی جا رہی ہے...",

        "Retrieving financial data...":
            "مالیاتی معلومات حاصل کی جا رہی ہیں...",

        "Provider pricing retrieved successfully.":
            "فیس کی معلومات کامیابی سے حاصل ہو گئیں۔",

        "Enter a valid transfer budget.":
            "درست رقم درج کریں۔",

        "Current provider pricing unavailable.":
            "موجودہ فیس کی معلومات دستیاب نہیں۔",

        "Unable to retrieve current pricing. Please try again.":
            "تازہ ترین فیس حاصل نہیں ہو سکی۔ دوبارہ کوشش کریں۔",

        "Retrieve a quote for the updated amount.":
            "نئی رقم کے لیے فیس دوبارہ معلوم کریں۔",

        "Quote expired. Retrieve a new quote.":
            "قیمت کی مدت ختم ہو گئی ہے۔ نئی قیمت معلوم کریں۔",

        "Provider quote expired.":
            "فراہم کردہ قیمت کی مدت ختم ہو گئی ہے۔",

        "The effective cost uses a daily reference rate. Rate differences may reflect different update times, not necessarily a provider-imposed markup.":
            "مؤثر لاگت روزانہ کی حوالہ جاتی شرح پر مبنی ہے۔ شرح میں فرق مختلف اوقات میں اپ ڈیٹ ہونے کی وجہ سے بھی ہو سکتا ہے، ضروری نہیں کہ یہ اضافی چارج ہو۔",

        // Blockchain verification

        "Retrieving verified blockchain receipts...":
            "بلاک چین کی تصدیق شدہ رسیدیں حاصل کی جا رہی ہیں...",

        "Claim transaction fee (routed)":
            "ٹوکن وصولی کی فیس (بالواسطہ لین دین)",

        "Recipient claim gas":
            "ٹوکن وصول کرنے کی نیٹ ورک فیس",

        "Unable to verify transaction receipts. Check your Sepolia connection and reopen the comparison page.":
            "لین دین کی رسیدوں کی تصدیق نہیں ہو سکی۔ Sepolia کنکشن چیک کریں اور موازنہ کا صفحہ دوبارہ کھولیں۔",

        "View token approval transaction":
            "ٹوکن کی اجازت کا لین دین دیکھیں",

        "View remittance creation transaction":
            "ترسیل بنانے کا لین دین دیکھیں",

        "View recipient claim transaction":
            "ٹوکن وصول کرنے کا لین دین دیکھیں",

        // Ethereum market data

        "Ethereum mainnet cost estimate":
            "Ethereum مین نیٹ کی تخمینی لاگت",

        "Measured gas workload":
            "استعمال شدہ گیس یونٹس",

        "Current mainnet gas price":
            "مین نیٹ کی موجودہ گیس قیمت",

        "ETH reference price":
            "ETH کی حوالہ جاتی قیمت",

        "Estimated network expenditure":
            "نیٹ ورک کا تخمینی خرچ",

        "Estimated network cost (USD)":
            "نیٹ ورک کی تخمینی لاگت (ڈالر)",

        "Refresh network prices":
            "نیٹ ورک کی قیمتیں تازہ کریں",

        "Retrieving current network prices...":
            "نیٹ ورک کی موجودہ قیمتیں حاصل کی جا رہی ہیں...",

        "Market data retrieved successfully.":
            "مارکیٹ کی معلومات کامیابی سے حاصل ہو گئیں۔",

        "Prices may have changed. Refresh the estimate.":
            "قیمتیں تبدیل ہو سکتی ہیں۔ تخمینہ دوبارہ حاصل کریں۔",

        "Current market data unavailable. Please retry.":
            "مارکیٹ کی موجودہ معلومات دستیاب نہیں۔ دوبارہ کوشش کریں۔",

        "Gas data: PublicNode. ETH price: Coinbase.":
            "گیس کی معلومات: PublicNode۔ ETH کی قیمت: Coinbase۔",

        "Network cost projection only. Currency conversion, liquidity, compliance and local payout costs are excluded. The measured workload includes a routed claim.":
            "یہ صرف نیٹ ورک کی تخمینی لاگت ہے۔ کرنسی کی تبدیلی، لیکویڈیٹی، قانونی تقاضوں اور مقامی ادائیگی کے اخراجات شامل نہیں۔ گیس کے تخمینے میں بالواسطہ وصولی کا لین دین بھی شامل ہے۔",

        // Financial comparison chart

        "Remittance cost analysis":
            "ترسیلات زر کی لاگت کا تجزیہ",

        "Compare provider fees with projected blockchain network costs.":
            "ترسیلات زر کی فیس کا بلاک چین کی تخمینی نیٹ ورک لاگت سے موازنہ کریں۔",

        "Wise quoted fees":
            "Wise کی بتائی گئی فیس",

        "RemitChain projected network cost":
            "RemitChain کی تخمینی نیٹ ورک لاگت",

        "Retrieve a current Wise quote and network cost estimate to display the chart.":
            "چارٹ دیکھنے کے لیے Wise کی موجودہ فیس اور نیٹ ورک کی تخمینی لاگت حاصل کریں۔",

        "Wise provides an indicative transfer quote. RemitChain's estimate covers blockchain network fees only. Complete settlement costs and actual savings have not yet been established.":
            "Wise رقم بھیجنے کی تخمینی قیمت فراہم کرتا ہے۔ RemitChain کے تخمینے میں صرف بلاک چین نیٹ ورک فیس شامل ہے۔ مکمل ادائیگی کی لاگت اور حقیقی بچت ابھی معلوم نہیں۔"

    };


    // Prevent static translations from overwriting
    // dynamically generated financial results.

    const wiseResults =
        document.getElementById("wiseQuoteResults");

    if (wiseResults) {

        wiseResults.removeAttribute("data-i18n");

        wiseResults.textContent =
            "Retrieve a quote to view available payment methods.";

    }

    const claimLabel = document
        .getElementById("measuredClaimGas")
        ?.closest(".summary-row")
        ?.querySelector("span");

    if (claimLabel) {

        claimLabel.removeAttribute("data-i18n");

        claimLabel.textContent = "Recipient claim gas";

    }


    // Preserve original English text

    const originalTexts = new WeakMap();


    function translateFinancialText(value) {

        const text = value.trim().replace(/\s+/g, " ");

        if (Object.hasOwn(labels, text)) {

            return labels[text];

        }

        // Translate dates without modifying their values

        const prefixes = {

            "Reference rate updated:":
                "حوالہ جاتی شرح کی تازہ کاری:",

            "Indicative Wise quote. Expires:":
                "Wise کی تخمینی قیمت۔ آخری وقت:",

            "Retrieved:":
                "معلومات حاصل کرنے کا وقت:",

            "Verified Sepolia receipts":
                "Sepolia کی تصدیق شدہ رسیدیں"

        };

        for (const [english, urdu] of Object.entries(prefixes)) {

            if (text.startsWith(english)) {

                return urdu + text.slice(english.length)
                    .replace("Transfer #", "ترسیل نمبر ")
                    .replace("total gas units", "کل گیس یونٹس")
                    .replace(
                        "The claim fee represents the full routed transaction fee and may include additional operations.",
                        "وصولی کی فیس میں مکمل بالواسطہ لین دین اور ممکنہ اضافی کارروائیوں کے اخراجات شامل ہیں۔"
                    );

            }

        }

        // Translate payment options while preserving fees

        const separator = " — ";

        if (text.includes(separator)) {

            const index = text.indexOf(separator);

            const method = text.slice(0, index);

            if (Object.hasOwn(labels, method)) {

                return labels[method] + text.slice(index);

            }

        }

        // Translate common delivery estimates

        const delivery = text.match(
            /^in\s+(\d+)\s+(second|minute|hour|day)s?$/i
        );

        if (delivery) {

            const units = {
                second: "سیکنڈ",
                minute: "منٹ",
                hour: "گھنٹے",
                day: "دن"
            };

            return delivery[1] + " " +
                units[delivery[2].toLowerCase()] +
                " میں";

        }

        if (text === "in seconds") {
            return "چند سیکنڈ میں";
        }

        if (text === "in minutes") {
            return "چند منٹ میں";
        }

        return value;

    }


    // Translate dynamically created text nodes

    function updateFinancialLanguage() {

        const isUrdu =
            window.remitI18n.language === "ur";

        const walker = document.createTreeWalker(
            section,
            NodeFilter.SHOW_TEXT
        );

        let node;

        while ((node = walker.nextNode())) {

            const parent = node.parentElement;

            if (
                !parent ||
                parent.closest(
                    "[data-i18n], script, style"
                ) ||
                !node.nodeValue.trim()
            ) {
                continue;
            }

            const current = node.nodeValue;

            let record = originalTexts.get(node);

            if (!record || record.rendered !== current) {

                record = {
                    english: current,
                    rendered: current
                };

                originalTexts.set(node, record);

            }

            const translated = isUrdu
                ? translateFinancialText(record.english)
                : record.english;

            record.rendered = translated;

            if (current !== translated) {

                node.nodeValue = translated;

            }

        }

    }


    // Update whenever the language changes

    document.addEventListener(
        "remit:languagechange",
        updateFinancialLanguage
    );


    // Translate new financial results automatically

    const observer = new MutationObserver(() => {

        updateFinancialLanguage();

    });

    observer.observe(section, {

        childList: true,
        subtree: true,
        characterData: true

    });

    updateFinancialLanguage();

    console.log(
        "Dynamic financial translations initialized"
    );

})();
