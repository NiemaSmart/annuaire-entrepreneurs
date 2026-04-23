from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr


# ---------- Configuration ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]
JWT_ALGORITHM = "HS256"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Oui Connect API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


# ---------- Security ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Non authentifié")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utilisateur introuvable")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")


def require_role(*roles: str):
    async def wrapper(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="Accès refusé")
        return user
    return wrapper


# ---------- Models ----------
Role = Literal["admin", "relais", "vendeur", "membre"]
Country = Literal["BF", "SN", "NE"]


class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    phone: Optional[str] = None
    role: Literal["membre", "vendeur"] = "membre"
    country: Country = "BF"


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class BusinessInput(BaseModel):
    name: str
    sector: str
    description: Optional[str] = ""
    country: Country
    city: str
    neighborhood: Optional[str] = ""
    address: Optional[str] = ""
    phone: str
    whatsapp: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    logo: Optional[str] = None  # base64
    cover: Optional[str] = None  # base64
    is_formal: bool = True


class ProductInput(BaseModel):
    business_id: str
    name: str
    description: Optional[str] = ""
    price: float
    currency: str = "FCFA"
    image: Optional[str] = None  # base64
    stock: int = 0


class CheckoutInput(BaseModel):
    business_id: str
    items: List[dict]  # [{product_id, name, price, quantity}]
    payment_method: Literal["Orange Money", "Moov Money"] = "Orange Money"
    customer_name: Optional[str] = ""
    customer_phone: Optional[str] = ""
    note: Optional[str] = ""


class ModerationInput(BaseModel):
    status: Literal["approved", "rejected"]
    reason: Optional[str] = ""


class NotificationInput(BaseModel):
    title: str
    body: str
    type: Literal["recruitment", "promo", "event", "system"] = "system"
    country: Optional[Country] = None
    target_user_id: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class VerifyInput(BaseModel):
    verified: bool


class AlertSubInput(BaseModel):
    country: Country
    sector: Optional[str] = None
    neighborhood: Optional[str] = None
    city: Optional[str] = None


# ---------- Helpers ----------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc


# ---------- Auth Endpoints ----------
@api.post("/auth/register")
async def register(data: RegisterInput, response: Response):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(data.password),
        "name": data.name,
        "phone": data.phone or "",
        "role": data.role,
        "country": data.country,
        "approved": data.role == "membre",  # vendeurs need approval
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"user": clean(doc.copy()), "access_token": token}


@api.post("/auth/login")
async def login(data: LoginInput, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    token = create_access_token(user["id"], email)
    response.set_cookie("access_token", token, httponly=True, samesite="lax", max_age=604800, path="/")
    return {"user": clean(user), "access_token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------- Businesses ----------
@api.get("/businesses")
async def list_businesses(
    country: Optional[str] = None,
    city: Optional[str] = None,
    sector: Optional[str] = None,
    q: Optional[str] = None,
    is_formal: Optional[bool] = None,
):
    query: dict = {"status": "approved"}
    if country:
        query["country"] = country
    if city:
        query["city"] = {"$regex": f"^{city}$", "$options": "i"}
    if sector:
        query["sector"] = sector
    if is_formal is not None:
        query["is_formal"] = is_formal
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"sector": {"$regex": q, "$options": "i"}},
        ]
    items = await db.businesses.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.get("/businesses/{business_id}")
async def get_business(business_id: str):
    b = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    if not b:
        raise HTTPException(status_code=404, detail="Entreprise introuvable")
    products = await db.products.find({"business_id": business_id}, {"_id": 0}).to_list(200)
    return {**b, "products": products}


@api.post("/businesses")
async def create_business(data: BusinessInput, user: dict = Depends(get_current_user)):
    if user["role"] not in ("vendeur", "admin"):
        raise HTTPException(status_code=403, detail="Seuls les vendeurs peuvent créer une entreprise")
    doc = {
        "id": str(uuid.uuid4()),
        "owner_id": user["id"],
        **data.dict(),
        "status": "pending" if user["role"] == "vendeur" else "approved",
        "created_at": now_iso(),
    }
    await db.businesses.insert_one(doc)
    return clean(doc.copy())


@api.put("/businesses/{business_id}")
async def update_business(business_id: str, data: BusinessInput, user: dict = Depends(get_current_user)):
    b = await db.businesses.find_one({"id": business_id})
    if not b:
        raise HTTPException(status_code=404, detail="Introuvable")
    if user["role"] != "admin" and b["owner_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    await db.businesses.update_one({"id": business_id}, {"$set": data.dict()})
    updated = await db.businesses.find_one({"id": business_id}, {"_id": 0})
    return updated


@api.get("/my/businesses")
async def my_businesses(user: dict = Depends(get_current_user)):
    items = await db.businesses.find({"owner_id": user["id"]}, {"_id": 0}).to_list(100)
    return items


# ---------- Products ----------
@api.get("/products")
async def list_products(business_id: Optional[str] = None, q: Optional[str] = None):
    query: dict = {}
    if business_id:
        query["business_id"] = business_id
    if q:
        query["name"] = {"$regex": q, "$options": "i"}
    items = await db.products.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.post("/products")
async def create_product(data: ProductInput, user: dict = Depends(get_current_user)):
    b = await db.businesses.find_one({"id": data.business_id})
    if not b:
        raise HTTPException(status_code=404, detail="Entreprise introuvable")
    if user["role"] != "admin" and b["owner_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    doc = {"id": str(uuid.uuid4()), **data.dict(), "created_at": now_iso()}
    await db.products.insert_one(doc)
    return clean(doc.copy())


@api.delete("/products/{product_id}")
async def delete_product(product_id: str, user: dict = Depends(get_current_user)):
    p = await db.products.find_one({"id": product_id})
    if not p:
        raise HTTPException(status_code=404, detail="Introuvable")
    b = await db.businesses.find_one({"id": p["business_id"]})
    if user["role"] != "admin" and b["owner_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    await db.products.delete_one({"id": product_id})
    return {"ok": True}


# ---------- Checkout (WhatsApp) ----------
@api.post("/checkout")
async def checkout(data: CheckoutInput, user: dict = Depends(get_current_user)):
    b = await db.businesses.find_one({"id": data.business_id}, {"_id": 0})
    if not b:
        raise HTTPException(status_code=404, detail="Entreprise introuvable")
    # Validate prices server-side to prevent client spoofing
    validated_items = []
    for it in data.items:
        pid = it.get("product_id")
        product = await db.products.find_one({"id": pid, "business_id": data.business_id}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=400, detail=f"Produit invalide: {pid}")
        qty = max(1, int(it.get("quantity", 1)))
        validated_items.append({
            "product_id": pid,
            "name": product["name"],
            "price": float(product["price"]),
            "quantity": qty,
        })
    total = sum(i["price"] * i["quantity"] for i in validated_items)
    data_items_authoritative = validated_items
    order_id = str(uuid.uuid4())[:8].upper()

    # Build pre-filled WhatsApp message
    lines = [
        f"*Oui Connect - Commande #{order_id}*",
        f"Bonjour {b['name']},",
        "",
        "Je souhaite commander :",
    ]
    for it in data_items_authoritative:
        lines.append(f"• {it['quantity']}x {it['name']} - {it['price']:,.0f} FCFA")
    lines += [
        "",
        f"*Total : {total:,.0f} FCFA*",
        f"Mode de paiement : {data.payment_method}",
    ]
    if data.customer_name:
        lines.append(f"Client : {data.customer_name}")
    if data.customer_phone:
        lines.append(f"Téléphone : {data.customer_phone}")
    if data.note:
        lines.append(f"Note : {data.note}")
    lines.append("")
    lines.append("Merci de confirmer la disponibilité et les détails du paiement.")

    message = "\n".join(lines)
    # Sanitize WhatsApp number
    wa_num = "".join(c for c in b.get("whatsapp", "") if c.isdigit())
    from urllib.parse import quote
    wa_url = f"https://wa.me/{wa_num}?text={quote(message)}"

    order_doc = {
        "id": order_id,
        "user_id": user["id"],
        "business_id": data.business_id,
        "items": data.items,
        "total": total,
        "payment_method": data.payment_method,
        "status": "pending",
        "whatsapp_url": wa_url,
        "message": message,
        "created_at": now_iso(),
    }
    await db.orders.insert_one(order_doc)
    return clean(order_doc.copy())


@api.get("/my/orders")
async def my_orders(user: dict = Depends(get_current_user)):
    items = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items


# ---------- Moderation ----------
@api.get("/moderation/pending")
async def pending_businesses(user: dict = Depends(require_role("admin", "relais"))):
    query: dict = {"status": "pending"}
    if user["role"] == "relais":
        query["country"] = user.get("country")
    items = await db.businesses.find(query, {"_id": 0}).to_list(200)
    return items


@api.post("/moderation/businesses/{business_id}")
async def moderate_business(business_id: str, data: ModerationInput, user: dict = Depends(require_role("admin", "relais"))):
    b = await db.businesses.find_one({"id": business_id})
    if not b:
        raise HTTPException(status_code=404, detail="Introuvable")
    if user["role"] == "relais" and b.get("country") != user.get("country"):
        raise HTTPException(status_code=403, detail="Pays hors de votre zone")
    await db.businesses.update_one(
        {"id": business_id},
        {"$set": {"status": data.status, "moderation_reason": data.reason, "moderated_by": user["id"]}},
    )
    return {"ok": True}


@api.get("/moderation/users")
async def pending_users(user: dict = Depends(require_role("admin", "relais"))):
    query: dict = {"role": "vendeur", "approved": False}
    if user["role"] == "relais":
        query["country"] = user.get("country")
    items = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(200)
    return items


@api.post("/moderation/users/{user_id}")
async def approve_user(user_id: str, data: ModerationInput, user: dict = Depends(require_role("admin", "relais"))):
    target = await db.users.find_one({"id": user_id})
    if not target:
        raise HTTPException(status_code=404, detail="Introuvable")
    await db.users.update_one({"id": user_id}, {"$set": {"approved": data.status == "approved"}})
    return {"ok": True}


# ---------- Categories / Meta ----------
@api.get("/meta/sectors")
async def list_sectors():
    return [
        "Alimentation", "Mode & Textile", "Artisanat", "Services", "Technologie",
        "Santé", "Beauté", "Construction", "Agriculture", "Transport",
        "Restauration", "Éducation", "Finance", "Commerce", "Immobilier",
    ]


@api.get("/meta/countries")
async def list_countries():
    return [
        {"code": "BF", "name": "Burkina Faso", "flag": "🇧🇫", "currency": "FCFA"},
        {"code": "SN", "name": "Sénégal", "flag": "🇸🇳", "currency": "FCFA"},
        {"code": "NE", "name": "Niger", "flag": "🇳🇪", "currency": "FCFA"},
    ]


# ---------- Admin: Verified Badge ----------
@api.post("/admin/businesses/{business_id}/verify")
async def admin_verify(business_id: str, data: VerifyInput, user: dict = Depends(require_role("admin"))):
    b = await db.businesses.find_one({"id": business_id})
    if not b:
        raise HTTPException(status_code=404, detail="Introuvable")
    await db.businesses.update_one({"id": business_id}, {"$set": {"verified": data.verified}})
    return {"ok": True, "verified": data.verified}


# ---------- WhatsApp click tracking ----------
@api.post("/businesses/{business_id}/whatsapp-click")
async def track_whatsapp_click(business_id: str, request: Request):
    b = await db.businesses.find_one({"id": business_id})
    if not b:
        raise HTTPException(status_code=404, detail="Introuvable")
    await db.businesses.update_one({"id": business_id}, {"$inc": {"whatsapp_clicks": 1}})
    await db.wa_clicks.insert_one({
        "id": str(uuid.uuid4()),
        "business_id": business_id,
        "country": b.get("country"),
        "created_at": now_iso(),
    })
    return {"ok": True}


# ---------- Admin stats ----------
@api.get("/admin/stats")
async def admin_stats(user: dict = Depends(require_role("admin", "relais"))):
    country_filter = {} if user["role"] == "admin" else {"country": user.get("country")}

    total_businesses = await db.businesses.count_documents({**country_filter, "status": "approved"})
    pending = await db.businesses.count_documents({**country_filter, "status": "pending"})
    verified_count = await db.businesses.count_documents({**country_filter, "verified": True})

    by_country = []
    for code in ["BF", "SN", "NE"]:
        if user["role"] == "relais" and user.get("country") != code:
            continue
        cnt = await db.businesses.count_documents({"country": code, "status": "approved"})
        by_country.append({"country": code, "count": cnt})

    total_wa = 0
    pipeline = [{"$match": country_filter}, {"$group": {"_id": None, "total": {"$sum": "$whatsapp_clicks"}}}]
    async for row in db.businesses.aggregate(pipeline):
        total_wa = row.get("total") or 0

    # Top 5 by WhatsApp clicks
    top = await db.businesses.find(
        {**country_filter, "status": "approved"},
        {"_id": 0, "id": 1, "name": 1, "country": 1, "whatsapp_clicks": 1},
    ).sort("whatsapp_clicks", -1).limit(5).to_list(5)

    total_products = await db.products.count_documents({})
    total_orders = await db.orders.count_documents({})
    total_users = await db.users.count_documents({})

    return {
        "total_businesses": total_businesses,
        "pending": pending,
        "verified": verified_count,
        "by_country": by_country,
        "total_whatsapp_clicks": total_wa,
        "top_whatsapp": top,
        "total_products": total_products,
        "total_orders": total_orders,
        "total_users": total_users,
    }


# ---------- Alert Subscriptions ----------
@api.get("/subscriptions")
async def list_subs(user: dict = Depends(get_current_user)):
    items = await db.subscriptions.find({"user_id": user["id"]}, {"_id": 0}).to_list(100)
    return items


@api.post("/subscriptions")
async def create_sub(data: AlertSubInput, user: dict = Depends(get_current_user)):
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        **data.dict(),
        "created_at": now_iso(),
    }
    await db.subscriptions.insert_one(doc)
    return clean(doc.copy())


@api.delete("/subscriptions/{sub_id}")
async def delete_sub(sub_id: str, user: dict = Depends(get_current_user)):
    r = await db.subscriptions.delete_one({"id": sub_id, "user_id": user["id"]})
    if r.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Introuvable")
    return {"ok": True}


# ---------- Notifications ----------
@api.get("/notifications")
async def list_notifications(user: dict = Depends(get_current_user)):
    query = {"$or": [{"target_user_id": user["id"]}, {"target_user_id": None, "country": user.get("country")}, {"target_user_id": None, "country": None}]}
    items = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items


@api.post("/notifications")
async def create_notification(data: NotificationInput, user: dict = Depends(require_role("admin", "relais"))):
    doc = {"id": str(uuid.uuid4()), **data.dict(), "created_at": now_iso(), "created_by": user["id"]}
    await db.notifications.insert_one(doc)
    return clean(doc.copy())


# ---------- Seeding ----------
async def seed_admin():
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Admin Central",
            "phone": "",
            "role": "admin",
            "country": "BF",
            "approved": True,
            "created_at": now_iso(),
        })
        logger.info("Admin seeded.")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one({"email": ADMIN_EMAIL}, {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}})


async def seed_relais():
    relais = [
        ("relais.bf@ouiconnect.africa", "Relais Burkina", "BF"),
        ("relais.sn@ouiconnect.africa", "Relais Sénégal", "SN"),
        ("relais.ne@ouiconnect.africa", "Relais Niger", "NE"),
    ]
    for email, name, country in relais:
        if not await db.users.find_one({"email": email}):
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "email": email,
                "password_hash": hash_password("Relais@2026"),
                "name": name,
                "phone": "",
                "role": "relais",
                "country": country,
                "approved": True,
                "created_at": now_iso(),
            })


async def seed_demo_data():
    if await db.businesses.count_documents({}) > 0:
        return
    # Create a demo vendor
    vendor_id = str(uuid.uuid4())
    await db.users.insert_one({
        "id": vendor_id,
        "email": "vendeur@demo.africa",
        "password_hash": hash_password("Vendeur@2026"),
        "name": "Aïcha Ouédraogo",
        "phone": "+22670112233",
        "role": "vendeur",
        "country": "BF",
        "approved": True,
        "created_at": now_iso(),
    })

    # 16 demo businesses across 3 countries
    demo = [
        # Burkina Faso
        ("Boutique Fatim", "Mode & Textile", "BF", "Ouagadougou", "Koulouba", "22670112233", True, "Vêtements en wax et tissus traditionnels de qualité.", 12.3714, -1.5197),
        ("Marché Sankara", "Alimentation", "BF", "Ouagadougou", "Dassasgho", "22676223344", False, "Fruits, légumes et céréales locales bio.", 12.3569, -1.4965),
        ("Atelier Cuir Faso", "Artisanat", "BF", "Bobo-Dioulasso", "Accart-Ville", "22677334455", True, "Maroquinerie artisanale haut de gamme.", 11.1780, -4.2975),
        ("TechNova BF", "Technologie", "BF", "Ouagadougou", "Ouaga 2000", "22678445566", True, "Services informatiques, développement web et mobile.", 12.3072, -1.5331),
        ("Pharmacie du Rond-Point", "Santé", "BF", "Ouagadougou", "Gounghin", "22679556677", True, "Pharmacie ouverte 24h/24.", 12.3681, -1.5544),
        # Sénégal
        ("Thiof Restaurant", "Restauration", "SN", "Dakar", "Plateau", "221771122334", True, "Cuisine sénégalaise authentique.", 14.6928, -17.4467),
        ("Sandaga Fashion", "Mode & Textile", "SN", "Dakar", "Medina", "221782233445", False, "Prêt-à-porter et accessoires tendance.", 14.6792, -17.4441),
        ("BaoBab Tech", "Technologie", "SN", "Dakar", "Almadies", "221773344556", True, "Solutions digitales pour PME.", 14.7391, -17.5116),
        ("Coumba Beauty", "Beauté", "SN", "Thiès", "Centre-ville", "221784455667", False, "Salon de coiffure et soins.", 14.7910, -16.9359),
        ("Agro Sine", "Agriculture", "SN", "Kaolack", "Kasnack", "221775566778", True, "Arachides, mil et céréales bio.", 14.1500, -16.0726),
        # Niger
        ("Niamey Market", "Alimentation", "NE", "Niamey", "Plateau", "22790112233", False, "Marché local de produits frais.", 13.5136, 2.1098),
        ("Sahara Artisan", "Artisanat", "NE", "Niamey", "Yantala", "22791223344", True, "Bijoux touareg et objets d'art.", 13.5246, 2.0884),
        ("Maradi Fashion", "Mode & Textile", "NE", "Maradi", "Zaria", "22792334455", False, "Tissus et couture sur mesure.", 13.5000, 7.1000),
        ("Zinder Transport", "Transport", "NE", "Zinder", "Birni", "22793445566", True, "Transport inter-urbain fiable.", 13.8066, 8.9881),
        ("Agadez Bijoux", "Artisanat", "NE", "Agadez", "Vieille ville", "22794556677", False, "Argenterie touareg traditionnelle.", 16.9742, 7.9866),
        ("Naija Build", "Construction", "NE", "Niamey", "Kouara Kano", "22795667788", True, "Matériaux de construction.", 13.5197, 2.1237),
    ]

    businesses = []
    for idx, (n, s, c, city, nh, wa, formal, desc, lat, lon) in enumerate(demo):
        businesses.append({
            "id": str(uuid.uuid4()),
            "owner_id": vendor_id,
            "name": n, "sector": s, "country": c, "city": city,
            "neighborhood": nh, "address": f"{nh}, {city}",
            "phone": f"+{wa}", "whatsapp": f"+{wa}",
            "description": desc,
            "latitude": lat, "longitude": lon,
            "logo": None, "cover": None,
            "is_formal": formal,
            "verified": idx % 4 == 0,  # verify every 4th for demo
            "whatsapp_clicks": 0,
            "status": "approved",
            "created_at": now_iso(),
        })
    await db.businesses.insert_many(businesses)

    # Seed products for a few businesses
    products_map = {
        "Mode & Textile": [("Ensemble Wax Femme", 15000), ("Chemise Bazin Homme", 12000), ("Foulard traditionnel", 3500)],
        "Alimentation": [("Sac de riz 25kg", 18000), ("Arachide 1kg", 1500), ("Huile de palme 1L", 2000)],
        "Artisanat": [("Sac en cuir artisanal", 25000), ("Bracelet argent touareg", 15000), ("Statuette en bois", 8000)],
        "Technologie": [("Développement site web", 250000), ("Maintenance PC", 15000), ("Installation réseau", 50000)],
        "Restauration": [("Thieboudienne", 2500), ("Yassa poulet", 3000), ("Mafé", 2500)],
        "Beauté": [("Coiffure tresses", 5000), ("Manucure", 3000), ("Soin visage", 8000)],
        "Agriculture": [("Arachide 50kg", 35000), ("Mil 50kg", 25000)],
        "Transport": [("Trajet Niamey-Zinder", 15000)],
        "Construction": [("Sac ciment", 6500), ("Barre de fer 12mm", 4500)],
        "Santé": [("Consultation", 5000)],
    }
    prods = []
    for biz in businesses:
        tpl = products_map.get(biz["sector"], [])
        for pname, pprice in tpl:
            prods.append({
                "id": str(uuid.uuid4()),
                "business_id": biz["id"],
                "name": pname,
                "description": f"{pname} - {biz['name']}",
                "price": pprice, "currency": "FCFA",
                "image": None, "stock": 10,
                "created_at": now_iso(),
            })
    if prods:
        await db.products.insert_many(prods)

    # Seed a welcome notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "title": "Bienvenue sur Oui Connect ! 🎉",
        "body": "Découvrez les entreprises locales du Burkina, Sénégal et Niger.",
        "type": "system",
        "country": None,
        "target_user_id": None,
        "created_at": now_iso(),
    })
    logger.info("Demo data seeded.")


@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.businesses.create_index([("country", 1), ("city", 1), ("sector", 1)])
    await db.products.create_index("business_id")
    await db.orders.create_index("user_id")
    await seed_admin()
    await seed_relais()
    await seed_demo_data()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


@api.get("/")
async def root():
    return {"service": "Oui Connect API", "status": "ok"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
