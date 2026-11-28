
import http from "node:http";
import path from "node:path";
import { readFile, realpath } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// ==========================================
// Server configuration
// ==========================================

const PORT = Number(process.env.PORT || 5501);

const HOST = process.env.PORT
    ? "0.0.0.0"
    : "127.0.0.1";

const FRONTEND_DIR = await realpath(
    fileURLToPath(
        new URL("../Frontend/", import.meta.url)
    )
);

const CACHE_DURATION = 60000;

let cachedQuote = null;
let pendingQuote = null;
let lastQuoteRequest = 0;

let marketCache = null;
let marketPending = null;
let lastMarketRequest = 0;


// ==========================================
// HTTP utilities
// ==========================================

function httpError(message, statusCode) {

    const error = new Error(message);

    error.statusCode = statusCode;

    return error;

}


async function fetchJSON(url, options = {}) {

    const response = await fetch(url, {

        ...options,

        signal: AbortSignal.timeout(25000),

        redirect: "error",

        headers: {

            Accept: "application/json",

            ...options.headers

        }

    });

    if (!response.ok) {

        throw new Error(
            `Upstream service returned ${response.status}`
        );

    }

    return response.json();

}


// ==========================================
// Wise indicative pricing
// ==========================================

async function fetchWisePricing(amount) {

    const quote = await fetchJSON(
        "https://api.wise.com/2026Q4/quotes",
        {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                sourceCurrency: "USD",

                targetCurrency: "PKR",

                sourceAmount: amount

            })

        }
    );

    const expiry = Date.parse(
        quote.expirationTime
    );

    if (

        !Array.isArray(quote.paymentOptions) ||

        !Number.isFinite(quote.rate) ||

        quote.rate <= 0 ||

        !Number.isFinite(expiry) ||

        expiry <= Date.now()

    ) {

        throw new Error(
            "Invalid or expired Wise quote"
        );

    }

    cachedQuote = {

        amount,

        quote,

        validUntil: Math.min(

            Date.now() + CACHE_DURATION,

            expiry

        )

    };

    console.log("Wise indicative quote retrieved");

    return quote;

}


async function getQuote(amount) {

    if (

        cachedQuote &&

        cachedQuote.amount === amount &&

        Date.now() < cachedQuote.validUntil

    ) {

        return cachedQuote.quote;

    }

    if (pendingQuote) {

        if (pendingQuote.amount === amount) {

            return pendingQuote.promise;

        }

        throw httpError(
            "Another quote is being retrieved",
            429
        );

    }

    // Limit repeated upstream requests

    if (Date.now() - lastQuoteRequest < 3000) {

        throw httpError(
            "Please wait before requesting another quote",
            429
        );

    }

    lastQuoteRequest = Date.now();

    const promise = fetchWisePricing(amount);

    pendingQuote = { amount, promise };

    try {

        return await promise;

    } finally {

        pendingQuote = null;

    }

}


// ==========================================
// Read-only Ethereum market data
// ==========================================

async function fetchNetworkMarketData() {

    const [gas, price] = await Promise.all([

        fetchJSON(

            "https://ethereum-rpc.publicnode.com",

            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    jsonrpc: "2.0",

                    method: "eth_gasPrice",

                    params: [],

                    id: 1

                })

            }

        ),

        fetchJSON(
            "https://api.coinbase.com/v2/prices/ETH-USD/spot"
        )

    ]);

    if (

        typeof gas.result !== "string" ||

        !/^0x[0-9a-f]+$/i.test(gas.result)

    ) {

        throw new Error("Invalid gas price");

    }

    const gasWei = BigInt(gas.result);

    const ethUsd = Number(price.data?.amount);

    if (

        gasWei <= 0n ||

        !Number.isFinite(ethUsd) ||

        ethUsd <= 0

    ) {

        throw new Error("Invalid market data");

    }

    const result = {

        network: "Ethereum Mainnet",

        gasPriceWei: gasWei.toString(),

        gasPriceGwei: Number(gasWei) / 1e9,

        ethUsd,

        gasSource: "PublicNode",

        priceSource: "Coinbase",

        retrievedAt: new Date().toISOString()

    };

    marketCache = {

        data: result,

        validUntil: Date.now() + CACHE_DURATION

    };

    console.log("Network market data retrieved");

    return result;

}


async function getNetworkMarketData() {

    if (

        marketCache &&

        Date.now() < marketCache.validUntil

    ) {

        return marketCache.data;

    }

    if (marketPending) {

        return marketPending;

    }

    if (Date.now() - lastMarketRequest < 3000) {

        throw httpError(
            "Please retry shortly",
            429
        );

    }

    lastMarketRequest = Date.now();

    marketPending = fetchNetworkMarketData();

    try {

        return await marketPending;

    } finally {

        marketPending = null;

    }

}


// ==========================================
// Static frontend hosting
// ==========================================

const MIME_TYPES = {

    ".html": "text/html; charset=utf-8",

    ".css": "text/css; charset=utf-8",

    ".js": "application/javascript; charset=utf-8",

    ".svg": "image/svg+xml",

    ".png": "image/png",

    ".jpg": "image/jpeg",

    ".jpeg": "image/jpeg",

    ".webp": "image/webp",

    ".ico": "image/x-icon",

    ".woff": "font/woff",

    ".woff2": "font/woff2"

};


async function serveFrontend(req, res, pathname) {

    if (!["GET", "HEAD"].includes(req.method)) {

        res.writeHead(405);

        return res.end("Method not allowed");

    }

    const relativePath = pathname === "/"

        ? "index.html"

        : pathname.slice(1);

    const segments = relativePath.split("/");

    // Reject hidden files and unsafe paths

    if (

        !segments.every(
            segment =>
                /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(segment)
        )

    ) {

        res.writeHead(404);

        return res.end("Not found");

    }

    const extension = path.extname(
        relativePath
    ).toLowerCase();

    const contentType = MIME_TYPES[extension];

    if (!contentType) {

        res.writeHead(404);

        return res.end("Not found");

    }

    try {

        const filePath = await realpath(

            path.resolve(
                FRONTEND_DIR,
                relativePath
            )

        );

        // Only serve files inside Frontend

        if (

            !filePath.startsWith(
                FRONTEND_DIR + path.sep
            )

        ) {

            res.writeHead(403);

            return res.end("Access denied");

        }

        const content = await readFile(filePath);

        res.writeHead(200, {

            "Content-Type": contentType,

            "Content-Length": content.length,

            "Cache-Control": "no-cache"

        });

        return res.end(

            req.method === "HEAD"
                ? undefined
                : content

        );

    } catch {

        res.writeHead(404);

        return res.end("Not found");

    }

}


// ==========================================
// Combined web and API server
// ==========================================

const server = http.createServer(
    async (req, res) => {

        res.setHeader(
            "X-Content-Type-Options",
            "nosniff"
        );

        res.setHeader(
            "X-Frame-Options",
            "DENY"
        );

        res.setHeader(
            "Referrer-Policy",
            "no-referrer"
        );

        res.setHeader(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()"
        );


        function respond(status, data) {

            res.writeHead(status, {

                "Content-Type": "application/json",

                "Cache-Control": "no-store"

            });

            res.end(JSON.stringify(data));

        }


        try {

            const pathname = new URL(
                req.url,
                "http://localhost"
            ).pathname;


            // Hosting health check

            if (

                pathname === "/health" &&

                req.method === "GET"

            ) {

                return respond(200, {

                    status: "ok",

                    application: "RemitChain Pakistan",

                    environment: "Educational Sepolia demo"

                });

            }


            // Read-only network market data

            if (

                pathname === "/api/network-costs" &&

                req.method === "GET"

            ) {

                const data =
                    await getNetworkMarketData();

                return respond(200, data);

            }


            // Indicative Wise quote

            if (

                pathname === "/api/wise/quote" &&

                req.method === "POST"

            ) {

                const contentType =
                    req.headers["content-type"] || "";

                if (

                    contentType.split(";")[0]
                        .trim().toLowerCase()
                        !== "application/json"

                ) {

                    return respond(415, {

                        error: "JSON content required"

                    });

                }

                let body = "";
                let receivedBytes = 0;

                for await (const chunk of req) {

                    receivedBytes += chunk.length;

                    if (receivedBytes > 10000) {

                        return respond(413, {

                            error: "Request too large"

                        });

                    }

                    body += chunk.toString("utf8");

                }

                let input;

                try {

                    input = JSON.parse(body);

                } catch {

                    return respond(400, {

                        error: "Invalid JSON"

                    });

                }

                const amount = input?.amount;

                if (

                    typeof amount !== "number" ||

                    !Number.isFinite(amount) ||

                    amount <= 0 ||

                    amount > 100000

                ) {

                    return respond(400, {

                        error: "Invalid transfer amount"

                    });

                }

                const quote = await getQuote(amount);

                return respond(200, quote);

            }


            // Reject unknown API endpoints

            if (pathname.startsWith("/api/")) {

                return respond(404, {

                    error: "Endpoint not found"

                });

            }


            // Serve the website

            return await serveFrontend(

                req,

                res,

                pathname

            );

        } catch (error) {

            console.error(
                "Request failed:",
                error.message
            );

            if (!res.headersSent) {

                return respond(

                    error.statusCode || 502,

                    {

                        error: error.statusCode

                            ? error.message

                            : "Service temporarily unavailable"

                    }

                );

            }

            res.end();

        }

    }
);


server.requestTimeout = 20000;
server.headersTimeout = 10000;


// ==========================================
// Start application
// ==========================================

server.listen(PORT, HOST, () => {

    console.log("===================================");

    console.log("RemitChain Pakistan");

    console.log("Cloud-compatible server ready");

    console.log(`Listening on ${HOST}:${PORT}`);

    console.log("Frontend hosting enabled");

    console.log("Native Node.js API engine ready");

    console.log("===================================");

});
