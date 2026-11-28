// RemitChain Pakistan
// Financial comparison chart

(() => {

    const chart = document.getElementById("realComparisonChart");

    let wiseData = null;
    let networkData = null;

    chart.hidden = false;
    chart.className = "cost-chart";

    chart.innerHTML = `
        <h3>Remittance cost analysis</h3>

        <p>Compare provider fees with projected blockchain network costs.</p>

        <p id="costChartStatus"></p>

        <div id="costChartContent" hidden>

            <div class="summary-row">
                <span>Transfer budget</span>
                <strong id="chartBudget">--</strong>
            </div>

            <div class="cost-chart-item">
                <div class="summary-row">
                    <span>Wise quoted fees</span>
                    <strong id="chartWiseValue">--</strong>
                </div>

                <div class="cost-bar-track">
                    <div id="chartWiseBar" class="cost-bar wise-cost-bar"></div>
                </div>
            </div>

            <div class="cost-chart-item">
                <div class="summary-row">
                    <span>RemitChain projected network cost</span>
                    <strong id="chartNetworkValue">--</strong>
                </div>

                <div class="cost-bar-track">
                    <div id="chartNetworkBar" class="cost-bar network-cost-bar"></div>
                </div>
            </div>

        </div>

        <div class="simulation-notice" style="margin-top:20px;">
            Wise provides an indicative transfer quote.
            RemitChain's estimate covers blockchain network fees only.
            Complete settlement costs and actual savings have not yet been established.
        </div>
    `;

    function usd(value) {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD"
        }).format(value);
    }

    function renderChart() {

        const content = document.getElementById("costChartContent");
        const status = document.getElementById("costChartStatus");

        if (!wiseData || !networkData) {
            content.hidden = true;
            status.textContent =
                "Retrieve a current Wise quote and network cost estimate to display the chart.";
            return;
        }

        content.hidden = false;
        status.textContent = "";

        const maximum = Math.max(
            wiseData.fee,
            networkData.cost,
            0.01
        );

        document.getElementById("chartBudget").textContent =
            usd(wiseData.amount);

        document.getElementById("chartWiseValue").textContent =
            usd(wiseData.fee);

        document.getElementById("chartNetworkValue").textContent =
            usd(networkData.cost);

        document.getElementById("chartWiseBar").style.width =
            (wiseData.fee / maximum * 100) + "%";

        document.getElementById("chartNetworkBar").style.width =
            (networkData.cost / maximum * 100) + "%";

    }

    function setWise(data) {
        wiseData = data;
        renderChart();
    }

    function setNetwork(data) {
        networkData = data;
        renderChart();
    }

    window.remitCostChart = {
        setWise: setWise,
        setNetwork: setNetwork
    };

    renderChart();

    console.log(
        "Chart module V2 initialized:",
        Object.keys(window.remitCostChart)
    );

})();
