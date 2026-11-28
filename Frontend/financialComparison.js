
// RemitChain Pakistan
// Real financial comparison engine

(() => {

    const ui = {
        form: document.getElementById("realComparisonForm"),
        amount: document.getElementById("quoteAmount"),
        rate: document.getElementById("liveExchangeRate"),
        timestamp: document.getElementById("exchangeRateTimestamp"),
        button: document.getElementById("fetchQuotesButton"),
        status: document.getElementById("quoteStatus"),
        results: document.getElementById("wiseQuoteResults")
    };

    let activeQuote = null;
    let referenceRate = null;
    let loading = false;

    // Currency formatting

    function money(value, currency) {

        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: currency,
            currencyDisplay: "code",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(value);

    }

    function formatDate(value) {

        return new Date(value).toLocaleString("en-PK", {
            timeZone: "Asia/Karachi"
        }) + " (PKT)";

    }

    function showStatus(message, type = "") {

        ui.status.textContent = message;

        ui.status.className =
            type ? `status-${type}` : "";

    }

    // Retrieve the actual reference exchange rate

    async function loadReferenceRate() {

        referenceRate = await remitRates.getUsdPkrRate();

        ui.rate.textContent =
            `1 USD = ${referenceRate.rate.toFixed(4)} PKR`;

        ui.timestamp.textContent =
            "Reference rate updated: " +
            formatDate(referenceRate.lastUpdate);

        return referenceRate;

    }

    // Create financial summary rows safely

    function addRow(container, label, value) {

        const row = document.createElement("div");
        row.className = "summary-row";

        const name = document.createElement("span");
        name.textContent = label;

        const amount = document.createElement("strong");
        amount.textContent = value;

        row.append(name, amount);
        container.appendChild(row);

    }

    // Readable payment method names

    function paymentLabel(method) {

        const names = {
            BANK_TRANSFER: "Bank transfer",
            DEBIT: "Debit card",
            CREDIT: "Credit card",
            CARD: "Card",
            VISA_CREDIT: "Visa credit card",
            MC_CREDIT: "Mastercard credit card",
            VISA_DEBIT_OR_PREPAID: "Visa debit or prepaid",
            MC_DEBIT_OR_PREPAID: "Mastercard debit or prepaid",
            INTERNATIONAL_CREDIT: "International credit card",
            INTERNATIONAL_DEBIT: "International debit card"
        };

        return names[method] ??
            String(method).replace(/_/g, " ");

    }

    // Financial calculation

    function calculateCosts(option, quote, reference) {

        const budget = option.sourceAmount;
        const payout = option.recipientAmount;
        const fee = option.totalFee;

        // Reference value without transfer costs

        const referenceValue =
            budget * reference.rate;

        // Quoted exchange rate difference

        const fxMarkup =
            (
                (reference.rate - quote.exchangeRate) /
                reference.rate
            ) * 100;

        // Effective total cost in USD

        const effectiveCost =
            budget - (payout / reference.rate);

        const effectivePercentage =
            (effectiveCost / budget) * 100;

        // Difference attributable to FX and rounding

        const exchangeDifference =
            effectiveCost - fee;

        return {
            referenceValue,
            fxMarkup,
            effectiveCost,
            effectivePercentage,
            exchangeDifference
        };

    }

    // Render real provider pricing

    function renderWiseQuote(quote, reference) {

        ui.results.replaceChildren();
        ui.results.classList.remove("empty-state");

        const methodLabel = document.createElement("label");

        methodLabel.textContent = "Payment method";
        methodLabel.htmlFor = "wisePaymentMethod";

        const selector = document.createElement("select");
        selector.id = "wisePaymentMethod";

        quote.paymentOptions.forEach((option, index) => {

            const item = document.createElement("option");

            item.value = String(index);

            item.textContent =
                paymentLabel(option.paymentMethod) +
                " — " +
                money(option.totalFee, "USD");

            selector.appendChild(item);

        });

        const details = document.createElement("div");
        details.className = "transfer-summary";

        const metadata = document.createElement("small");

        metadata.textContent =
            "Indicative Wise quote. Expires: " +
            formatDate(quote.expiresAt);

        ui.results.append(
            methodLabel,
            selector,
            details,
            metadata
        );

        function renderDetails() {

            if (Date.parse(quote.expiresAt) <= Date.now()) {
                clearQuote("Quote expired. Retrieve a new quote.");
                return;
            }

            const option =
                quote.paymentOptions[Number(selector.value)];

            const costs = calculateCosts(
                option,
                quote,
                reference
            );

            window.remitCostChart.setWise({
        amount: option.sourceAmount,
    fee: option.totalFee
});

            details.replaceChildren();

            addRow(
                details,
                "Transfer budget",
                money(option.sourceAmount, "USD")
            );

            addRow(
                details,
                "Wise service fee",
                Number.isFinite(option.providerFee)
                    ? money(option.providerFee, "USD")
                    : "Unavailable"
            );

            addRow(
                details,
                "Payment processing fee",
                Number.isFinite(option.paymentFee)
                    ? money(option.paymentFee, "USD")
                    : "Unavailable"
            );

            addRow(
                details,
                "Total quoted fees",
                money(option.totalFee, "USD")
            );

            addRow(
                details,
                "Wise exchange rate",
                quote.exchangeRate.toFixed(4) + " PKR/USD"
            );

            addRow(
                details,
                "FX markup vs reference",
                costs.fxMarkup.toFixed(4) + "%"
            );

            addRow(
                details,
                "FX and rounding difference",
                money(costs.exchangeDifference, "USD")
            );

            addRow(
                details,
                "Effective total transfer cost",
                money(costs.effectiveCost, "USD")
            );

            addRow(
                details,
                "Effective cost percentage",
                costs.effectivePercentage.toFixed(2) + "%"
            );

            addRow(
                details,
                "Recipient receives",
                money(option.recipientAmount, "PKR")
            );

            addRow(
                details,
                "Estimated delivery",
                option.delivery ?? "Unavailable"
            );

            const note = document.createElement("small");

            note.textContent =
                "The effective cost uses a daily reference rate. " +
                "Rate differences may reflect different update times, " +
                "not necessarily a provider-imposed markup.";

            details.appendChild(note);

        }

        selector.addEventListener("change", renderDetails);

        renderDetails();

    }

    // Clear stale or unavailable results

    function clearQuote(message) {

        window.remitCostChart.setWise(null);

        activeQuote = null;

        ui.results.replaceChildren();
        ui.results.classList.add("empty-state");
        ui.results.textContent = message;

    }

    // Retrieve pricing when requested by the user

    async function compareCosts(event) {

        event.preventDefault();

        if (loading) {
            return;
        }

        const amount = Number(ui.amount.value);

        if (
            !Number.isFinite(amount) ||
            amount < 1 ||
            amount > 100000
        ) {

            showStatus(
                "Enter a valid transfer budget.",
                "error"
            );

            return;

        }

        loading = true;
        ui.button.disabled = true;
        ui.amount.disabled = true;

        clearQuote("Retrieving current provider pricing...");

        showStatus("Retrieving financial data...");

        try {

            const reference = await loadReferenceRate();

            const quote = await remitQuotes.getWiseQuote(amount);

            if (Date.parse(quote.expiresAt) <= Date.now()) {

                throw new Error("Quote expired");

            }

            quote.paymentOptions = quote.paymentOptions.filter(
                option =>
                    Number.isFinite(option.sourceAmount) &&
                    Math.abs(option.sourceAmount - amount) < 0.005 &&
                    Number.isFinite(option.recipientAmount) &&
                    option.recipientAmount >= 0 &&
                    Number.isFinite(option.totalFee) &&
                    option.totalFee >= 0
            );

            if (!quote.paymentOptions.length) {

                throw new Error("No matching payment options");

            }

            activeQuote = quote;

            renderWiseQuote(quote, reference);

            showStatus(
                "Provider pricing retrieved successfully.",
                "success"
            );

        } catch (error) {

            console.error("Financial comparison error:", error);

            clearQuote("Current provider pricing unavailable.");

            showStatus(
                "Unable to retrieve current pricing. Please try again.",
                "error"
            );

        } finally {

            loading = false;

            ui.button.disabled = false;
            ui.amount.disabled = false;

        }

    }

    ui.form.addEventListener("submit", compareCosts);

    // Clear previous pricing if the amount changes

    ui.amount.addEventListener("input", () => {

        clearQuote("Retrieve a quote for the updated amount.");
        showStatus("");

    });

    // Monitor quote expiry without additional API requests

    setInterval(() => {

        if (
            activeQuote &&
            Date.parse(activeQuote.expiresAt) <= Date.now()
        ) {

            clearQuote("Quote expired. Retrieve a new quote.");

            showStatus("Provider quote expired.", "warning");

        }

    }, 1000);

    // Initialize the page

    loadReferenceRate()

        .catch(error => {

            console.error("Reference rate error:", error);

            ui.rate.textContent = "Unavailable";

        })

        .finally(() => {

            ui.button.disabled = false;

        });

})();
