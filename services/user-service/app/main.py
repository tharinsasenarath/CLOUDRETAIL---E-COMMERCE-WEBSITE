from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Dict
import uuid

app = FastAPI(title="CloudRetail User Service", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory DB (for assignment/demo)
USERS: Dict[str, dict] = {}          # userId -> {id, name, email}
CREDENTIALS: Dict[str, dict] = {}    # email -> {userId, password}

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@app.get("/health")
def health():
    return {"service": "user-service", "status": "ok"}

@app.post("/auth/register")
def register(req: RegisterRequest):
    if req.email in CREDENTIALS:
        raise HTTPException(status_code=409, detail="Email already registered")

    user_id = str(uuid.uuid4())
    USERS[user_id] = {"id": user_id, "name": req.name, "email": str(req.email)}
    CREDENTIALS[str(req.email)] = {"userId": user_id, "password": req.password}

    return {"message": "registered", "user": USERS[user_id]}

@app.post("/auth/login")
def login(req: LoginRequest):
    record = CREDENTIALS.get(str(req.email))
    if not record or record["password"] != req.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # Demo token (not real JWT)
    token = f"demo-token-{record['userId']}"
    return {"message": "login ok", "userId": record["userId"], "token": token}

@app.get("/users/{user_id}")
def get_user(user_id: str):
    user = USERS.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
