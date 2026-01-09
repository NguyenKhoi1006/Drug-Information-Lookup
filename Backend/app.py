from flask import Flask, request, jsonify, render_template, redirect
from flask_cors import CORS
import firebase_admin
from firebase_admin import credentials, auth

# -------------------------
# Flask app
# -------------------------
app = Flask(__name__)
app.secret_key = "dev-secret-key"
CORS(app)  # cho phép React frontend gọi API

# -------------------------
# Firebase Admin init
# -------------------------
cred = credentials.Certificate("Backend/pk-medlab-data-firebase-adminsdk-fbsvc-bffa0aac09.json")  # service account JSON
firebase_admin.initialize_app(cred)

# -------------------------
# Helper: verify Firebase token
# -------------------------
def verify_firebase_token():
    auth_header = request.headers.get("Authorization")

    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ")[1]

    try:
        decoded_token = auth.verify_id_token(token)
        return decoded_token
    except Exception as e:
        print("Token verify error:", e)
        return None

# -------------------------
# Routes
# -------------------------

# Trang login (HTML)
@app.route("/login")
def login_page():
    return render_template("index.html")

# API login: React gửi Firebase ID token
@app.route("/api/login", methods=["POST"])
def api_login():
    # Luôn trả JSON hợp lệ, không để rỗng
    user = verify_firebase_token()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    firebase_uid = user["uid"]
    email = user.get("email")

    # TODO: check user trong DB / create user nếu chưa tồn tại

    return jsonify({
        "message": "Login success",
        "uid": firebase_uid,
        "email": email
    })

# API protected test
@app.route("/api/profile", methods=["GET"])
def profile():
    user = verify_firebase_token()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    return jsonify({
        "uid": user["uid"],
        "email": user.get("email")
    })

# Redirect root
@app.route("/")
def index():
    return redirect("/login")

# -------------------------
# Run server
# -------------------------
if __name__ == "__main__":
    app.run(debug=True, port=5000)
