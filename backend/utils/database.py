import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

# Load backend/.env regardless of the terminal's working directory
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_PATH)

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "PhishGuardAI")

if not MONGO_URI:
    raise RuntimeError("MONGO_URI is missing from backend/.env")

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=10000,
    connectTimeoutMS=10000
)

db = client[DATABASE_NAME]

def check_database_connection():
    client.admin.command("ping")
    return True
