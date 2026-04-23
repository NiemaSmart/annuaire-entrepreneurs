"""Oui Connect v2 - Tests for admin/verify, whatsapp-click, admin/stats, subscriptions"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://oui-connect-3.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@ouiconnect.africa", "password": "Admin@2026"}
VENDEUR = {"email": "vendeur@demo.africa", "password": "Vendeur@2026"}
RELAIS_BF = {"email": "relais.bf@ouiconnect.africa", "password": "Relais@2026"}


def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def admin_tok():
    return _login(ADMIN)


@pytest.fixture(scope="module")
def vendeur_tok():
    return _login(VENDEUR)


@pytest.fixture(scope="module")
def relais_bf_tok():
    return _login(RELAIS_BF)


@pytest.fixture(scope="module")
def any_business_id():
    r = requests.get(f"{API}/businesses", timeout=10)
    assert r.status_code == 200
    items = r.json()
    assert len(items) > 0
    return items[0]["id"]


# ---------- Admin verify ----------
class TestAdminVerify:
    def test_verify_requires_admin(self, vendeur_tok, any_business_id):
        r = requests.post(
            f"{API}/admin/businesses/{any_business_id}/verify",
            json={"verified": True},
            headers={"Authorization": f"Bearer {vendeur_tok}"},
        )
        assert r.status_code == 403

    def test_verify_no_auth(self, any_business_id):
        r = requests.post(f"{API}/admin/businesses/{any_business_id}/verify", json={"verified": True})
        assert r.status_code == 401

    def test_verify_toggle_and_persist(self, admin_tok, any_business_id):
        # Set verified=True
        r = requests.post(
            f"{API}/admin/businesses/{any_business_id}/verify",
            json={"verified": True},
            headers={"Authorization": f"Bearer {admin_tok}"},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body == {"ok": True, "verified": True}

        # Verify persistence via GET
        got = requests.get(f"{API}/businesses/{any_business_id}").json()
        assert got.get("verified") is True

        # Toggle off
        r2 = requests.post(
            f"{API}/admin/businesses/{any_business_id}/verify",
            json={"verified": False},
            headers={"Authorization": f"Bearer {admin_tok}"},
        )
        assert r2.status_code == 200
        assert r2.json()["verified"] is False

    def test_verify_404(self, admin_tok):
        r = requests.post(
            f"{API}/admin/businesses/does-not-exist/verify",
            json={"verified": True},
            headers={"Authorization": f"Bearer {admin_tok}"},
        )
        assert r.status_code == 404


# ---------- WhatsApp click tracking ----------
class TestWhatsappClick:
    def test_click_no_auth_increments(self, any_business_id):
        before = requests.get(f"{API}/businesses/{any_business_id}").json().get("whatsapp_clicks", 0) or 0
        r = requests.post(f"{API}/businesses/{any_business_id}/whatsapp-click")
        assert r.status_code == 200, r.text
        assert r.json()["ok"] is True
        after = requests.get(f"{API}/businesses/{any_business_id}").json().get("whatsapp_clicks", 0) or 0
        assert after == before + 1

    def test_click_404(self):
        r = requests.post(f"{API}/businesses/nope/whatsapp-click")
        assert r.status_code == 404


# ---------- Admin stats ----------
class TestAdminStats:
    def test_stats_requires_auth(self):
        r = requests.get(f"{API}/admin/stats")
        assert r.status_code == 401

    def test_stats_vendeur_forbidden(self, vendeur_tok):
        r = requests.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {vendeur_tok}"})
        assert r.status_code == 403

    def test_stats_admin_full(self, admin_tok):
        r = requests.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {admin_tok}"})
        assert r.status_code == 200, r.text
        d = r.json()
        for k in [
            "total_businesses", "verified", "total_whatsapp_clicks",
            "by_country", "top_whatsapp", "total_products", "total_orders", "total_users"
        ]:
            assert k in d, f"missing key {k}"
        # by_country contains all 3 codes for admin
        codes = {c["country"] for c in d["by_country"]}
        assert codes == {"BF", "SN", "NE"}
        assert d["total_businesses"] >= 16
        assert d["total_users"] >= 4  # admin + 3 relais + vendeur
        assert isinstance(d["top_whatsapp"], list)

    def test_stats_relais_bf_scoped(self, relais_bf_tok):
        r = requests.get(f"{API}/admin/stats", headers={"Authorization": f"Bearer {relais_bf_tok}"})
        assert r.status_code == 200, r.text
        d = r.json()
        # by_country must only contain BF for relais
        codes = [c["country"] for c in d["by_country"]]
        assert codes == ["BF"], f"relais should see only BF, got {codes}"
        # top_whatsapp should only reference BF if any
        for b in d["top_whatsapp"]:
            assert b["country"] == "BF"


# ---------- Subscriptions CRUD ----------
class TestSubscriptions:
    def test_requires_auth(self):
        r = requests.get(f"{API}/subscriptions")
        assert r.status_code == 401
        r2 = requests.post(f"{API}/subscriptions", json={"country": "BF"})
        assert r2.status_code == 401

    def test_crud_flow(self, admin_tok):
        h = {"Authorization": f"Bearer {admin_tok}"}
        # Create
        payload = {"country": "BF", "sector": "Technologie", "neighborhood": "Ouaga 2000", "city": "Ouagadougou"}
        r = requests.post(f"{API}/subscriptions", json=payload, headers=h)
        assert r.status_code == 200, r.text
        sub = r.json()
        assert sub["country"] == "BF"
        assert sub["sector"] == "Technologie"
        sid = sub["id"]

        # List - must include it
        lst = requests.get(f"{API}/subscriptions", headers=h).json()
        assert any(s["id"] == sid for s in lst)

        # Delete
        d = requests.delete(f"{API}/subscriptions/{sid}", headers=h)
        assert d.status_code == 200
        assert d.json()["ok"] is True

        # Verify gone
        lst2 = requests.get(f"{API}/subscriptions", headers=h).json()
        assert not any(s["id"] == sid for s in lst2)

        # Delete again → 404
        d2 = requests.delete(f"{API}/subscriptions/{sid}", headers=h)
        assert d2.status_code == 404

    def test_subscription_isolation(self, admin_tok):
        """User A's subscription should not appear in User B's list."""
        # Register a fresh membre user
        email = f"sub_test_{uuid.uuid4().hex[:6]}@example.com"
        reg = requests.post(f"{API}/auth/register", json={
            "email": email, "password": "Pass@123", "name": "Sub Test", "role": "membre", "country": "BF"
        }).json()
        user_tok = reg["access_token"]

        # User creates a sub
        r = requests.post(f"{API}/subscriptions", json={"country": "SN", "sector": "Beauté"},
                          headers={"Authorization": f"Bearer {user_tok}"})
        assert r.status_code == 200
        sid = r.json()["id"]

        # Admin should not see this user's sub
        admin_list = requests.get(f"{API}/subscriptions",
                                  headers={"Authorization": f"Bearer {admin_tok}"}).json()
        assert not any(s["id"] == sid for s in admin_list)

        # cleanup
        requests.delete(f"{API}/subscriptions/{sid}", headers={"Authorization": f"Bearer {user_tok}"})
