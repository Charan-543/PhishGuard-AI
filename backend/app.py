import os
import time
import re
import ipaddress
from urllib.parse import urlparse, unquote
from email.parser import Parser
from email.policy import default
from email.utils import parseaddr

# Force TensorFlow to use CPU instead of attempting GPU initialization.
os.environ["CUDA_VISIBLE_DEVICES"] = "-1"

import tensorflow as tf

# Limit TensorFlow CPU usage for Render's free instance.
tf.config.threading.set_intra_op_parallelism_threads(2)
tf.config.threading.set_inter_op_parallelism_threads(1)

from flask import Flask, request, jsonify
from flask_cors import CORS

from routes.auth import auth_bp
from routes.chat import chat_bp


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

app = Flask(__name__)
CORS(app)
app.register_blueprint(auth_bp)
app.register_blueprint(chat_bp)

MAX_MESSAGE_LENGTH = 100000
MAX_URL_LENGTH = 2048
MAX_HEADER_LENGTH = 50000


# ==========================================
# MODEL CONFIGURATION
# ==========================================

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "models",
    "best_phishing_model_repaired.keras"
)

print("Loading PhishGuard AI BiLSTM model...")

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"Model file not found: {MODEL_PATH}"
    )

model = tf.keras.models.load_model(MODEL_PATH, compile=False)

print("BiLSTM model loaded successfully!")


# ==========================================
# TEXT NORMALIZATION
# ==========================================

def normalize_text(text):

    text = str(text).lower()

    text = re.sub(r"\s+", " ", text)

    return text.strip()


# ==========================================
# PSYCHOLOGICAL MANIPULATION DICTIONARY
# ==========================================

PSYCHOLOGICAL_PATTERNS = {

    "Urgency": {
        "description": (
            "The message pressures the recipient "
            "to act quickly without taking time to verify it."
        ),
        "phrases": [
            "urgent",
            "immediately",
            "act now",
            "limited time",
            "within 24 hours",
            "final warning",
            "respond now",
            "verify immediately",
            "immediate action required",
            "urgent action required",
            "last chance",
            "time is running out",
            "act quickly",
            "expires today",
            "do it now",
            "action required"
        ]
    },

    "Fear": {
        "description": (
            "The message uses fear of account loss, "
            "financial loss or negative consequences."
        ),
        "phrases": [
            "account suspended",
            "account blocked",
            "account will be closed",
            "account will be locked",
            "permanently suspended",
            "unauthorized access",
            "security threat",
            "security breach",
            "account closure",
            "lose access",
            "account terminated",
            "legal action",
            "your account is at risk"
        ]
    },

    "Authority": {
        "description": (
            "The message uses official-sounding language "
            "or claims to represent an organization."
        ),
        "phrases": [
            "official notification",
            "security department",
            "bank security team",
            "government authority",
            "tax department",
            "account verification team",
            "customer support team",
            "official warning",
            "administrator",
            "compliance department"
        ]
    },

    "Financial Pressure": {
        "description": (
            "The message pressures the recipient "
            "to make a payment or respond to a financial claim."
        ),
        "phrases": [
            "payment required",
            "pay immediately",
            "amount debited",
            "money deducted",
            "payment failed",
            "pending payment",
            "claim your cashback",
            "bank account blocked",
            "transaction failed",
            "unauthorized transaction",
            "refund pending",
            "pay now",
            "transfer money",
            "upi payment"
        ]
    },

    "Threat": {
        "description": (
            "The message threatens negative consequences "
            "if the recipient does not follow instructions."
        ),
        "phrases": [
            "legal action will be taken",
            "account permanently deleted",
            "account will be terminated",
            "you will be penalized",
            "your account will be closed",
            "failure to comply",
            "service will be terminated",
            "face legal consequences",
            "account will be permanently blocked"
        ]
    },

    "Reward Manipulation": {
        "description": (
            "The message uses attractive rewards or prizes "
            "to encourage the recipient to respond."
        ),
        "phrases": [
            "you have won",
            "claim your prize",
            "claim your reward",
            "free gift",
            "cashback offer",
            "lucky winner",
            "exclusive reward",
            "congratulations winner",
            "claim your bonus",
            "you are selected",
            "free money"
        ]
    },

    "Curiosity": {
        "description": (
            "The message attempts to attract attention "
            "through curiosity or hidden information."
        ),
        "phrases": [
            "important information",
            "see what happens",
            "you have a notification",
            "secret offer",
            "special announcement",
            "exclusive information",
            "check this immediately"
        ]
    }

}


# ==========================================
# CREDENTIAL THEFT PATTERNS
# ==========================================

CREDENTIAL_PATTERNS = [

    "share your password",
    "send your password",
    "enter your password",
    "verify your password",
    "confirm your password",
    "share your otp",
    "send your otp",
    "enter your otp",
    "provide your otp",
    "one time password",
    "verification code",
    "share your pin",
    "enter your pin",
    "bank details",
    "credit card details",
    "debit card details",
    "card number",
    "cvv",
    "internet banking password",
    "login credentials",
    "confirm your identity",
    "verify your identity"
]


# ==========================================
# SUSPICIOUS PHRASE DATABASE
# ==========================================

SUSPICIOUS_PHRASE_DATABASE = {

    "Credential Theft": [
        "share your password",
        "send your password",
        "enter your password",
        "verify your password",
        "share your otp",
        "send your otp",
        "enter your otp",
        "provide your otp",
        "bank details",
        "credit card details",
        "debit card details",
        "share your pin",
        "login credentials",
        "confirm your identity",
        "verify your identity"
    ],

    "Account Manipulation": [
        "account suspended",
        "account will be suspended",
        "account has been suspended",
        "account blocked",
        "account closure",
        "reset your password",
        "password expired",
        "unusual activity",
        "unauthorized access",
        "verify your account",
        "account verification"
    ],

    "Financial Manipulation": [
        "amount debited",
        "amount deducted",
        "money deducted",
        "unexpected transaction",
        "unauthorized transaction",
        "transaction not done by you",
        "if not you",
        "tap to block",
        "click to block",
        "block this transaction",
        "confirm your payment",
        "payment verification",
        "claim your cashback"
    ],

    "Suspicious Instructions": [
        "click here",
        "click the link",
        "click immediately",
        "reply yes",
        "respond immediately",
        "verify immediately",
        "limited time offer",
        "final warning",
        "last chance",
        "claim your prize",
        "claim your reward",
        "send your bank details"
    ]

}


# ==========================================
# TEXT MATCHING HELPER
# ==========================================

def find_phrases(text, phrases):

    normalized = normalize_text(text)

    detected = []

    for phrase in phrases:

        phrase_lower = normalize_text(phrase)

        pattern = (
            r"(?<!\w)"
            + re.escape(phrase_lower)
            + r"(?!\w)"
        )

        if re.search(pattern, normalized):

            detected.append(phrase)

    return detected



# ==========================================
# CONTEXT-AWARE CREDENTIAL REQUEST DETECTION
# ==========================================

def detect_credential_requests(text):

    detected = []

    credential_terms = {
        "password": r"\bpassword\b",
        "otp": r"\b(?:otp|one[\s-]*time password)\b",
        "username": r"\busername\b",
        "pin": r"\bpin\b",
        "verification code": r"\bverification code\b",
        "registered mobile number": r"\b(?:registered )?mobile number\b",
        "bank details": r"\bbank details\b",
        "card number": r"\bcard number\b",
        "cvv": r"\bcvv\b",
        "login credentials": r"\blogin credentials\b"
    }

    request_pattern = re.compile(
        r"\b(?:confirm|provide|enter|share|send|submit|"
        r"type|disclose|supply|reply with)\b",
        re.IGNORECASE
    )

    warning_pattern = re.compile(
        r"\b(?:never|do not|don't|should not|shouldn't|"
        r"must not|mustn't|avoid)\b",
        re.IGNORECASE
    )

    lines = str(text).splitlines()

    request_context = False
    context_lines_remaining = 0

    for line in lines:

        current_line = normalize_text(line)

        if not current_line:
            continue

        # Ignore protective warnings on this line.
        if warning_pattern.search(current_line):
            continue

        # Preserve existing phrase detection.
        existing_matches = find_phrases(
            current_line,
            CREDENTIAL_PATTERNS
        )

        for match in existing_matches:
            if match not in detected:
                detected.append(match)

        # Detect explicit requests.
        if request_pattern.search(current_line):
            request_context = True
            context_lines_remaining = 6

        elif re.search(
            r"\b(?:confirm|provide|submit|share|send)\s+"
            r"(?:your|the|following|these|all)\s*:?\s*$",
            current_line
        ):
            request_context = True
            context_lines_remaining = 6

        # Detect credential terms in the request context.
        if request_context:

            for label, pattern in credential_terms.items():

                if re.search(pattern, current_line):

                    if label not in detected:
                        detected.append(label)

            context_lines_remaining -= 1

            if context_lines_remaining <= 0:
                request_context = False

    return detected


# ==========================================
# PSYCHOLOGICAL MANIPULATION ANALYSIS
# ==========================================

def analyze_psychological_manipulation(text):

    results = []

    detected_categories = []

    total_matches = 0

    for category, details in PSYCHOLOGICAL_PATTERNS.items():

        matches = find_phrases(
            text,
            details["phrases"]
        )

        if matches:

            detected_categories.append(category)

            total_matches += len(matches)

            if len(matches) >= 3:

                intensity = "High"

            elif len(matches) == 2:

                intensity = "Medium"

            else:

                intensity = "Low"

            results.append({

                "category": category,

                "intensity": intensity,

                "detected_phrases": matches,

                "description": details["description"]

            })

    if total_matches >= 5:

        overall_level = "High"

    elif total_matches >= 2:

        overall_level = "Medium"

    elif total_matches == 1:

        overall_level = "Low"

    else:

        overall_level = "Not Detected"

    return {

        "overall_level": overall_level,

        "total_detected": total_matches,

        "categories_detected": detected_categories,

        "details": results

    }


# ==========================================
# SUSPICIOUS PHRASE ANALYSIS
# ==========================================

def analyze_suspicious_phrases(text):

    results = []

    for category, phrases in SUSPICIOUS_PHRASE_DATABASE.items():

        matches = find_phrases(
            text,
            phrases
        )

        for phrase in matches:

            results.append({

                "phrase": phrase,

                "category": category,

                "explanation": (
                    "This phrase may indicate suspicious "
                    "instructions or manipulation. "
                    "Its meaning should be evaluated in context."
                )

            })

    return results


def highlight_suspicious_phrases(text):

    results = analyze_suspicious_phrases(text)

    return list(dict.fromkeys(
        item["phrase"] for item in results
    ))


# ==========================================
# URL EXTRACTION FROM MESSAGE
# ==========================================

def extract_urls(text):

    pattern = re.compile(
        r"(?i)\b(?:https?://|www\.)[^\s<>\"']+"
    )

    matches = pattern.findall(text)

    cleaned = []

    for item in matches:

        item = item.rstrip(".,!?;:)]}")

        if item and item not in cleaned:

            cleaned.append(item)

    return cleaned


# ==========================================
# MESSAGE INTELLIGENCE
# ==========================================

def analyze_message_intelligence(text):

    normalized = normalize_text(text)

    credential_requests = detect_credential_requests(text)

    urls = extract_urls(text)

    payment_indicators = find_phrases(
        normalized,
        [
            "send money",
            "transfer money",
            "make payment",
            "pay immediately",
            "payment required",
            "upi payment",
            "bank transfer",
            "claim your refund",
            "refund pending",
            "amount debited",
            "money deducted"
        ]
    )

    attachment_indicators = find_phrases(
        normalized,
        [
            "open the attachment",
            "download the attachment",
            "attached file",
            "open attached document",
            "download this file",
            "enable macros",
            "invoice attached",
            "document attached"
        ]
    )

    return {

        "extracted_urls": urls,

        "url_count": len(urls),

        "credential_requests": credential_requests,

        "credential_request_detected": bool(
            credential_requests
        ),

        "payment_indicators": payment_indicators,

        "attachment_indicators": attachment_indicators,

        "message_length": len(text),

        "word_count": len(text.split())

    }


# ==========================================
# THREAT CATEGORY CLASSIFICATION
# ==========================================

def classify_threat_categories(
    text,
    psychological,
    intelligence,
    suspicious_phrases
):

    normalized = normalize_text(text)

    categories = []

    credential_patterns = (
        intelligence["credential_requests"]
    )

    if credential_patterns:

        categories.append({

            "category": "Credential Theft Indicators",

            "reason": (
                "The message requests or mentions sensitive "
                "authentication information."
            ),

            "evidence": credential_patterns

        })

    if intelligence["payment_indicators"]:

        categories.append({

            "category": "Financial Fraud Indicators",

            "reason": (
                "The message contains payment or "
                "financial-pressure language."
            ),

            "evidence": intelligence["payment_indicators"]

        })

    account_patterns = find_phrases(
        normalized,
        [
            "account suspended",
            "account blocked",
            "verify your account",
            "account verification",
            "password expired",
            "unusual activity",
            "unauthorized access"
        ]
    )

    if account_patterns:

        categories.append({

            "category": "Account Impersonation Indicators",

            "reason": (
                "The message uses account-security or "
                "verification-related language."
            ),

            "evidence": account_patterns

        })

    reward_patterns = (
        psychological["details"]
    )

    reward_detected = [
        item for item in reward_patterns
        if item["category"] == "Reward Manipulation"
    ]

    if reward_detected:

        categories.append({

            "category": "Reward Scam Indicators",

            "reason": (
                "The message uses prize or reward-related "
                "language that may encourage unsafe actions."
            ),

            "evidence": reward_detected[0]["detected_phrases"]

        })

    threat_patterns = find_phrases(
        normalized,
        [
            "legal action",
            "account permanently deleted",
            "failure to comply",
            "face legal consequences",
            "account will be terminated"
        ]
    )

    if threat_patterns:

        categories.append({

            "category": "Threat-Based Manipulation",

            "reason": (
                "The message contains language threatening "
                "negative consequences."
            ),

            "evidence": threat_patterns

        })

    if intelligence["extracted_urls"]:

        categories.append({

            "category": "Link-Based Risk Indicators",

            "reason": (
                "The message contains web links that "
                "should be inspected before opening."
            ),

            "evidence": intelligence["extracted_urls"]

        })

    return categories


# ==========================================
# EXPLAINABLE TEXT ANALYSIS
# ==========================================

def generate_explanation(
    label,
    psychological,
    intelligence,
    suspicious_phrases
):

    explanations = []

    if label == "Spam / Suspicious":

        explanations.append(
            "The BiLSTM model classified the message as suspicious "
            "based on learned text patterns."
        )

    else:

        explanations.append(
            "The BiLSTM model classified the message as likely legitimate "
            "based on learned text patterns. This does not guarantee safety."
        )

    if suspicious_phrases:

        explanations.append(
            "Suspicious language patterns were identified: "
            + ", ".join(suspicious_phrases[:5])
            + "."
        )

    if psychological["categories_detected"]:

        explanations.append(
            "Possible psychological manipulation techniques detected: "
            + ", ".join(
                psychological["categories_detected"]
            )
            + "."
        )

    if intelligence["credential_request_detected"]:

        explanations.append(
            "The message contains language requesting sensitive "
            "authentication information."
        )

    if intelligence["extracted_urls"]:

        explanations.append(
            f"The message contains {len(intelligence['extracted_urls'])} "
            "web link(s). Inspect them before opening."
        )

    if len(explanations) == 1:

        explanations.append(
            "No additional indicators were identified by the "
            "current rule-based text checks."
        )

    return explanations


# ==========================================
# THREAT RISK ASSESSMENT
# ==========================================

def calculate_threat_risk(
    prediction,
    suspicious_phrases,
    psychological,
    intelligence,
    threat_categories
):

    breakdown = []

    score = 0

    # --------------------------------------
    # MODEL CLASSIFICATION CONTRIBUTION
    # --------------------------------------

    if prediction >= 0.5:

        model_component = min(
            25,
            round((prediction - 0.5) * 50, 2)
        )

        score += model_component

        breakdown.append({

            "factor": "BiLSTM suspicious classification",

            "score": model_component,

            "maximum": 25

        })

    # --------------------------------------
    # SUSPICIOUS PHRASES
    # --------------------------------------

    phrase_component = min(
        20,
        len(suspicious_phrases) * 4
    )

    score += phrase_component

    breakdown.append({

        "factor": "Suspicious language patterns",

        "score": phrase_component,

        "maximum": 20

    })

    # --------------------------------------
    # CREDENTIAL REQUESTS
    # --------------------------------------

    credential_component = 0

    if intelligence["credential_request_detected"]:

        credential_component = 25

    score += credential_component

    breakdown.append({

        "factor": "Sensitive information requests",

        "score": credential_component,

        "maximum": 25

    })

    # --------------------------------------
    # PSYCHOLOGICAL MANIPULATION
    # --------------------------------------

    manipulation_component = min(
        15,
        psychological["total_detected"] * 3
    )

    score += manipulation_component

    breakdown.append({

        "factor": "Psychological manipulation indicators",

        "score": manipulation_component,

        "maximum": 15

    })

    # --------------------------------------
    # THREAT CATEGORIES
    # --------------------------------------

    category_component = min(
        15,
        len(threat_categories) * 3
    )

    score += category_component

    breakdown.append({

        "factor": "Additional threat indicators",

        "score": category_component,

        "maximum": 15

    })

    score = min(
        100,
        round(score, 2)
    )

    if score >= 60:

        level = "High Risk"

    elif score >= 30:

        level = "Medium Risk"

    else:

        level = "Low Risk"

    return {

        "score": score,

        "level": level,

        "breakdown": breakdown

    }


# ==========================================
# USER-FRIENDLY RECOMMENDATIONS
# ==========================================

def generate_recommendations(
    risk,
    intelligence,
    psychological
):

    recommendations = []

    if risk["level"] == "High Risk":

        recommendations.append(
            "Do not click links or follow instructions "
            "until the message has been independently verified."
        )

    elif risk["level"] == "Medium Risk":

        recommendations.append(
            "Be cautious and verify the sender through "
            "an official communication channel."
        )

    else:

        recommendations.append(
            "No major warning signs were identified by the "
            "current checks. Continue to use caution."
        )

    if intelligence["credential_request_detected"]:

        recommendations.append(
            "Never share passwords, OTPs, PINs or CVV details "
            "through an unexpected message."
        )

    if intelligence["extracted_urls"]:

        recommendations.append(
            "Inspect extracted URLs before opening them. "
            "Do not trust a link simply because it uses HTTPS."
        )

    if psychological["overall_level"] in ["High", "Medium"]:

        recommendations.append(
            "Do not allow threatening or urgent language "
            "to pressure you into taking immediate action."
        )

    if intelligence["attachment_indicators"]:

        recommendations.append(
            "Do not open unexpected attachments. "
            "Verify them with the sender through a trusted channel."
        )

    recommendations.append(
        "If the message claims to come from a bank or service, "
        "contact the organization using its official website or app."
    )

    return list(dict.fromkeys(recommendations))


# ==========================================
# ADVANCED EMAIL ANALYSIS ENGINE
# ==========================================

def calculate_final_security_verdict(
    phishing_label,
    risk,
    psychological,
    intelligence,
    suspicious_phrases
):
    risk_score = risk["score"]

    credential_detected = intelligence.get(
        "credential_request_detected", False
    )

    urgency_level = psychological.get(
        "overall_level", "Low"
    )

    strong_credential_evidence = (
        credential_detected
        and (
            urgency_level in ["High", "Medium"]
            or bool(suspicious_phrases)
        )
    )

    if (
        risk_score >= 60
        or strong_credential_evidence
    ):
        return {
            "verdict": "Likely Suspicious",
            "status": "Suspicious",
            "reason": (
                "The analysis detected strong suspicious indicators "
                "that require careful verification."
            )
        }

    if risk_score >= 30:
        return {
            "verdict": "Caution - Review Carefully",
            "status": "Caution",
            "reason": (
                "Some risk indicators were detected. Verify the sender "
                "and message before taking action."
            )
        }

    return {
        "verdict": "No Strong Indicators Detected",
        "status": "Low Concern",
        "reason": (
            "The analysis did not identify strong suspicious indicators. "
            "This does not guarantee that the message is safe."
        )
    }


def perform_email_analysis(email_text):

    analysis_started = time.perf_counter()
    print('[ANALYSIS] Email analysis started.', flush=True)

    # --------------------------------------
    # BI-LSTM MODEL PREDICTION
    # --------------------------------------

    stage_started = time.perf_counter()

    print('[ANALYSIS] Creating TensorFlow input...', flush=True)
    input_tensor = tf.constant([email_text], dtype=tf.string)
    print('[ANALYSIS] TensorFlow input created.', flush=True)

    print('[ANALYSIS] Starting BiLSTM model execution...', flush=True)
    model_output = model(input_tensor, training=False)
    print('[ANALYSIS] BiLSTM model execution returned.', flush=True)

    print('[ANALYSIS] Converting model output...', flush=True)
    prediction = float(model_output.numpy().reshape(-1)[0])

    print('[ANALYSIS] Model output converted.', flush=True)
    print(f'[ANALYSIS] BiLSTM prediction completed in {time.perf_counter() - stage_started:.2f} seconds.', flush=True)

    if not 0 <= prediction <= 1:

        raise ValueError(
            "The model returned an unexpected prediction value."
        )

    phishing_label = (
        "Spam / Suspicious"
        if prediction >= 0.5
        else "Legitimate / Ham"
    )

    confidence = (
        prediction
        if prediction >= 0.5
        else 1 - prediction
    )

    # --------------------------------------
    # PSYCHOLOGICAL ANALYSIS
    # --------------------------------------

    stage_started = time.perf_counter()
    psychological = analyze_psychological_manipulation(
        email_text
    )

    print(f'[ANALYSIS] Psychological analysis: {time.perf_counter() - stage_started:.2f} seconds.', flush=True)

    # --------------------------------------
    # SUSPICIOUS PHRASE ANALYSIS
    # --------------------------------------

    stage_started = time.perf_counter()
    suspicious_details = analyze_suspicious_phrases(
        email_text
    )

    suspicious_phrases = [
        item["phrase"]
        for item in suspicious_details
    ]

    print(f'[ANALYSIS] Suspicious phrase analysis: {time.perf_counter() - stage_started:.2f} seconds.', flush=True)

    # --------------------------------------
    # MESSAGE INTELLIGENCE
    stage_started = time.perf_counter()
    # --------------------------------------

    intelligence = analyze_message_intelligence(
        email_text
    )

    print(f'[ANALYSIS] Message intelligence: {time.perf_counter() - stage_started:.2f} seconds.', flush=True)

    # --------------------------------------
    # THREAT CATEGORY ANALYSIS
    # --------------------------------------

    stage_started = time.perf_counter()
    threat_categories = classify_threat_categories(
        email_text,
        psychological,
        intelligence,
        suspicious_phrases
    )

    print(f"[ANALYSIS] Threat category analysis: {time.perf_counter() - stage_started:.2f} seconds.", flush=True)

    # --------------------------------------
    # URGENCY LABEL
    # --------------------------------------

    urgency_label = {
        "High": "High Urgency",
        "Medium": "Moderate Urgency",
        "Low": "Low Urgency",
        "Not Detected": "Low Urgency"
    }[psychological["overall_level"]]

    urgency_phrases = []

    for item in psychological["details"]:

        urgency_phrases.extend(
            item["detected_phrases"]
        )

    # --------------------------------------
    # RISK ASSESSMENT
    # --------------------------------------

    stage_started = time.perf_counter()
    risk = calculate_threat_risk(
        prediction,
        suspicious_phrases,
        psychological,
        intelligence,
        threat_categories
    )

    print(f"[ANALYSIS] Risk assessment: {time.perf_counter() - stage_started:.2f} seconds.", flush=True)

    # --------------------------------------
    # FINAL SECURITY VERDICT
    # --------------------------------------

    stage_started = time.perf_counter()
    final_verdict = calculate_final_security_verdict(
        phishing_label,
        risk,
        psychological,
        intelligence,
        suspicious_phrases
    )

    print(f"[ANALYSIS] Final verdict: {time.perf_counter() - stage_started:.2f} seconds.", flush=True)


    # --------------------------------------
    # EXPLANATION
    # --------------------------------------

    explanations = generate_explanation(
        phishing_label,
        psychological,
        intelligence,
        suspicious_phrases
    )

    # --------------------------------------
    # RECOMMENDATIONS
    # --------------------------------------

    recommendations = generate_recommendations(
        risk,
        intelligence,
        psychological
    )

    # --------------------------------------
    # FINAL RESULT
    # --------------------------------------

    print(f"[ANALYSIS] Total analysis completed in {time.perf_counter() - analysis_started:.2f} seconds.", flush=True)
    return {

        # EXISTING FRONTEND FIELDS

        "phishing_label": phishing_label,

        "confidence": round(
            confidence * 100,
            2
        ),

        "urgency_label": urgency_label,

        "urgency_phrases": urgency_phrases,

        "suspicious_phrases": suspicious_phrases,

        "explanation": " ".join(explanations),

        # NEW ANALYSIS FIELDS

        "model_analysis": {

            "model_name": "BiLSTM",

            "prediction_score": round(
                prediction * 100,
                2
            ),

            "classification": phishing_label,

            "confidence": round(
                confidence * 100,
                2
            ),

            "threshold": 50

        },

        "threat_assessment": {

            "risk_score": risk["score"],

            "risk_level": risk["level"],

            "risk_breakdown": risk["breakdown"]

        },

        "final_security_verdict": final_verdict,


        "psychological_analysis": psychological,

        "suspicious_phrase_analysis": suspicious_details,

        "threat_categories": threat_categories,

        "message_intelligence": intelligence,

        "detailed_explanations": explanations,

        "recommendations": recommendations,

        "analysis_metadata": {

            "model_type": "Deep Learning - BiLSTM",

            "rule_based_analysis": True,

            "explainability_type": (
                "Detected text indicators and rule-based explanations; "
                "not model-level feature attribution."
            ),

            "model_confidence_note": (
                "The confidence value is derived from the model's "
                "sigmoid output and is not necessarily a calibrated "
                "probability of phishing."
            ),

            "risk_score_note": (
                "The risk score is a heuristic indicator, not a "
                "statistically calibrated probability. It should not "
                "be interpreted as a confirmed phishing verdict."
            )

        },

        "disclaimer": (
            "PhishGuard AI provides automated text analysis. "
            "Predictions and risk indicators may contain errors. "
            "A low-risk result does not guarantee that a message is safe."
        )

    }


# ==========================================
# URL SECURITY SCANNER
# ==========================================

def scan_url(url):

    indicators = []

    risk_score = 0

    original_url = url.strip()

    if not re.match(
        r"^[a-zA-Z][a-zA-Z0-9+.-]*://",
        original_url
    ):

        parsed_input = "https://" + original_url

    else:

        parsed_input = original_url

    try:

        parsed = urlparse(parsed_input)

        hostname = parsed.hostname

        if parsed.scheme not in ["http", "https"]:

            return {
                "error": "Only HTTP and HTTPS URLs are supported."
            }

        if not hostname:

            return {
                "error": "Please enter a valid website URL."
            }

        hostname = hostname.lower()

        if parsed.scheme == "http":

            risk_score += 15

            indicators.append(
                "The URL uses HTTP instead of HTTPS."
            )

        else:

            indicators.append(
                "The URL uses HTTPS. This encrypts the connection but does not prove the website is trustworthy."
            )

        try:

            ipaddress.ip_address(hostname)

            risk_score += 25

            indicators.append(
                "The website uses an IP address instead of a normal domain name."
            )

        except ValueError:

            pass

        shorteners = [
            "bit.ly",
            "tinyurl.com",
            "t.co",
            "is.gd",
            "cutt.ly",
            "rb.gy",
            "shorturl.at",
            "ow.ly"
        ]

        if hostname in shorteners:

            risk_score += 20

            indicators.append(
                "The URL uses a shortened link that hides its final destination."
            )

        suspicious_domain_words = [
            "verify",
            "secure",
            "login",
            "signin",
            "account",
            "update",
            "banking",
            "wallet",
            "confirm",
            "password",
            "authentication",
            "support"
        ]

        matched_words = [
            word for word in suspicious_domain_words
            if word in hostname
        ]

        if matched_words:

            risk_score += min(
                20,
                len(matched_words) * 5
            )

            indicators.append(
                "Potentially deceptive security-related words found in the domain: "
                + ", ".join(matched_words)
            )

        if "@" in parsed.netloc:

            risk_score += 25

            indicators.append(
                "The URL contains an @ symbol in its authority section."
            )

        domain_parts = hostname.split(".")

        if len(domain_parts) >= 5:

            risk_score += 15

            indicators.append(
                "The domain contains an unusually large number of subdomains."
            )

        if hostname.count("-") >= 3:

            risk_score += 10

            indicators.append(
                "The domain contains multiple hyphens."
            )

        if len(original_url) > 100:

            risk_score += 10

            indicators.append(
                "The URL is unusually long."
            )

        decoded_url = unquote(original_url)

        if re.search(r"%[0-9a-fA-F]{2}", original_url):

            if any(
                character in decoded_url
                for character in ["@", "\\", "<", ">"]
            ):

                risk_score += 15

                indicators.append(
                    "The URL contains encoded characters that may obscure its structure."
                )

        port = parsed.port

        if port and port not in [80, 443]:

            risk_score += 10

            indicators.append(
                "The URL uses a non-standard web port."
            )

        risk_score = min(risk_score, 100)

        if risk_score >= 50:

            risk_level = "High Risk"

        elif risk_score >= 25:

            risk_level = "Medium Risk"

        else:

            risk_level = "Low Risk"

        if not indicators:

            indicators.append(
                "No obvious suspicious URL patterns were detected by the local checks."
            )

        return {

            "url": original_url,

            "risk_score": risk_score,

            "risk_level": risk_level,

            "indicators": indicators,

            "recommendation": (
                "Avoid opening this link until its destination "
                "and authenticity are independently verified."
                if risk_score >= 25
                else
                "No obvious warning signs were detected. "
                "Still verify the website before sharing sensitive information."
            ),

            "scan_type": "Rule-based URL analysis"

        }

    except ValueError:

        return {
            "error": "The URL contains an invalid port or address."
        }

    except Exception as error:

        print("URL scanning error:", str(error))

        return {
            "error": "Unable to analyze this URL."
        }


# ==========================================
# EMAIL HEADER HELPER FUNCTIONS
# ==========================================

def extract_email_address(header_value):

    if not header_value:

        return "", ""

    _, address = parseaddr(str(header_value))

    address = address.strip().lower()

    if "@" not in address:

        return address, ""

    local_part, domain = address.rsplit("@", 1)

    domain = domain.strip().strip(".").lower()

    if not local_part or not domain:

        return address, ""

    return address, domain


def get_header_address(message, header_name):

    values = message.get_all(header_name, [])

    if not values:

        return "", ""

    return extract_email_address(values[0])


def get_authentication_status(authentication_headers, method):

    pattern = re.compile(
        r"\b" + re.escape(method) +
        r"\s*=\s*(pass|fail|softfail|neutral|none|temperror|permerror)\b",
        re.IGNORECASE
    )

    statuses = []

    for header in authentication_headers:

        matches = pattern.findall(str(header))

        for match in matches:

            status = match.lower()

            if status not in statuses:

                statuses.append(status)

    if not statuses:

        return "Not present"

    return ", ".join(statuses)


# ==========================================
# EMAIL HEADER ANALYZER
# ==========================================

def analyze_email_headers(raw_headers):

    try:

        message = Parser(policy=default).parsestr(
            raw_headers + "\n\n"
        )

        from_address, from_domain = get_header_address(
            message,
            "From"
        )

        reply_to, reply_to_domain = get_header_address(
            message,
            "Reply-To"
        )

        return_path, return_path_domain = get_header_address(
            message,
            "Return-Path"
        )

        authentication_headers = message.get_all(
            "Authentication-Results",
            []
        )

        spf_status = get_authentication_status(
            authentication_headers,
            "spf"
        )

        dkim_status = get_authentication_status(
            authentication_headers,
            "dkim"
        )

        dmarc_status = get_authentication_status(
            authentication_headers,
            "dmarc"
        )

        received_headers = message.get_all(
            "Received",
            []
        )

        indicators = []

        risk_score = 0

        if not from_address:

            risk_score += 20

            indicators.append(
                "A valid From email address could not be identified."
            )

        if reply_to_domain and from_domain:

            if reply_to_domain != from_domain:

                risk_score += 25

                indicators.append(
                    "The Reply-To domain differs from the From domain."
                )

            else:

                indicators.append(
                    "The Reply-To and From domains match."
                )

        elif not reply_to:

            indicators.append(
                "No Reply-To header was provided."
            )

        if return_path_domain and from_domain:

            if return_path_domain != from_domain:

                risk_score += 15

                indicators.append(
                    "The Return-Path domain differs from the From domain. "
                    "This can occur legitimately in mailing services."
                )

            else:

                indicators.append(
                    "The Return-Path and From domains match."
                )

        elif not return_path:

            indicators.append(
                "No Return-Path address was provided."
            )

        authentication_statuses = {

            "SPF": spf_status,

            "DKIM": dkim_status,

            "DMARC": dmarc_status

        }

        if not authentication_headers:

            indicators.append(
                "No Authentication-Results header was provided."
            )

        else:

            for method, status_text in authentication_statuses.items():

                if status_text == "Not present":

                    indicators.append(
                        method + " result was not present in the supplied headers."
                    )

                    continue

                statuses = [
                    value.strip()
                    for value in status_text.split(",")
                ]

                for status in statuses:

                    if status == "fail":

                        if method == "DMARC":

                            risk_score += 25

                        elif method == "SPF":

                            risk_score += 15

                        else:

                            risk_score += 10

                        indicators.append(
                            method + " authentication result reports FAIL."
                        )

                    elif status == "softfail":

                        risk_score += 10

                        indicators.append(
                            method + " authentication result reports SOFTFAIL."
                        )

                    elif status == "temperror":

                        indicators.append(
                            method + " authentication result reports TEMPERROR."
                        )

                    elif status == "permerror":

                        indicators.append(
                            method + " authentication result reports PERMERROR."
                        )

                    elif status == "pass":

                        indicators.append(
                            method + " authentication result reports PASS."
                        )

                    else:

                        indicators.append(
                            method + " authentication result: " + status.upper()
                        )

        received_count = len(received_headers)

        if received_count == 0:

            indicators.append(
                "No Received headers were found in the supplied header text."
            )

        else:

            indicators.append(
                str(received_count)
                + " Received header(s) found. Their presence alone does not prove the route is trustworthy."
            )

        risk_score = min(
            risk_score,
            100
        )

        if risk_score >= 50:

            risk_level = "High Risk"

        elif risk_score >= 25:

            risk_level = "Medium Risk"

        else:

            risk_level = "Low Risk"

        if risk_score >= 50:

            recommendation = (
                "Treat this email as potentially risky. "
                "Do not reply, open attachments or follow links "
                "until the sender is independently verified."
            )

        elif risk_score >= 25:

            recommendation = (
                "Review the domain mismatches and authentication results. "
                "Verify the sender using an official communication channel."
            )

        else:

            recommendation = (
                "No major warning signs were identified by these header checks. "
                "This does not prove the email is genuine or safe."
            )

        return {

            "from": from_address or "Not available",

            "from_domain": from_domain or "Not available",

            "reply_to": reply_to or "Not available",

            "reply_to_domain": reply_to_domain or "Not available",

            "return_path": return_path or "Not available",

            "return_path_domain": return_path_domain or "Not available",

            "authentication": authentication_statuses,

            "received_count": received_count,

            "risk_score": risk_score,

            "risk_level": risk_level,

            "indicators": indicators,

            "recommendation": recommendation,

            "analysis_type": "Rule-based email header inspection",

            "disclaimer": (
                "This tool only inspects the header text supplied by the user. "
                "It does not independently verify sender identity, DNS records, "
                "SPF, DKIM, DMARC or the authenticity of the email."
            )

        }

    except Exception as error:

        print("Email header analysis error:", str(error))

        return {
            "error": "Unable to parse the supplied email headers."
        }


# ==========================================
# HOME ROUTE
# ==========================================

@app.route("/")
def home():

    return jsonify({

        "message": "PhishGuard AI API is running!",

        "status": "success",

        "version": "2.0"

    })


# ==========================================
# HEALTH CHECK
# ==========================================

@app.route("/api/health")
def health():

    return jsonify({

        "status": "healthy",

        "project": (
            "Deep Learning-Based Phishing Email Detection "
            "and Psychological Urgency Manipulation Tone Classifier"
        ),

        "version": "2.0",

        "model": "BiLSTM",

        "features": [

            "Deep Learning Email Classification",

            "Prediction Confidence",

            "Threat Risk Assessment",

            "Psychological Manipulation Analysis",

            "Suspicious Phrase Intelligence",

            "Threat Category Classification",

            "Credential Request Detection",

            "Financial Pressure Detection",

            "URL Extraction",

            "Email Content Intelligence",

            "URL Security Scanner",

            "Email Header Analyzer"

        ]

    })


# ==========================================
# ADVANCED EMAIL ANALYSIS API
# ==========================================

@app.route("/api/analyze", methods=["POST"])
def analyze_email():

    try:

        data = request.get_json(silent=True) or {}

        email_text = data.get("email", "")

        if not isinstance(email_text, str):

            return jsonify({

                "error": "Message must be valid text."

            }), 400

        email_text = email_text.strip()

        if not email_text:

            return jsonify({

                "error": "Please enter an email or SMS message to analyze."

            }), 400

        if len(email_text) > MAX_MESSAGE_LENGTH:

            return jsonify({

                "error": (
                    "Message is too long. "
                    "Maximum allowed length is 100000 characters."
                )

            }), 400

        result = perform_email_analysis(
            email_text
        )

        return jsonify(result)

    except Exception as error:

        print("Advanced email analysis error:", str(error))

        return jsonify({

            "error": (
                "An error occurred while analyzing the message. "
                "Please check the backend terminal."
            )

        }), 500


# ==========================================
# URL SCANNER API
# ==========================================

@app.route("/api/scan-url", methods=["POST"])
def scan_url_api():

    try:

        data = request.get_json(silent=True) or {}

        url = data.get("url", "")

        if not isinstance(url, str):

            return jsonify({

                "error": "URL must be valid text."

            }), 400

        url = url.strip()

        if not url:

            return jsonify({

                "error": "Please enter a URL to scan."

            }), 400

        if len(url) > MAX_URL_LENGTH:

            return jsonify({

                "error": "URL is too long. Maximum allowed length is 2048 characters."

            }), 400

        result = scan_url(url)

        if "error" in result:

            return jsonify(result), 400

        return jsonify(result)

    except Exception as error:

        print("URL API error:", str(error))

        return jsonify({

            "error": "An error occurred while scanning the URL."

        }), 500


# ==========================================
# EMAIL HEADER ANALYZER API
# ==========================================

@app.route("/api/analyze-headers", methods=["POST"])
def analyze_headers_api():

    try:

        data = request.get_json(silent=True) or {}

        headers = data.get("headers", "")

        if not isinstance(headers, str):

            return jsonify({

                "error": "Email headers must be valid text."

            }), 400

        headers = headers.strip()

        if not headers:

            return jsonify({

                "error": "Please paste email headers before analyzing."

            }), 400

        if len(headers) > MAX_HEADER_LENGTH:

            return jsonify({

                "error": "Email headers are too long. Maximum allowed length is 50000 characters."

            }), 400

        result = analyze_email_headers(headers)

        if "error" in result:

            return jsonify(result), 400

        return jsonify(result)

    except Exception as error:

        print("Header API error:", str(error))

        return jsonify({

            "error": "An error occurred while analyzing email headers."

        }), 500


# ==========================================
# RUN FLASK SERVER
# ==========================================

if __name__ == "__main__":

    app.run(

        host="127.0.0.1",

        port=5000,

        debug=False

    )



