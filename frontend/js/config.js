/*
 * PhishGuard AI - Backend API Configuration
 * Automatically selects local or production backend.
 */

const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

window.PHISHGUARD_API_BASE = isLocal
    ? "http://127.0.0.1:5000"
    : "https://phishguard-ai-production-861c2329.up.railway.app";
