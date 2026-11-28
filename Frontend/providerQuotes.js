
// RemitChain Pakistan
// Real remittance provider pricing

const remitQuotes = (() => {

    const WISE_API =
        "/api/wise/quote";

    const CACHE_DURATION = 60000;

    let cachedQuote = null;

    const pendingRequests = new Map();


    // Retrieve actual pricing from backend

    async function fetchWiseQuote(amount) {

        const response = await fetch(WISE_API, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                amount: amount
            }),

            signal: AbortSignal.timeout(40000)

        });

        if (!response.ok) {

            throw new Error(
                `Wise API error: ${response.status}`
            );

        }

        const data = await response.json();

        if (
            !Array.isArray(data.paymentOptions) ||
            !Number.isFinite(data.rate) ||
            data.rate <= 0
        ) {

            throw new Error("Invalid Wise API response");

        }

        const expiresAt =
            Date.parse(data.expirationTime);

        if (
            !Number.isFinite(expiresAt) ||
            expiresAt <= Date.now()
        ) {

            throw new Error("Wise quote has expired");

        }


        // Exclude unavailable payment methods

        const paymentOptions = data.paymentOptions

            .filter(option =>
                option.disabled === false &&
                option.payOut === "BANK_TRANSFER" &&
                option.sourceCurrency === "USD" &&
                option.targetCurrency === "PKR" &&
                Number.isFinite(option.fee?.total) &&
                Number.isFinite(option.targetAmount)
            )

            .map(option => ({

                paymentMethod: option.payIn,

                payoutMethod: option.payOut,

                sourceAmount: option.sourceAmount,

                recipientAmount: option.targetAmount,

                totalFee: option.fee.total,

                providerFee: option.fee.transferwise,

                paymentFee: option.fee.payIn,

                delivery: option.formattedEstimatedDelivery

            }));

        if (paymentOptions.length === 0) {

            throw new Error(
                "No available payment methods"
            );

        }

        const quote = {

            provider: "Wise",

            exchangeRate: data.rate,

            createdAt: data.createdTime,

            expiresAt: data.expirationTime,

            retrievedAt: new Date().toISOString(),

            guaranteed: data.guaranteedTargetAmount,

            paymentOptions

        };

        cachedQuote = {

            amount: amount,

            quote: quote,

            validUntil: Math.min(
                Date.now() + CACHE_DURATION,
                expiresAt
            )

        };

        return quote;

    }


    // Controlled quote retrieval

    async function getWiseQuote(amount) {

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            amount > 100000
        ) {

            throw new Error("Invalid transfer amount");

        }


        // Reuse an unexpired cached quote

        if (
            cachedQuote &&
            cachedQuote.amount === amount &&
            Date.now() < cachedQuote.validUntil
        ) {

            console.log("Using cached Wise quote");

            return cachedQuote.quote;

        }


        // Prevent duplicate simultaneous requests

        if (pendingRequests.has(amount)) {

            console.log("Reusing pending Wise request");

            return pendingRequests.get(amount);

        }

        const request = fetchWiseQuote(amount);

        pendingRequests.set(amount, request);

        try {

            return await request;

        } finally {

            pendingRequests.delete(amount);

        }

    }

    return {

        getWiseQuote

    };

})();


// No automatic API requests on page load.

console.log("Wise pricing module ready");
