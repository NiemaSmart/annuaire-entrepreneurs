"""Oui Connect API - Regression tests"""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://oui-connect-3.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@ouiconnect.africa", "password": "Admin@2026"}
VENDEUR = {"email": "vendeur@demo.africa", "password": "Vendeur@2026"}
RELAIS_BF = {"email": "relais.bf@ouiconnect.africa", "password": "Relais@2026"}


@pytest.fixture(scope="session")
def s():
    return requests.Session()


def _login(creds):
    # Fresh session each time so cookies don't bleed between roles
    r = requests.post(f"{API}/auth/login", json=creds, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_tok():
    return _login(ADMIN)


@pytest.fixture(scope="session")
def vendeur_tok():
    return _login(VENDEUR)


@pytest.fixture(scope="session")
def relais_tok():
    return _login(RELAIS_BF)


def _req():
    """Cookie-less requests wrapper to test Bearer auth cleanly."""
    return requests


# ---- Auth ----
def test_register_and_me(s):
    import uuid
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "Pass@123", "name": "Test", "role": "membre", "country": "BF"})
    assert r.status_code == 200, r.text
    tok = r.json()["access_token"]
    assert r.json()["user"]["email"] == email
    me = s.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_login_admin(s, admin_tok):
    assert admin_tok


def test_me_no_auth(s):
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


# ---- Businesses ----
def test_list_businesses_seed(s):
    r = s.get(f"{API}/businesses")
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 16, f"expected 16 seeded, got {len(items)}"


@pytest.mark.parametrize("c,expected_min", [("BF", 5), ("SN", 5), ("NE", 6)])
def test_filter_by_country(s, c, expected_min):
    r = s.get(f"{API}/businesses", params={"country": c})
    assert r.status_code == 200
    items = r.json()
    assert all(b["country"] == c for b in items)
    assert len(items) >= expected_min


def test_filter_sector_and_q(s):
    r = s.get(f"{API}/businesses", params={"sector": "Mode & Textile"})
    assert r.status_code == 200
    assert all(b["sector"] == "Mode & Textile" for b in r.json())
    r2 = s.get(f"{API}/businesses", params={"q": "wax"})
    assert r2.status_code == 200


def test_business_detail_has_products(s):
    items = s.get(f"{API}/businesses", params={"sector": "Mode & Textile"}).json()
    bid = items[0]["id"]
    r = s.get(f"{API}/businesses/{bid}")
    assert r.status_code == 200
    data = r.json()
    assert "products" in data and isinstance(data["products"], list)


# ---- Meta ----
def test_meta_sectors(s):
    r = s.get(f"{API}/meta/sectors")
    assert r.status_code == 200
    assert len(r.json()) == 15


def test_meta_countries(s):
    r = s.get(f"{API}/meta/countries")
    assert r.status_code == 200
    codes = [c["code"] for c in r.json()]
    assert set(codes) == {"BF", "SN", "NE"}


# ---- Checkout ----
def test_checkout_creates_order_with_wa_url(s, admin_tok):
    businesses = s.get(f"{API}/businesses").json()
    biz = businesses[0]
    prod_r = s.get(f"{API}/products", params={"business_id": biz["id"]}).json()
    if not prod_r:
        pytest.skip("no product for business")
    p = prod_r[0]
    payload = {
        "business_id": biz["id"],
        "items": [{"product_id": p["id"], "name": p["name"], "price": p["price"], "quantity": 2}],
        "payment_method": "Orange Money",
        "customer_name": "Tester",
        "customer_phone": "+22670000000",
    }
    r = s.post(f"{API}/checkout", json=payload, headers={"Authorization": f"Bearer {admin_tok}"})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["whatsapp_url"].startswith("https://wa.me/")
    assert "Orange Money" in d["message"]
    assert d["total"] == p["price"] * 2


def test_checkout_requires_auth():
    r = requests.post(f"{API}/checkout", json={"business_id": "x", "items": []})
    assert r.status_code == 401


# ---- Notifications ----
def test_notifications_welcome(s, admin_tok):
    r = s.get(f"{API}/notifications", headers={"Authorization": f"Bearer {admin_tok}"})
    assert r.status_code == 200
    titles = [n.get("title", "") for n in r.json()]
    assert any("Bienvenue" in t for t in titles)


# ---- Vendeur flow: create business (pending) + product + moderation ----
def test_vendeur_creates_pending_and_admin_approves(vendeur_tok, admin_tok, relais_tok):
    import uuid
    s = requests  # use bare requests (no cookie jar) so Bearer takes effect
    payload = {
        "name": f"TEST_Biz_{uuid.uuid4().hex[:6]}",
        "sector": "Services", "country": "BF", "city": "Ouagadougou",
        "phone": "+22670000000", "whatsapp": "+22670000000", "is_formal": True,
    }
    r = s.post(f"{API}/businesses", json=payload, headers={"Authorization": f"Bearer {vendeur_tok}"})
    assert r.status_code == 200, r.text
    bid = r.json()["id"]
    assert r.json()["status"] == "pending"

    # Admin sees it
    pend = s.get(f"{API}/moderation/pending", headers={"Authorization": f"Bearer {admin_tok}"}).json()
    assert any(b["id"] == bid for b in pend)

    # Relais BF sees BF items only
    pend_bf = s.get(f"{API}/moderation/pending", headers={"Authorization": f"Bearer {relais_tok}"}).json()
    assert all(b["country"] == "BF" for b in pend_bf)
    assert any(b["id"] == bid for b in pend_bf)

    # Product creation by owner
    pr = s.post(f"{API}/products", json={"business_id": bid, "name": "TEST_Prod", "price": 1000, "stock": 5},
                headers={"Authorization": f"Bearer {vendeur_tok}"})
    assert pr.status_code == 200
    pid = pr.json()["id"]

    # Approve
    ap = s.post(f"{API}/moderation/businesses/{bid}", json={"status": "approved"},
                headers={"Authorization": f"Bearer {admin_tok}"})
    assert ap.status_code == 200

    # Verify now approved in list
    listed = s.get(f"{API}/businesses", params={"country": "BF"}).json()
    assert any(b["id"] == bid for b in listed)

    # Delete product (owner)
    d = s.delete(f"{API}/products/{pid}", headers={"Authorization": f"Bearer {vendeur_tok}"})
    assert d.status_code == 200


def test_membre_cannot_create_business(s):
    import uuid
    email = f"memb_{uuid.uuid4().hex[:6]}@example.com"
    tok = s.post(f"{API}/auth/register", json={"email": email, "password": "Pass@123", "name": "M", "role": "membre", "country": "BF"}).json()["access_token"]
    r = s.post(f"{API}/businesses", json={"name": "x", "sector": "Services", "country": "BF", "city": "O", "phone": "1", "whatsapp": "1"},
               headers={"Authorization": f"Bearer {tok}"})
    assert r.status_code == 403
