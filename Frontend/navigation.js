
// RemitChain Pakistan
// Application navigation

const appPages = {
    dashboard: ["dashboard"],
    send: ["send"],
    track: ["track", "history"],
    compare: ["compare"],
    payout: ["payout"],
    certificates: ["certificates"]
};

const mainContainer = document.querySelector("main");

const appSections = document.querySelectorAll(
    "main > section"
);

const navigationLinks = document.querySelectorAll(
    ".navigation a"
);

const transparencySection = document.querySelector(
    "main > section:not([id])"
);

// Display the selected application page

function showPage(pageName) {

    // Open dashboard if the page does not exist
    if (!Object.hasOwn(appPages, pageName)) {
        pageName = "dashboard";
    }

    const visibleSections = appPages[pageName];

    // Hide all unrelated sections
    appSections.forEach(section => {
        section.hidden = !visibleSections.includes(section.id);
    });

    // Show contract information only on dashboard
    if (transparencySection) {
        transparencySection.hidden = pageName !== "dashboard";
    }

    // Identify the active page
    mainContainer.dataset.page = pageName;

    // Highlight the selected navigation tab
    navigationLinks.forEach(link => {

        const isActive =
            link.getAttribute("href") === "#" + pageName;

        link.classList.toggle("active", isActive);

        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }

    });

    // Start each screen from the top
    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

}

// Read the requested page from the URL

function navigate() {

    const pageName =
        window.location.hash.substring(1) || "dashboard";

    showPage(pageName);

}

// Support navigation and browser back/forward buttons

window.addEventListener("hashchange", navigate);

// Display the initial page

navigate();

