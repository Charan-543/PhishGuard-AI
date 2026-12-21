// ==========================================
// PHISHGUARD AI
// EMAIL ANALYZER
// URL SCANNER
// EMAIL HEADER ANALYZER
// QR CODE PHISHING SCANNER
// SECURITY DASHBOARD
// SCAN HISTORY
// ==========================================


// ==========================================
// EMAIL ELEMENTS
// ==========================================

const analyzeBtn = document.getElementById("analyzeBtn");
const emailText = document.getElementById("emailText");
const resultBox = document.getElementById("result");


// ==========================================
// URL ELEMENTS
// ==========================================

const scanUrlBtn = document.getElementById("scanUrlBtn");
const urlInput = document.getElementById("urlInput");
const urlResultBox = document.getElementById("urlResult");


// ==========================================
// EMAIL HEADER ELEMENTS
// ==========================================

const analyzeHeaderBtn = document.getElementById("analyzeHeaderBtn");
const headerInput = document.getElementById("headerInput");
const headerResultBox = document.getElementById("headerResult");


// ==========================================
// QR SCANNER ELEMENTS
// ==========================================

const qrImageInput = document.getElementById("qrImageInput");
const qrPreviewContainer = document.getElementById("qrPreviewContainer");
const qrPreview = document.getElementById("qrPreview");
const qrFileName = document.getElementById("qrFileName");
const scanQrBtn = document.getElementById("scanQrBtn");
const qrResultBox = document.getElementById("qrResult");

let selectedQRFile = null;


// ==========================================
// DASHBOARD ELEMENTS
// ==========================================

const totalMessagesElement = document.getElementById("totalMessages");
const suspiciousMessagesElement = document.getElementById("suspiciousMessages");
const legitimateMessagesElement = document.getElementById("legitimateMessages");
const totalURLsElement = document.getElementById("totalURLs");
const highRiskURLsElement = document.getElementById("highRiskURLs");

const dashboardActivity = document.getElementById("dashboardActivity");
const clearDashboardBtn = document.getElementById("clearDashboardBtn");


// ==========================================
// SCAN HISTORY ELEMENTS
// ==========================================

const scanHistoryList = document.getElementById("scanHistoryList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const historyFilterButtons = document.querySelectorAll(
    ".history-filter"
);

let currentHistoryFilter = "all";


// ==========================================
// STORAGE KEYS
// ==========================================

const DASHBOARD_STORAGE_KEY = "phishguardDashboardData";

const HISTORY_STORAGE_KEY = "phishguardScanHistory";

const MAX_HISTORY_RECORDS = 100;


// ==========================================
// DASHBOARD DATA
// ==========================================

function getDashboardData() {

    const defaultData = {
        totalMessages: 0,
        suspiciousMessages: 0,
        legitimateMessages: 0,
        totalURLs: 0,
        highRiskURLs: 0,
        activities: []
    };

    try {

        const savedData = localStorage.getItem(DASHBOARD_STORAGE_KEY);

        if (!savedData) {
            return defaultData;
        }

        const parsedData = JSON.parse(savedData);

        return {
            ...defaultData,
            ...parsedData,
            activities: Array.isArray(parsedData.activities)
                ? parsedData.activities
                : []
        };

    } catch (error) {

        console.error("Dashboard storage error:", error);

        return defaultData;

    }

}


// SAVE DASHBOARD DATA

function saveDashboardData(data) {

    try {

        localStorage.setItem(
            DASHBOARD_STORAGE_KEY,
            JSON.stringify(data)
        );

    } catch (error) {

        console.error("Unable to save dashboard data:", error);

    }

}


// ==========================================
// UPDATE DASHBOARD
// ==========================================

function updateDashboard() {

    const data = getDashboardData();

    totalMessagesElement.textContent = data.totalMessages;

    suspiciousMessagesElement.textContent = data.suspiciousMessages;

    legitimateMessagesElement.textContent = data.legitimateMessages;

    totalURLsElement.textContent = data.totalURLs;

    highRiskURLsElement.textContent = data.highRiskURLs;

    dashboardActivity.innerHTML = "";


    if (data.activities.length === 0) {

        dashboardActivity.innerHTML = `
            <div class="dashboard-empty">
                <div>📋</div>
                <h3>No Activity Yet</h3>
                <p>
                    Your successful message and URL scans
                    will appear here.
                </p>
            </div>
        `;

        return;

    }


    data.activities.slice(0, 10).forEach(function (activity) {

        const activityItem = document.createElement("div");

        activityItem.className = "dashboard-activity-item";


        const icon = document.createElement("div");

        icon.className = "dashboard-activity-icon";

        icon.textContent = activity.icon;


        const details = document.createElement("div");

        details.className = "dashboard-activity-details";


        const title = document.createElement("h4");

        title.textContent = activity.title;


        const description = document.createElement("p");

        description.textContent = activity.description;


        details.appendChild(title);

        details.appendChild(description);


        const time = document.createElement("span");

        time.className = "dashboard-activity-time";

        time.textContent = activity.time;


        activityItem.appendChild(icon);

        activityItem.appendChild(details);

        activityItem.appendChild(time);

        dashboardActivity.appendChild(activityItem);

    });

}


// ==========================================
// SCAN HISTORY STORAGE
// ==========================================

function getScanHistory() {

    try {

        const savedHistory = localStorage.getItem(
            HISTORY_STORAGE_KEY
        );

        if (!savedHistory) {
            return [];
        }

        const history = JSON.parse(savedHistory);

        return Array.isArray(history) ? history : [];

    } catch (error) {

        console.error("Scan history storage error:", error);

        return [];

    }

}


// SAVE SCAN HISTORY

function saveScanHistory(history) {

    try {

        localStorage.setItem(
            HISTORY_STORAGE_KEY,
            JSON.stringify(history)
        );

    } catch (error) {

        console.error("Unable to save scan history:", error);

        alert("Unable to save scan history. Browser storage may be full.");

    }

}


// ==========================================
// ADD SCAN HISTORY RECORD
// ==========================================

function addScanHistory(type, title, summary, result) {

    const history = getScanHistory();

    const record = {

        id: Date.now() + "-" + Math.random().toString(36).slice(2, 9),

        type: type,

        title: title,

        summary: summary,

        result: result,

        time: new Date().toLocaleString(),

        timestamp: Date.now()

    };


    history.unshift(record);

    const limitedHistory = history.slice(
        0,
        MAX_HISTORY_RECORDS
    );


    saveScanHistory(limitedHistory);

    updateScanHistory();

}


// ==========================================
// UPDATE SCAN HISTORY DISPLAY
// ==========================================

function updateScanHistory() {

    const history = getScanHistory();

    scanHistoryList.innerHTML = "";


    let filteredHistory = history;


    if (currentHistoryFilter !== "all") {

        filteredHistory = history.filter(function (record) {

            return record.type === currentHistoryFilter;

        });

    }


    if (filteredHistory.length === 0) {

        const emptyBox = document.createElement("div");

        emptyBox.className = "dashboard-empty";


        const icon = document.createElement("div");

        icon.textContent = "🕘";


        const heading = document.createElement("h3");

        heading.textContent = history.length === 0
            ? "No Scan History Yet"
            : "No Matching Scans";


        const description = document.createElement("p");

        description.textContent = history.length === 0
            ? "Your successful email and URL scans will appear here."
            : "No records found for this filter.";


        emptyBox.appendChild(icon);

        emptyBox.appendChild(heading);

        emptyBox.appendChild(description);

        scanHistoryList.appendChild(emptyBox);

        return;

    }


    filteredHistory.forEach(function (record) {

        const item = document.createElement("div");

        item.className = "dashboard-activity-item history-item";


        const icon = document.createElement("div");

        icon.className = "dashboard-activity-icon";

        if (record.type === "email") {

            icon.textContent = "📧";

        } else if (
            record.title &&
            record.title.toLowerCase().includes("qr")
        ) {

            icon.textContent = "📷";

        } else {

            icon.textContent = "🌐";

        }


        const details = document.createElement("div");

        details.className = "dashboard-activity-details";


        const title = document.createElement("h4");

        title.textContent = record.title;


        const summary = document.createElement("p");

        summary.textContent = record.summary;


        const result = document.createElement("p");

        result.className = "history-result";

        result.textContent = "Result: " + record.result;


        details.appendChild(title);

        details.appendChild(summary);

        details.appendChild(result);


        const time = document.createElement("span");

        time.className = "dashboard-activity-time";

        time.textContent = record.time;


        item.appendChild(icon);

        item.appendChild(details);

        item.appendChild(time);


        scanHistoryList.appendChild(item);

    });

}


// ==========================================
// HISTORY FILTERS
// ==========================================

historyFilterButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        currentHistoryFilter = button.dataset.historyFilter || "all";


        historyFilterButtons.forEach(function (filterButton) {

            filterButton.classList.remove("active");

        });


        button.classList.add("active");

        updateScanHistory();

    });

});


// ==========================================
// CLEAR SCAN HISTORY
// ==========================================

clearHistoryBtn.addEventListener("click", function () {

    const history = getScanHistory();

    if (history.length === 0) {

        alert("There is no scan history to clear.");

        return;

    }


    const confirmClear = confirm(
        "Are you sure you want to permanently clear your scan history?"
    );


    if (!confirmClear) {
        return;
    }


    saveScanHistory([]);

    updateScanHistory();

    alert("Scan history cleared successfully.");

});


// ==========================================
// RECORD EMAIL ANALYSIS
// ==========================================

function recordEmailAnalysis(classification, message) {

    const data = getDashboardData();

    const label = String(classification).toLowerCase();

    const isSuspicious =
        label.includes("spam") ||
        label.includes("suspicious");

    data.totalMessages++;


    if (isSuspicious) {

        data.suspiciousMessages++;

    } else {

        data.legitimateMessages++;

    }


    const activity = {

        icon: isSuspicious ? "🚨" : "✅",

        title: isSuspicious
            ? "Suspicious Message Detected"
            : "Legitimate Message Classified",

        description: "Email analysis completed: " + classification,

        time: new Date().toLocaleString()

    };


    data.activities.unshift(activity);

    data.activities = data.activities.slice(0, 10);


    saveDashboardData(data);

    updateDashboard();


    const shortMessage = message.length > 65
        ? message.substring(0, 65) + "..."
        : message;


    addScanHistory(
        "email",
        "Email Security Analysis",
        shortMessage,
        classification
    );

}


// ==========================================
// RECORD URL ANALYSIS
// ==========================================

function recordURLScan(riskLevel, scannedURL, source = "url") {

    const data = getDashboardData();

    const risk = String(riskLevel).toLowerCase();

    const isHighRisk = risk.includes("high");

    data.totalURLs++;


    if (isHighRisk) {

        data.highRiskURLs++;

    }


    const isQRScan = source === "qr";

    const activity = {

        icon: isHighRisk ? "🚨" : (isQRScan ? "📷" : "🌐"),

        title: isHighRisk
            ? (isQRScan ? "High-Risk QR Code Link Detected" : "High-Risk URL Detected")
            : (isQRScan ? "QR Code URL Scan Completed" : "URL Scan Completed"),

        description: riskLevel + " - " + scannedURL,

        time: new Date().toLocaleString()

    };


    data.activities.unshift(activity);

    data.activities = data.activities.slice(0, 10);


    saveDashboardData(data);

    updateDashboard();


    addScanHistory(
        isQRScan ? "qr" : "url",
        isQRScan ? "QR Code URL Analysis" : "URL Security Analysis",
        scannedURL,
        riskLevel
    );

}


// ==========================================
// CLEAR DASHBOARD
// ==========================================

clearDashboardBtn.addEventListener("click", function () {

    const confirmClear = confirm(
        "Are you sure you want to clear all dashboard statistics?"
    );


    if (!confirmClear) {
        return;
    }


    saveDashboardData({
        totalMessages: 0,
        suspiciousMessages: 0,
        legitimateMessages: 0,
        totalURLs: 0,
        highRiskURLs: 0,
        activities: []
    });


    updateDashboard();

    alert("Dashboard data cleared successfully.");

});


// ==========================================
// INITIALIZE DASHBOARD AND HISTORY
// ==========================================

updateDashboard();

updateScanHistory();


// ==========================================
// EMAIL ANALYZER
// ==========================================

analyzeBtn.addEventListener("click", analyzeEmail);


async function analyzeEmail() {

    const message = emailText.value.trim();


    if (!message) {

        alert("Please paste an email message before analyzing.");

        emailText.focus();

        return;

    }


    analyzeBtn.disabled = true;

    analyzeBtn.textContent = "Analyzing...";


    resultBox.innerHTML = `
        <div class="result-placeholder">
            <div class="result-icon">⏳</div>
            <h3>Analyzing Email</h3>
            <p>Please wait while PhishGuard AI examines the message.</p>
        </div>
    `;


    try {

        const response = await fetch(
            window.PHISHGUARD_API_BASE + "/api/analyze",
            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: message
                })

            }
        );


        const data = await response.json();


        if (!response.ok) {

            throw new Error(data.error || "Analysis failed.");

        }


        displayResults(data);


        recordEmailAnalysis(
            data.phishing_label || "Unknown",
            message
        );


    } catch (error) {

        resultBox.innerHTML = `
            <div class="result-placeholder">
                <div class="result-icon">⚠️</div>
                <h3>Analysis Unavailable</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    } finally {

        analyzeBtn.disabled = false;

        analyzeBtn.textContent = "Analyze Email →";

    }

}// ============================================================
// PHISHGUARD AI - ADVANCED EMAIL ANALYSIS RESULTS
// ============================================================

function displayResults(data) {

    resultBox.innerHTML = "";

    // -------------------- HELPERS --------------------

    function createElement(tag, className = "", text = "") {
        const element = document.createElement(tag);

        if (className) element.className = className;

        if (text !== undefined && text !== null) {
            element.textContent = String(text);
        }

        return element;
    }

    function createSection(title, icon = "🔍") {

        const section = createElement("section", "analysis-section");

        const heading = createElement(
            "h3",
            "",
            `${icon} ${title}`
        );

        section.appendChild(heading);

        resultBox.appendChild(section);

        return section;
    }

    function addField(parent, label, value) {

        if (
            value === undefined ||
            value === null ||
            value === "" ||
            value === "Not available"
        ) {
            return;
        }

        const card = createElement("div", "analysis-card");

        card.appendChild(
            createElement("h4", "", label)
        );

        const displayValue = Array.isArray(value)
            ? value.join(", ")
            : typeof value === "object"
                ? JSON.stringify(value)
                : value;

        card.appendChild(
            createElement("div", "value", displayValue)
        );

        parent.appendChild(card);
    }

    function addBadge(parent, label, value, type = "neutral") {

        if (
            value === undefined ||
            value === null ||
            value === ""
        ) {
            return;
        }

        const wrapper = createElement("div", "analysis-badge-row");

        wrapper.style.cssText =
            "display:flex;justify-content:space-between;" +
            "align-items:center;gap:12px;flex-wrap:wrap;" +
            "width:100%;min-width:0;margin:12px 0;";

        const labelElement = createElement("strong", "", label);
        labelElement.style.cssText = "flex:1;min-width:160px;";
        wrapper.appendChild(labelElement);

        const badge = createElement(
            "span",
            "analysis-badge " + type,
            value
        );

        badge.style.cssText = "flex-shrink:0;max-width:100%;";
        wrapper.appendChild(badge);

        parent.appendChild(wrapper);
    }

    function addParagraph(parent, text) {

        if (!text) return;

        parent.appendChild(
            createElement("p", "", text)
        );
    }

    function addList(parent, items, emptyMessage) {

        const listContainer = createElement("div", "analysis-badge-list");

        if (Array.isArray(items) && items.length > 0) {

            items.forEach(item => {

                const text = typeof item === "object"
                    ? item.phrase || item.text || item.category || JSON.stringify(item)
                    : item;

                listContainer.appendChild(
                    createElement("span", "analysis-badge", text)
                );

            });

        } else {

            addParagraph(listContainer, emptyMessage);

        }

        parent.appendChild(listContainer);
    }

    function addProgress(parent, label, value, maximum = 100) {

        const numericValue = Number(value);
        const numericMaximum = Number(maximum);

        if (
            !Number.isFinite(numericValue) ||
            !Number.isFinite(numericMaximum) ||
            numericMaximum <= 0
        ) {
            return;
        }

        const safeValue = Math.max(
            0,
            Math.min(numericValue, numericMaximum)
        );

        const wrapper = createElement("div");

        wrapper.style.margin = "18px 0";

        const heading = createElement("div");

        heading.style.cssText =
            "display:flex;justify-content:space-between;" +
            "gap:12px;margin-bottom:8px;";

        heading.appendChild(
            createElement("strong", "", label)
        );

        heading.appendChild(
            createElement(
                "span",
                "",
                `${safeValue} / ${numericMaximum}`
            )
        );

        const track = createElement("div", "risk-progress");

        const fill = createElement("div", "risk-progress-bar");

        const percentage = (safeValue / numericMaximum) * 100;

        fill.style.width = `${percentage}%`;

        const lowerLabel = label.toLowerCase();

        if (
            lowerLabel.includes("risk") ||
            lowerLabel.includes("threat")
        ) {

            fill.classList.add(
                percentage >= 70 ? "high" :
                percentage >= 40 ? "medium" : "low"
            );

        } else {

            fill.classList.add("medium");

        }

        track.appendChild(fill);

        wrapper.appendChild(heading);
        wrapper.appendChild(track);

        parent.appendChild(wrapper);
    }

    function addExpandable(parent, title, content, open = false) {

        const details = createElement("details", "analysis-details");

        details.open = open;

        const summary = createElement("summary", "", title);

        const body = createElement(
            "div",
            "analysis-details-content"
        );

        if (typeof content === "function") {
            content(body);
        } else {
            addParagraph(body, content);
        }

        details.appendChild(summary);
        details.appendChild(body);

        parent.appendChild(details);

        return body;
    }

    function getRiskClass(value) {

        const risk = String(value || "").toLowerCase();

        if (
            risk.includes("high") ||
            risk.includes("spam") ||
            risk.includes("suspicious")
        ) {
            return "risk-high";
        }

        if (
            risk.includes("medium") ||
            risk.includes("moderate")
        ) {
            return "risk-medium";
        }

        if (
            risk.includes("low") ||
            risk.includes("legitimate") ||
            risk.includes("ham")
        ) {
            return "risk-low";
        }

        return "";
    }

    // -------------------- RESPONSE DATA --------------------

    const classification = data.phishing_label || "Unknown";

    const threat = data.threat_assessment || {};

    const model = data.model_analysis || {};

    const psychology = data.psychological_analysis || {};

    const intelligence = data.message_intelligence || {};

    const riskScore =
        threat.risk_score ??
        data.risk_score;

    const riskLevel =
        threat.risk_level ||
        data.risk_level ||
        "Unknown";

    const extractedURLs = Array.isArray(intelligence.extracted_urls)
        ? intelligence.extracted_urls
        : [];

    // -------------------- MAIN HEADING --------------------

    const mainHeading = createElement(
        "h2",
        "",
        "🛡️ Advanced Email Security Analysis"
    );

    mainHeading.style.cssText =
        "font-size:24px;font-weight:800;margin:20px 0;";

    resultBox.appendChild(mainHeading);

    // ========================================================
    // 1. OVERALL SECURITY ASSESSMENT
    // ========================================================

    const overview = createSection(
        "Overall Security Assessment",
        "🚨"
    );

    const riskCard = createElement(
        "div",
        `analysis-card ${getRiskClass(riskLevel)}`
    );

    riskCard.style.marginBottom = "18px";

    riskCard.appendChild(
        createElement("h4", "", "Overall Threat Status")
    );

    riskCard.appendChild(
        createElement(
            "div",
            "value",
            riskLevel
        )
    );

    overview.appendChild(riskCard);

    // ========================================================
    // FINAL SECURITY VERDICT CARD
    // ========================================================

    const finalVerdict = data.final_security_verdict || {};

    const verdictText =
        finalVerdict.verdict || "Verdict Not Available";

    const verdictStatus =
        finalVerdict.status || "Unknown";

    const verdictReason =
        finalVerdict.reason ||
        "The final security assessment was not returned by the backend.";

    let verdictColor = "#64748b";
    let verdictBackground = "rgba(100,116,139,0.10)";
    let verdictBorder = "#64748b";

    if (verdictStatus === "Suspicious") {
        verdictColor = "#dc2626";
        verdictBackground = "rgba(220,38,38,0.10)";
        verdictBorder = "#dc2626";
    } else if (verdictStatus === "Caution") {
        verdictColor = "#d97706";
        verdictBackground = "rgba(217,119,6,0.10)";
        verdictBorder = "#d97706";
    } else if (verdictStatus === "Low Concern") {
        verdictColor = "#16a34a";
        verdictBackground = "rgba(22,163,74,0.10)";
        verdictBorder = "#16a34a";
    }

    const verdictCard = createElement(
        "div",
        "analysis-card"
    );

    verdictCard.style.cssText =
        "margin:18px 0;padding:20px;" +
        "border:1px solid " + verdictBorder + ";" +
        "border-left:5px solid " + verdictBorder + ";" +
        "border-radius:12px;" +
        "background:" + verdictBackground + ";";

    const verdictHeading = createElement(
        "h3",
        "",
        "\u{1F6E1} Final Security Verdict"
    );

    verdictHeading.style.cssText =
        "font-size:19px;font-weight:800;margin:0 0 14px;";

    verdictCard.appendChild(verdictHeading);

    const verdictValue = createElement(
        "div",
        "",
        verdictText
    );

    verdictValue.style.cssText =
        "font-size:22px;font-weight:800;color:" +
        verdictColor + ";margin-bottom:10px;";

    verdictCard.appendChild(verdictValue);

    const verdictBadge = createElement(
        "span",
        "",
        verdictStatus
    );

    verdictBadge.style.cssText =
        "display:inline-block;padding:5px 12px;" +
        "border-radius:20px;font-size:12px;font-weight:700;" +
        "color:" + verdictColor + ";" +
        "background:" + verdictBackground + ";" +
        "border:1px solid " + verdictBorder + ";";

    verdictCard.appendChild(verdictBadge);

    const verdictDescription = createElement(
        "p",
        "",
        verdictReason
    );

    verdictDescription.style.cssText =
        "margin:14px 0 0;line-height:1.6;font-size:14px;";

    verdictCard.appendChild(verdictDescription);

    overview.appendChild(verdictCard);



    addBadge(
        overview,
        "Email Classification",
        classification,
        getRiskClass(classification)
    );

    addBadge(
        overview,
        "Threat Risk Level",
        riskLevel,
        getRiskClass(riskLevel)
    );

    addBadge(
        overview,
        "Psychological Urgency",
        data.urgency_label || psychology.urgency_level,
        getRiskClass(data.urgency_label)
    );

    if (riskScore !== undefined) {

        addProgress(
            overview,
            "Threat Risk Score",
            riskScore,
            100
        );

    }

    addParagraph(
        overview,
        "The threat risk score is a heuristic indicator based on detected warning signs. It is not a calibrated probability of malicious activity."
    );

    // ========================================================
    // 2. DEEP LEARNING MODEL ANALYSIS
    // ========================================================

    const modelSection = createSection(
        "Deep Learning Model Analysis",
        "🧠"
    );

    const modelGrid = createElement("div", "analysis-grid");

    addField(
        modelGrid,
        "Model Architecture",
        model.model_name || model.model || "BiLSTM"
    );

    addField(
        modelGrid,
        "Model Prediction",
        model.classification || classification
    );

    addField(
        modelGrid,
        "Prediction Confidence",
        model.confidence !== undefined
            ? `${model.confidence}%`
            : data.confidence !== undefined
                ? `${data.confidence}%`
                : null
    );

    addField(
        modelGrid,
        "Classification Threshold",
        model.threshold
    );

    modelSection.appendChild(modelGrid);

    addParagraph(
        modelSection,
        "The displayed confidence is the model output score. It should not be interpreted as a calibrated real-world probability."
    );

    // ========================================================
    // 3. PSYCHOLOGICAL MANIPULATION ANALYSIS
    // ========================================================

    const psychologySection = createSection(
        "Psychological Manipulation Analysis",
        "🧠"
    );

    addBadge(
        psychologySection,
        "Manipulation Level",
        psychology.overall_level || psychology.manipulation_level || psychology.level,
        getRiskClass(psychology.manipulation_level)
    );

    const categories = Array.isArray(psychology.details) ? psychology.details : (psychology.categories || psychology.indicators || []);

    let detectedCount = 0;

    if (Array.isArray(categories)) {

        detectedCount = categories.filter(item => {

            if (typeof item === "string") return true;

            return item &&
                (
                    item.detected === true ||
                    (item.detected_phrases || item.phrases)?.length > 0 ||
                    item.intensity
                );

        }).length;

    } else if (
        categories &&
        typeof categories === "object"
    ) {

        detectedCount = Object.values(categories).filter(item => {

            if (typeof item === "string") return true;

            return item &&
                (
                    item.detected === true ||
                    (item.detected_phrases || item.phrases)?.length > 0 ||
                    item.intensity
                );

        }).length;

    }

    const reportedCount =
        psychology.detected_count ??
        psychology.total_detected ??
        psychology.detected_techniques_count;

    addBadge(
        psychologySection,
        "Detected Manipulation Indicators",
        reportedCount !== undefined
            ? reportedCount
            : detectedCount
    );

    if (Array.isArray(categories)) {

        categories.forEach(item => {

            const details = createElement(
                "div",
                "analysis-card"
            );

            if (typeof item === "string") {

                addParagraph(details, item);

            } else {

                addField(
                    details,
                    "Technique",
                    item.category || item.name || item.technique
                );

                addField(
                    details,
                    "Description",
                    item.description
                );

                addField(
                    details,
                    "Intensity",
                    item.intensity || item.level
                );

                if (item.detected_phrases || item.phrases) {
                    addList(
                        details,
                        (item.detected_phrases || item.phrases),
                        "No phrases listed."
                    );
                }

            }

            psychologySection.appendChild(details);

        });

    } else if (
        categories &&
        typeof categories === "object"
    ) {

        Object.entries(categories).forEach(([name, details]) => {

            const card = createElement(
                "div",
                "analysis-card"
            );

            addField(card, "Technique", name);

            if (typeof details === "object" && details !== null) {

                addField(card, "Description", details.description);

                addField(
                    card,
                    "Intensity",
                    details.intensity || details.level
                );

                if (details.phrases) {
                    addList(
                        card,
                        details.phrases,
                        "No phrases listed."
                    );
                }

            } else {

                addParagraph(card, details);

            }

            psychologySection.appendChild(card);

        });

    }

    if (detectedCount === 0 && !reportedCount) {

        addParagraph(
            psychologySection,
            "No detailed psychological manipulation categories were returned by the analysis."
        );

    }

    // ========================================================
    // 4. SUSPICIOUS PHRASE INTELLIGENCE
    // ========================================================

    const phraseSection = createSection(
        "Suspicious Phrase Intelligence",
        "🔎"
    );

    const phraseAnalysis =
        data.suspicious_phrase_analysis || {};

    const phraseItems = Array.isArray(phraseAnalysis)
        ? phraseAnalysis
        : Array.isArray(phraseAnalysis.phrases)
            ? phraseAnalysis.phrases
            : [];

    const suspiciousPhrases =
        Array.isArray(data.suspicious_phrases)
            ? data.suspicious_phrases
            : [];

    addBadge(
        phraseSection,
        "Total Suspicious Phrases",
        phraseAnalysis.total_phrases ??
        phraseItems.length ??
        suspiciousPhrases.length
    );

    if (phraseItems.length > 0) {

        phraseItems.forEach(item => {

            const card = createElement(
                "div",
                "analysis-card"
            );

            addField(
                card,
                "Detected Phrase",
                item.phrase || item.text
            );

            addField(
                card,
                "Category",
                item.category
            );

            addField(
                card,
                "Explanation",
                item.explanation
            );

            phraseSection.appendChild(card);

        });

    } else {

        addList(
            phraseSection,
            suspiciousPhrases,
            "No suspicious phrases were identified."
        );

    }

    // ========================================================
    // 5. POSSIBLE THREAT CATEGORIES
    // ========================================================

    const threatSection = createSection(
        "Possible Threat Categories",
        "⚠️"
    );

    const threatCategories = data.threat_categories || [];

    if (
        Array.isArray(threatCategories) &&
        threatCategories.length > 0
    ) {

        threatCategories.forEach(item => {

            const card = createElement(
                "div",
                "analysis-card"
            );

            if (typeof item === "string") {

                addParagraph(card, item);

            } else {

                addField(
                    card,
                    "Threat Category",
                    item.category || item.name
                );

                addField(
                    card,
                    "Reason",
                    item.reason || item.explanation
                );

                if (item.evidence) {
                    addList(
                        card,
                        item.evidence,
                        "No evidence listed."
                    );
                }

            }

            threatSection.appendChild(card);

        });

    } else {

        addParagraph(
            threatSection,
            "No specific threat categories were identified."
        );

    }

    // ========================================================
    // 6. EMAIL CONTENT INTELLIGENCE
    // ========================================================

    const contentSection = createSection(
        "Email Content Intelligence",
        "📨"
    );

    const contentGrid = createElement(
        "div",
        "analysis-grid"
    );

    addField(
        contentGrid,
        "Total Words",
        intelligence.word_count
    );

    addField(
        contentGrid,
        "Message Length",
        intelligence.message_length
    );

    addField(
        contentGrid,
        "Extracted URLs",
        intelligence.url_count ??
        extractedURLs.length
    );

    if (
        intelligence.credential_request_detected !== undefined
    ) {

        addField(
            contentGrid,
            "Credential Request Detected",
            intelligence.credential_request_detected
                ? "Yes"
                : "No"
        );

    }

    contentSection.appendChild(contentGrid);

    addExpandable(
        contentSection,
        "View Detected Content Indicators",
        body => {

            addList(
                body,
                intelligence.credential_requests,
                "No credential indicators reported."
            );

            addList(
                body,
                intelligence.payment_indicators,
                "No financial indicators reported."
            );

            addList(
                body,
                intelligence.attachment_indicators,
                "No attachment indicators reported."
            );

        }
    );

    // Extracted URL scan buttons

    if (extractedURLs.length > 0) {

        addExpandable(
            contentSection,
            `Extracted URLs (${extractedURLs.length}) — Scan Individually`,
            body => {

                extractedURLs.forEach(url => {

                    const row = createElement("div");

                    row.style.cssText =
                        "display:flex;justify-content:space-between;" +
                        "align-items:center;gap:12px;flex-wrap:wrap;" +
                        "padding:12px;margin:8px 0;" +
                        "border:1px solid rgba(148,163,184,.2);" +
                        "border-radius:10px;";

                    const urlText = createElement(
                        "span",
                        "",
                        url
                    );

                    urlText.style.cssText =
                        "overflow-wrap:anywhere;flex:1;";

                    const scanButton = createElement(
                        "button",
                        "btn btn-primary",
                        "Scan URL →"
                    );

                    scanButton.type = "button";

                    scanButton.addEventListener("click", () => {

                        if (typeof urlInput === "undefined") {
                            alert("URL scanner input was not found.");
                            return;
                        }

                        urlInput.value = url;

                        if (typeof scanURL === "function") {
                            scanURL();
                        } else {
                            alert("URL scanner is currently unavailable.");
                        }

                    });

                    row.appendChild(urlText);
                    row.appendChild(scanButton);

                    body.appendChild(row);

                });

            }
        );

    } else {

        addParagraph(
            contentSection,
            "No URLs were extracted from this email."
        );

    }

    // ========================================================
    // 7. THREAT RISK SCORE BREAKDOWN
    // ========================================================

    const breakdownSection = createSection(
        "Threat Risk Score Breakdown",
        "📊"
    );

    const breakdown =
        threat.risk_breakdown ||
        threat.breakdown ||
        data.risk_breakdown ||
        {};

    let hasBreakdown = false;

    if (Array.isArray(breakdown)) {

        breakdown.forEach(item => {

            hasBreakdown = true;

            addProgress(
                breakdownSection,
                item.factor || item.name || "Risk Factor",
                item.score ?? item.contribution ?? 0,
                item.maximum ?? item.max_score ?? 100
            );

        });

    } else if (
        breakdown &&
        typeof breakdown === "object"
    ) {

        Object.entries(breakdown).forEach(([name, details]) => {

            hasBreakdown = true;

            if (
                details &&
                typeof details === "object"
            ) {

                addProgress(
                    breakdownSection,
                    name,
                    details.score ?? details.contribution ?? 0,
                    details.maximum ?? details.max_score ?? 100
                );

            } else {

                addField(
                    breakdownSection,
                    name,
                    details
                );

            }

        });

    }

    if (!hasBreakdown) {

        addParagraph(
            breakdownSection,
            "Detailed risk contribution data was not returned."
        );

    }

    addParagraph(
        breakdownSection,
        "Risk scoring is based on detected indicators and heuristic rules. It is not a statistically calibrated probability."
    );

    // ========================================================
    // 8. EXPLAINABLE AI
    // ========================================================

    const explanationSection = createSection(
        "Explainable AI — Why Was This Email Flagged?",
        "💡"
    );

    addParagraph(
        explanationSection,
        data.explanation ||
        "The system evaluated the supplied email content and identified potential security indicators."
    );

    const rawExplanations = data.detailed_explanations || [];

    const explanations = Array.isArray(rawExplanations)
        ? rawExplanations.map(item => {
            if (typeof item === "string") return item.trim();

            if (item && typeof item === "object") {
                return String(
                    item.explanation ||
                    item.description ||
                    (Object.keys(item).length ? JSON.stringify(item) : "")
                ).trim();
            }

            return item == null ? "" : String(item).trim();
        }).filter(item => item && item !== "{}")
        : [];

    if (explanations.length > 0) {
        addExpandable(
            explanationSection,
            "View Detailed Explanations",
            body => {
                explanations.forEach((explanation, index) => {
                    addField(
                        body,
                        "Explanation " + (index + 1),
                        explanation
                    );
                });
            }
        );
    }
    addParagraph(
        explanationSection,
        data.explainability_method ||
        "Explainability is based on detected text indicators and rule-based explanations, not model-level feature attribution."
    );

    // ========================================================
    // 9. SECURITY RECOMMENDATIONS
    // ========================================================

    const recommendationSection = createSection(
        "Security Recommendations",
        "🛡️"
    );

    const recommendations = data.recommendations || [];

    if (
        Array.isArray(recommendations) &&
        recommendations.length > 0
    ) {

        recommendations.forEach((item, index) => {

            const recommendation = typeof item === "string"
                ? item
                : item.recommendation ||
                  item.text ||
                  JSON.stringify(item);

            const card = createElement(
                "div",
                "analysis-card"
            );

            addParagraph(
                card,
                `${index + 1}. ${recommendation}`
            );

            recommendationSection.appendChild(card);

        });

    } else {

        addParagraph(
            recommendationSection,
            "Verify unexpected requests through official channels. Never share passwords or OTPs through email links."
        );

    }

    // ========================================================
    // 10. ANALYSIS LIMITATIONS
    // ========================================================

    const limitations = createSection(
        "Analysis Method & Limitations",
        "ℹ️"
    );

    addParagraph(
        limitations,
        "Model confidence represents the model output score and is not necessarily a calibrated probability."
    );

    addParagraph(
        limitations,
        "The threat risk score and psychological manipulation indicators use heuristic or rule-based methods where applicable."
    );

    addParagraph(
        limitations,
        "Automated analysis can make mistakes. Review the evidence and verify important messages independently."
    );

    // ========================================================
    // 11. FINAL DISCLAIMER
    // ========================================================

    const disclaimer = createElement(
        "div",
        "analysis-warning"
    );

    disclaimer.textContent =
        data.disclaimer ||
        "⚠️ PhishGuard AI provides automated security analysis and indicators. Always verify suspicious messages through official channels. Do not click unexpected links or share passwords and OTPs.";

    resultBox.appendChild(disclaimer);

}// ============================================================
// PHISHGUARD AI - URL SECURITY SCANNER
// ============================================================

scanUrlBtn.addEventListener("click", scanURL);

urlInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        scanURL();
    }
});

async function scanURL() {

    const url = urlInput.value.trim();

    if (!url) {
        alert("Please enter a website URL before scanning.");
        urlInput.focus();
        return;
    }

    if (url.length > 2048) {
        alert("URL is too long. Please enter a shorter URL.");
        urlInput.focus();
        return;
    }

    scanUrlBtn.disabled = true;
    scanUrlBtn.textContent = "Scanning...";

    urlResultBox.innerHTML = `
        <div class="result-placeholder">
            <div class="result-icon">⏳</div>
            <h3>Scanning Website URL</h3>
            <p>Checking the URL for suspicious patterns. Please wait...</p>
        </div>
    `;

    try {

        const response = await fetch(
            window.PHISHGUARD_API_BASE + "/api/scan-url",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ url: url })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "URL scanning failed."
            );
        }

        displayURLResults(data);

        recordURLScan(
            data.risk_level || "Unknown",
            data.url || url
        );

    } catch (error) {

        urlResultBox.innerHTML = `
            <div class="result-placeholder">
                <div class="result-icon">⚠️</div>
                <h3>URL Scan Unavailable</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Please check whether the Flask backend is running.</p>
            </div>
        `;

    } finally {

        scanUrlBtn.disabled = false;
        scanUrlBtn.textContent = "Scan URL →";

    }
}


// ============================================================
// DISPLAY URL SCAN RESULTS
// ============================================================

function displayURLResults(data) {

    urlResultBox.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "🌐 URL Security Analysis Results";

    urlResultBox.appendChild(heading);

    addResultItem(
        urlResultBox,
        "Scanned URL",
        data.url || "Not available",
        "badge-neutral"
    );

    addResultItem(
        urlResultBox,
        "Risk Score",
        String(data.risk_score ?? 0) + " / 100",
        "badge-neutral"
    );

    const riskLevel = String(
        data.risk_level || "Unknown"
    );

    const riskLower = riskLevel.toLowerCase();

    let riskClass = "badge-success";

    if (riskLower.includes("high")) {
        riskClass = "badge-danger";
    } else if (riskLower.includes("medium")) {
        riskClass = "badge-warning";
    }

    addResultItem(
        urlResultBox,
        "Risk Level",
        riskLevel,
        riskClass
    );

    addResultItem(
        urlResultBox,
        "Detection Method",
        data.scan_type || "Rule-based URL analysis",
        "badge-neutral"
    );

    const indicatorSection = document.createElement("div");
    indicatorSection.className = "result-item";

    const indicatorHeading = document.createElement("span");
    indicatorHeading.className = "result-label";
    indicatorHeading.textContent = "Detected Security Indicators";

    const indicatorList = document.createElement("div");
    indicatorList.className = "phrase-list";

    if (
        Array.isArray(data.indicators) &&
        data.indicators.length > 0
    ) {

        data.indicators.forEach(function (indicator) {

            const tag = document.createElement("span");
            tag.className = "phrase-tag";
            tag.textContent = indicator;

            indicatorList.appendChild(tag);

        });

    } else {

        const noIndicators = document.createElement("p");
        noIndicators.className = "no-phrases";
        noIndicators.textContent =
            "No suspicious URL patterns detected.";

        indicatorList.appendChild(noIndicators);

    }

    indicatorSection.appendChild(indicatorHeading);
    indicatorSection.appendChild(indicatorList);

    urlResultBox.appendChild(indicatorSection);

    const recommendationSection = document.createElement("div");
    recommendationSection.className = "result-item";

    const recommendationHeading = document.createElement("span");
    recommendationHeading.className = "result-label";
    recommendationHeading.textContent = "Security Recommendation";

    const recommendationText = document.createElement("p");
    recommendationText.className = "result-description";

    recommendationText.textContent =
        data.recommendation || "No recommendation available.";

    recommendationSection.appendChild(recommendationHeading);
    recommendationSection.appendChild(recommendationText);

    urlResultBox.appendChild(recommendationSection);

    const disclaimer = document.createElement("div");
    disclaimer.className = "result-disclaimer";

    disclaimer.textContent =
        "⚠️ This scanner uses rule-based URL analysis. " +
        "It does not verify live website reputation or guarantee website safety. " +
        "Always verify links before opening them.";

    urlResultBox.appendChild(disclaimer);

}


// ============================================================
// EMAIL HEADER ANALYZER
// ============================================================

analyzeHeaderBtn.addEventListener(
    "click",
    analyzeEmailHeaders
);

async function analyzeEmailHeaders() {

    const headers = headerInput.value.trim();

    if (!headers) {
        alert("Please paste email headers before analyzing.");
        headerInput.focus();
        return;
    }

    if (headers.length > 50000) {
        alert("Email headers are too long. Maximum allowed length is 50000 characters.");
        headerInput.focus();
        return;
    }

    analyzeHeaderBtn.disabled = true;
    analyzeHeaderBtn.textContent = "Analyzing...";

    headerResultBox.innerHTML = `
        <div class="result-placeholder">
            <div class="result-icon">⏳</div>
            <h3>Inspecting Email Headers</h3>
            <p>Please wait while the header information is processed.</p>
        </div>
    `;

    try {

        const response = await fetch(
            window.PHISHGUARD_API_BASE + "/api/analyze-headers",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    headers: headers
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Header analysis failed."
            );
        }

        displayHeaderResults(data);

    } catch (error) {

        headerResultBox.innerHTML = `
            <div class="result-placeholder">
                <div class="result-icon">⚠️</div>
                <h3>Header Analysis Unavailable</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Please check whether the Flask backend is running.</p>
            </div>
        `;

    } finally {

        analyzeHeaderBtn.disabled = false;
        analyzeHeaderBtn.textContent = "Analyze Headers →";

    }

}


// ============================================================
// DISPLAY EMAIL HEADER RESULTS
// ============================================================

function displayHeaderResults(data) {

    headerResultBox.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "📨 Email Header Analysis Results";

    headerResultBox.appendChild(heading);

    addResultItem(
        headerResultBox,
        "From Address",
        data.from || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Sender Domain",
        data.from_domain || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Reply-To Address",
        data.reply_to || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Reply-To Domain",
        data.reply_to_domain || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Return-Path",
        data.return_path || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Return-Path Domain",
        data.return_path_domain || "Not available",
        "badge-neutral"
    );

    addResultItem(
        headerResultBox,
        "Header Risk Score",
        String(data.risk_score ?? 0) + " / 100",
        "badge-neutral"
    );

    const riskLevel = String(
        data.risk_level || "Unknown"
    );

    let riskClass = "badge-success";

    if (riskLevel.toLowerCase().includes("high")) {
        riskClass = "badge-danger";
    } else if (riskLevel.toLowerCase().includes("medium")) {
        riskClass = "badge-warning";
    }

    addResultItem(
        headerResultBox,
        "Header Risk Level",
        riskLevel,
        riskClass
    );

    const authHeading = document.createElement("h3");
    authHeading.className = "header-subheading";
    authHeading.textContent = "Email Authentication Results";

    headerResultBox.appendChild(authHeading);

    const authentication = data.authentication || {};

    addResultItem(
        headerResultBox,
        "SPF",
        authentication.SPF || "Not present",
        getAuthenticationBadge(authentication.SPF)
    );

    addResultItem(
        headerResultBox,
        "DKIM",
        authentication.DKIM || "Not present",
        getAuthenticationBadge(authentication.DKIM)
    );

    addResultItem(
        headerResultBox,
        "DMARC",
        authentication.DMARC || "Not present",
        getAuthenticationBadge(authentication.DMARC)
    );

    addResultItem(
        headerResultBox,
        "Received Headers Found",
        String(data.received_count ?? 0),
        "badge-neutral"
    );

    const indicatorSection = document.createElement("div");
    indicatorSection.className = "result-item";

    const indicatorHeading = document.createElement("span");
    indicatorHeading.className = "result-label";
    indicatorHeading.textContent = "Detected Header Indicators";

    const indicatorList = document.createElement("div");
    indicatorList.className = "phrase-list";

    if (
        Array.isArray(data.indicators) &&
        data.indicators.length > 0
    ) {

        data.indicators.forEach(function (indicator) {

            const tag = document.createElement("span");
            tag.className = "phrase-tag";
            tag.textContent = indicator;

            indicatorList.appendChild(tag);

        });

    } else {

        const noIndicators = document.createElement("p");
        noIndicators.className = "no-phrases";
        noIndicators.textContent =
            "No additional indicators were identified.";

        indicatorList.appendChild(noIndicators);

    }

    indicatorSection.appendChild(indicatorHeading);
    indicatorSection.appendChild(indicatorList);

    headerResultBox.appendChild(indicatorSection);

    const recommendationSection = document.createElement("div");
    recommendationSection.className = "result-item";

    const recommendationHeading = document.createElement("span");
    recommendationHeading.className = "result-label";
    recommendationHeading.textContent = "Security Recommendation";

    const recommendationText = document.createElement("p");
    recommendationText.className = "result-description";

    recommendationText.textContent =
        data.recommendation || "No recommendation available.";

    recommendationSection.appendChild(recommendationHeading);
    recommendationSection.appendChild(recommendationText);

    headerResultBox.appendChild(recommendationSection);

    addResultItem(
        headerResultBox,
        "Analysis Method",
        data.analysis_type || "Rule-based email header inspection",
        "badge-neutral"
    );

    const disclaimer = document.createElement("div");
    disclaimer.className = "result-disclaimer";

    disclaimer.textContent =
        "⚠️ " +
        (
            data.disclaimer ||
            "Header inspection does not independently authenticate the sender."
        );

    headerResultBox.appendChild(disclaimer);

}


// ============================================================
// EMAIL AUTHENTICATION BADGE
// ============================================================

function getAuthenticationBadge(status) {

    if (!status || status === "Not present") {
        return "badge-neutral";
    }

    const value = String(status).toLowerCase();

    if (
        value.includes("fail") ||
        value.includes("softfail")
    ) {
        return "badge-danger";
    }

    if (value.includes("pass")) {
        return "badge-success";
    }

    if (
        value.includes("temperror") ||
        value.includes("permerror")
    ) {
        return "badge-warning";
    }

    return "badge-neutral";

}// ============================================================
// PHISHGUARD AI - QR CODE IMAGE UPLOAD
// ============================================================

if (qrImageInput) {

    qrImageInput.addEventListener("change", function () {

        const file = qrImageInput.files[0];

        if (!file) return;

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Please select a PNG, JPG, JPEG or WEBP image.");
            qrImageInput.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Image size must be 5 MB or smaller.");
            qrImageInput.value = "";
            return;
        }

        selectedQRFile = file;

        const imageURL = URL.createObjectURL(file);

        qrPreview.src = imageURL;
        qrPreviewContainer.hidden = false;
        qrFileName.textContent = file.name;
        scanQrBtn.disabled = false;

        qrResultBox.innerHTML = `
            <div class="result-placeholder">
                <div class="result-icon">📷</div>
                <h3>QR Image Ready</h3>
                <p>Click Scan QR Code to extract and inspect the embedded content.</p>
            </div>
        `;

    });

}


// ============================================================
// QR CODE SCAN BUTTON
// ============================================================

if (scanQrBtn) {
    scanQrBtn.addEventListener("click", scanQRCode);
}


// ============================================================
// QR CODE DECODING
// ============================================================

async function scanQRCode() {

    if (!selectedQRFile) {
        alert("Please upload a QR code image first.");
        return;
    }

    if (typeof jsQR !== "function") {

        showQRMessage(
            "QR Library Unavailable",
            "The QR decoding library could not be loaded. Check your internet connection and refresh the page."
        );

        return;
    }

    scanQrBtn.disabled = true;
    scanQrBtn.textContent = "Decoding QR...";

    qrResultBox.innerHTML = `
        <div class="result-placeholder">
            <div class="result-icon">⏳</div>
            <h3>Reading QR Code</h3>
            <p>Extracting information from your image...</p>
        </div>
    `;

    let imageURL = null;

    try {

        const image = new Image();

        imageURL = URL.createObjectURL(selectedQRFile);

        await new Promise((resolve, reject) => {

            image.onload = resolve;

            image.onerror = () => {
                reject(new Error("Unable to load the selected image."));
            };

            image.src = imageURL;

        });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        const imageData = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
        );

        const qrCode = jsQR(
            imageData.data,
            imageData.width,
            imageData.height,
            {
                inversionAttempts: "attemptBoth"
            }
        );

        if (!qrCode || !qrCode.data) {
            throw new Error(
                "No readable QR code was found. Please upload a clear QR code image."
            );
        }

        const extractedContent = qrCode.data.trim();

        if (!extractedContent) {
            throw new Error("The QR code contains no readable information.");
        }

        displayQRExtractedContent(extractedContent);

    } catch (error) {

        showQRMessage("QR Scan Failed", error.message);

    } finally {

        if (imageURL) {
            URL.revokeObjectURL(imageURL);
        }

        scanQrBtn.disabled = false;
        scanQrBtn.textContent = "Scan QR Code →";

    }

}


// ============================================================
// DISPLAY EXTRACTED QR CONTENT
// ============================================================

function displayQRExtractedContent(content) {

    qrResultBox.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "📷 QR Code Analysis Results";

    qrResultBox.appendChild(heading);

    addResultItem(
        qrResultBox,
        "QR Decoding Status",
        "Successfully Decoded",
        "badge-success"
    );

    addResultItem(
        qrResultBox,
        "Extracted Content",
        content,
        "badge-neutral"
    );

    let parsedURL = null;

    try {
        parsedURL = new URL(content);
    } catch (error) {
        parsedURL = null;
    }

    if (
        !parsedURL ||
        !["http:", "https:"].includes(parsedURL.protocol)
    ) {

        addResultItem(
            qrResultBox,
            "Content Type",
            "Not a standard HTTP/HTTPS website URL",
            "badge-warning"
        );

        const message = document.createElement("p");

        message.className = "result-description";

        message.textContent =
            "The QR code does not contain a standard website URL. " +
            "For safety, this content will not be opened automatically.";

        qrResultBox.appendChild(message);

        return;
    }

    addResultItem(
        qrResultBox,
        "Extracted Website",
        parsedURL.hostname,
        "badge-neutral"
    );

    const note = document.createElement("p");

    note.className = "result-description";
    note.style.marginTop = "15px";

    note.textContent =
        "The QR destination will now be checked by the URL security scanner. The website will not be opened.";

    qrResultBox.appendChild(note);

    // Analyze the URL without opening the website.
    analyzeExtractedQRURL(parsedURL.href);

}


// ============================================================
// ANALYZE EXTRACTED QR URL
// ============================================================

async function analyzeExtractedQRURL(url, button = null) {

    if (button) {
        button.disabled = true;
        button.textContent = "Analyzing URL...";
    }

    try {

        const response = await fetch(
            window.PHISHGUARD_API_BASE + "/api/scan-url",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    url: url
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "QR URL analysis failed."
            );
        }

        displayQRURLResults(data);

        recordURLScan(
            data.risk_level || "Unknown",
            data.url || url,
            "qr"
        );

    } catch (error) {

        showQRMessage(
            "QR URL Analysis Unavailable",
            error.message
        );

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = "Analyze Extracted URL →";
        }

    }

}


// ============================================================
// DISPLAY QR URL SECURITY RESULTS
// ============================================================

function displayQRURLResults(data) {

    qrResultBox.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "🛡️ QR Code URL Security Report";

    qrResultBox.appendChild(heading);

    addResultItem(
        qrResultBox,
        "QR Decoding",
        "Successful",
        "badge-success"
    );

    addResultItem(
        qrResultBox,
        "Extracted URL",
        data.url || "Not available",
        "badge-neutral"
    );

    addResultItem(
        qrResultBox,
        "Risk Score",
        String(data.risk_score ?? 0) + " / 100",
        "badge-neutral"
    );

    const riskLevel = String(data.risk_level || "Unknown");
    const riskLower = riskLevel.toLowerCase();

    let riskClass = "badge-success";

    if (riskLower.includes("high")) {
        riskClass = "badge-danger";
    } else if (riskLower.includes("medium")) {
        riskClass = "badge-warning";
    }

    addResultItem(
        qrResultBox,
        "QR Destination Risk Level",
        riskLevel,
        riskClass
    );

    addResultItem(
        qrResultBox,
        "Detection Method",
        data.scan_type || "Rule-based URL analysis",
        "badge-neutral"
    );

    const indicatorSection = document.createElement("div");
    indicatorSection.className = "result-item";

    const indicatorHeading = document.createElement("span");
    indicatorHeading.className = "result-label";
    indicatorHeading.textContent = "Suspicious URL Indicators";

    const indicatorList = document.createElement("div");
    indicatorList.className = "phrase-list";

    if (
        Array.isArray(data.indicators) &&
        data.indicators.length > 0
    ) {

        data.indicators.forEach(function (indicator) {

            const tag = document.createElement("span");
            tag.className = "phrase-tag";
            tag.textContent = indicator;

            indicatorList.appendChild(tag);

        });

    } else {

        const message = document.createElement("p");

        message.className = "no-phrases";
        message.textContent = "No suspicious URL patterns detected.";

        indicatorList.appendChild(message);

    }

    indicatorSection.appendChild(indicatorHeading);
    indicatorSection.appendChild(indicatorList);

    qrResultBox.appendChild(indicatorSection);

    const recommendationSection = document.createElement("div");
    recommendationSection.className = "result-item";

    const recommendationHeading = document.createElement("span");
    recommendationHeading.className = "result-label";
    recommendationHeading.textContent = "Security Recommendation";

    const recommendationText = document.createElement("p");
    recommendationText.className = "result-description";

    recommendationText.textContent =
        data.recommendation || "No recommendation available.";

    recommendationSection.appendChild(recommendationHeading);
    recommendationSection.appendChild(recommendationText);

    qrResultBox.appendChild(recommendationSection);

    const disclaimer = document.createElement("div");
    disclaimer.className = "result-disclaimer";

    disclaimer.textContent =
        "⚠️ QR scanning extracts encoded content and checks website URL patterns using rule-based analysis. " +
        "It does not verify live website reputation or guarantee website safety. Never open suspicious links.";

    qrResultBox.appendChild(disclaimer);

}


// ============================================================
// QR SCANNER ERROR MESSAGE
// ============================================================

function showQRMessage(title, message) {

    qrResultBox.innerHTML = "";

    const placeholder = document.createElement("div");
    placeholder.className = "result-placeholder";

    const icon = document.createElement("div");
    icon.className = "result-icon";
    icon.textContent = "⚠️";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const description = document.createElement("p");
    description.textContent = message;

    placeholder.appendChild(icon);
    placeholder.appendChild(heading);
    placeholder.appendChild(description);

    qrResultBox.appendChild(placeholder);

}


// ============================================================
// COMMON RESULT ITEM FUNCTION
// ============================================================

function addResultItem(container, label, value, badgeClass) {

    const item = document.createElement("div");
    item.className = "result-item";

    const title = document.createElement("span");
    title.className = "result-label";
    title.textContent = label;

    const badge = document.createElement("span");
    badge.className = "result-badge " + badgeClass;
    badge.textContent = String(value);

    item.appendChild(title);
    item.appendChild(badge);

    container.appendChild(item);

}


// ============================================================
// ESCAPE HTML
// ============================================================

function escapeHTML(value) {

    const element = document.createElement("div");

    element.textContent = String(value);

    return element.innerHTML;

}


// ============================================================
// PDF SECURITY REPORT DOWNLOAD
// ============================================================

const generatePdfBtn = document.getElementById("generatePdfBtn");
const pdfReportResult = document.getElementById("pdfReportResult");

if (generatePdfBtn) {
    generatePdfBtn.addEventListener("click", generateSecurityPDF);
}


function generateSecurityPDF() {

    try {

        if (
            !window.jspdf ||
            typeof window.jspdf.jsPDF !== "function"
        ) {
            throw new Error(
                "PDF library is unavailable. Check your internet connection, then refresh the page."
            );
        }

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF({
            unit: "mm",
            format: "a4"
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();

        const margin = 15;
        const usableWidth = pageWidth - margin * 2;

        let y = 18;

        const dashboard = getDashboardData();
        const history = getScanHistory();

        const generatedAt = new Date().toLocaleString();


        function ensureSpace(required = 10) {

            if (y + required > pageHeight - 15) {
                doc.addPage();
                y = 18;
            }

        }


        function heading(text) {

            ensureSpace(12);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(13);

            doc.text(String(text), margin, y);

            y += 7;

        }


        function line(label, value) {

            const text =
                `${label}: ${
                    value === undefined ||
                    value === null ||
                    value === ""
                        ? "Not available"
                        : value
                }`;

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);

            const wrapped = doc.splitTextToSize(
                text,
                usableWidth
            );

            ensureSpace(wrapped.length * 4.5 + 2);

            doc.text(wrapped, margin, y);

            y += wrapped.length * 4.5 + 2;

        }


        function paragraph(text) {

            if (!text) return;

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);

            const wrapped = doc.splitTextToSize(
                String(text),
                usableWidth
            );

            ensureSpace(wrapped.length * 4.5 + 2);

            doc.text(wrapped, margin, y);

            y += wrapped.length * 4.5 + 2;

        }


        // Report title

        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);

        doc.text("PhishGuard AI", margin, y);

        y += 8;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);

        doc.text(
            "Email, URL, QR Code and Email Header Security Report",
            margin,
            y
        );

        y += 6;

        doc.setFontSize(8);

        doc.text(
            `Generated: ${generatedAt}`,
            margin,
            y
        );

        y += 9;


        // Dashboard summary

        heading("1. Security Dashboard Summary");

        line("Total messages analyzed", dashboard.totalMessages);

        line("Suspicious / spam messages", dashboard.suspiciousMessages);

        line("Legitimate / ham messages", dashboard.legitimateMessages);

        line("Total URLs scanned", dashboard.totalURLs);

        line("High-risk URLs detected", dashboard.highRiskURLs);


        // Latest results

        heading("2. Latest Analysis Results");

        const resultSections = [
            ["Email Analysis", "result"],
            ["URL Analysis", "urlResult"],
            ["Email Header Analysis", "headerResult"],
            ["QR Code Analysis", "qrResult"]
        ];

        let foundResult = false;

        resultSections.forEach(([label, id]) => {

            const element = document.getElementById(id);

            if (!element) return;

            const content = (
                element.innerText ||
                element.textContent ||
                ""
            ).trim();

            if (
                !content ||
                /No .*Yet|Your .* will appear here/i.test(content)
            ) {
                return;
            }

            foundResult = true;

            heading(label);

            paragraph(content);

        });

        if (!foundResult) {

            paragraph(
                "No analysis results are currently displayed. Run an analysis to include its result in the report."
            );

        }


        // Scan history

        heading("3. Scan History");

        if (!history.length) {

            paragraph("No saved scan history is available.");

        } else {

            history.slice(0, 50).forEach((record, index) => {

                ensureSpace(16);

                line(
                    `${index + 1}. ${record.title || record.type || "Scan"}`,
                    record.result || "Not available"
                );

                line(
                    "Details",
                    record.summary || "Not available"
                );

                line(
                    "Date",
                    record.time || "Not available"
                );

            });

            if (history.length > 50) {

                paragraph(
                    `Only the latest 50 of ${history.length} saved records are included.`
                );

            }

        }


        // Limitations

        heading("4. Important Limitations");

        paragraph(
            "This report summarizes the results produced by the PhishGuard AI application. " +
            "Email classification is based on the trained model and its available training data. " +
            "Urgency detection and URL/header inspection use rule-based methods. " +
            "QR scanning extracts encoded content and checks website URL patterns; it does not open the destination. " +
            "Header inspection does not independently authenticate the sender or verify DNS records. " +
            "A low-risk result does not guarantee that a message or website is safe."
        );


        // Page numbers

        const pageCount = doc.getNumberOfPages();

        for (let page = 1; page <= pageCount; page++) {

            doc.setPage(page);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);

            doc.text(
                `PhishGuard AI | Page ${page} of ${pageCount}`,
                pageWidth - margin,
                pageHeight - 7,
                {
                    align: "right"
                }
            );

        }


        // Download

        doc.save(
            `PhishGuard_AI_Security_Report_${new Date().toISOString().slice(0, 10)}.pdf`
        );


        if (pdfReportResult) {

            pdfReportResult.textContent =
                "PDF security report downloaded successfully.";

            pdfReportResult.className = "result-disclaimer";

        }

    } catch (error) {

        console.error("PDF generation error:", error);

        if (pdfReportResult) {

            pdfReportResult.textContent =
                error.message || "Unable to generate PDF report.";

            pdfReportResult.className = "result-disclaimer";

        } else {

            alert(
                error.message || "Unable to generate PDF report."
            );

        }

    }

}


// ============================================================
// INITIALIZE DASHBOARD AND HISTORY
// ============================================================

updateDashboard();

updateScanHistory();

