
// RemitChain Pakistan
// Real exchange rate integration

const remitRates = (() => {

    const API_URL =
        "https://open.er-api.com/v6/latest/USD";

    let cachedRate = null;

    async function getUsdPkrRate() {

        // Reuse data until the next scheduled update

        if (
            cachedRate &&
            Date.now() < cachedRate.nextUpdate
        ) {
            return cachedRate;
        }

        const response = await fetch(API_URL, {
            signal: AbortSignal.timeout(10000)
        });

        if (!response.ok) {
            throw new Error(
                "Exchange rate API unavailable"
            );
        }

        const data = await response.json();

        if (
            data.result !== "success" ||
            data.base_code !== "USD"
        ) {
            throw new Error(
                "Invalid exchange rate response"
            );
        }

        const rate = Number(data.rates?.PKR);

        if (!Number.isFinite(rate) || rate <= 0) {
            throw new Error(
                "Valid PKR exchange rate unavailable"
            );
        }

        const lastUpdate =
            Number(data.time_last_update_unix) * 1000;

        const nextUpdate =
            Number(data.time_next_update_unix) * 1000;

        if (
            !Number.isFinite(lastUpdate) ||
            !Number.isFinite(nextUpdate) ||
            nextUpdate <= lastUpdate
        ) {
            throw new Error("Invalid update timestamps");
        }

        cachedRate = {
            baseCurrency: "USD",
            targetCurrency: "PKR",
            rate: rate,
            source: "ExchangeRate-API",
            sourceURL: "https://www.exchangerate-api.com",
            lastUpdate: lastUpdate,
            nextUpdate: nextUpdate,
            retrievedAt: Date.now(),
            frequency: "Daily"
        };

        return cachedRate;

    }

    return {
        getUsdPkrRate
    };

})();


// Temporary integration test

remitRates.getUsdPkrRate()
    .then(data => {

        console.log("Exchange rate API connected");

        console.log(
            "1 USD =", data.rate, "PKR"
        );

        console.log(
            "Last updated:",
            new Date(data.lastUpdate).toLocaleString()
        );

        console.log(
            "Next update:",
            new Date(data.nextUpdate).toLocaleString()
        );

        console.log("Source:", data.source);

    })
    .catch(error => {

        console.error(
            "Exchange rate integration failed:",
            error
        );

    });
