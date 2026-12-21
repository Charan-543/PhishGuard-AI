import os
import re
import bcrypt
import jwt

from datetime import datetime, timedelta, timezone
from functools import wraps

from bson import ObjectId
from flask import Blueprint, request, jsonify, g

from utils.database import db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

users = db["users"]

# Ensure every user has a unique email address.
users.create_index("email", unique=True)

JWT_SECRET = os.getenv("JWT_SECRET")
JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", "24"))

if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is missing from backend/.env")


def generate_token(user_id):
    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRY_HOURS)
    }

    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def token_required(function):

    @wraps(function)
    def decorated(*args, **kwargs):

        authorization = request.headers.get("Authorization", "")

        if not authorization.startswith("Bearer "):
            return jsonify({
                "error": "Authentication token is required."
            }), 401

        token = authorization.split(" ", 1)[1].strip()

        try:
            payload = jwt.decode(
                token,
                JWT_SECRET,
                algorithms=["HS256"]
            )

            user = users.find_one({
                "_id": ObjectId(payload["sub"])
            })

            if not user:
                return jsonify({
                    "error": "User account not found."
                }), 401

            g.current_user = user

        except (jwt.InvalidTokenError, ValueError, KeyError):
            return jsonify({
                "error": "Invalid or expired authentication token."
            }), 401

        return function(*args, **kwargs)

    return decorated


@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "")
    email = data.get("email", "")
    password = data.get("password", "")

    if not all(isinstance(value, str) for value in [name, email, password]):
        return jsonify({"error": "Invalid registration details."}), 400

    name = name.strip()
    email = email.strip().lower()

    if not name or len(name) > 80:
        return jsonify({"error": "Enter a valid name (maximum 80 characters)."}), 400

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) or len(email) > 254:
        return jsonify({"error": "Enter a valid email address."}), 400

    if len(password) < 8:
        return jsonify({"error": "Password must contain at least 8 characters."}), 400

    if len(password.encode("utf-8")) > 72:
        return jsonify({"error": "Password is too long. Maximum bcrypt limit is 72 bytes."}), 400

    if users.find_one({"email": email}):
        return jsonify({"error": "An account with this email already exists."}), 409

    password_hash = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    )

    user = {
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        result = users.insert_one(user)

        return jsonify({
            "message": "Registration successful.",
            "user": {
                "id": str(result.inserted_id),
                "name": name,
                "email": email
            },
            "token": generate_token(result.inserted_id)
        }), 201

    except Exception as error:
        print("Registration error:", type(error).__name__)

        return jsonify({
            "error": "Registration could not be completed."
        }), 500


@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Invalid login details."}), 400

    email = email.strip().lower()

    if not email or not password or len(password.encode("utf-8")) > 72:
        return jsonify({"error": "Invalid email or password."}), 401

    user = users.find_one({"email": email})

    if not user or not bcrypt.checkpw(
        password.encode("utf-8"),
        user["password_hash"]
    ):
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify({
        "message": "Login successful.",
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"]
        },
        "token": generate_token(user["_id"])
    }), 200


@auth_bp.route("/me", methods=["GET"])
@token_required
def get_current_user():

    user = g.current_user

    return jsonify({
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"]
        }
    }), 200
