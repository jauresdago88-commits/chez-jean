import os, time, json, requests
from google.oauth2 import service_account
from google.auth.transport.requests import Request

SA_PATH = os.getenv("FIREBASE_SA_PATH", os.path.expanduser("~/chez-jean/serviceAccountKey.json"))
BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")
POLL_SECONDS = int(os.getenv("POLL_SECONDS", "20"))

if not BOT_TOKEN or not CHAT_ID:
    raise SystemExit("Définis TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID.")

with open(SA_PATH, "r", encoding="utf-8") as f:
    SA = json.load(f)

PROJECT_ID = SA["project_id"]
BASE_URL = f"https://firestore.googleapis.com/v1/projects/{PROJECT_ID}/databases/(default)/documents"
SCOPES = ["https://www.googleapis.com/auth/datastore"]

creds = service_account.Credentials.from_service_account_file(SA_PATH, scopes=SCOPES)
auth_req = Request()

def get_access_token() -> str:
    if not creds.valid:
        creds.refresh(auth_req)
    return creds.token

def decode_val(v: dict):
    if "stringValue" in v: return v["stringValue"]
    if "integerValue" in v: return int(v["integerValue"])
    if "doubleValue" in v: return float(v["doubleValue"])
    if "booleanValue" in v: return v["booleanValue"]
    if "arrayValue" in v: return [decode_val(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v: return {k: decode_val(val) for k, val in v["mapValue"].get("fields", {}).items()}
    return None

def decode_doc(doc: dict) -> dict:
    return {k: decode_val(v) for k, v in doc.get("fields", {}).items()}

def query_unnotified(token: str, collection_id: str):
    url = f"{BASE_URL}:runQuery"
    body = {
        "structuredQuery": {
            "from": [{"collectionId": collection_id}],
            "where": {
                "fieldFilter": {
                    "field": {"fieldPath": "notifiedTelegram"},
                    "op": "EQUAL",
                    "value": {"booleanValue": False}
                }
            },
            "limit": 25
        }
    }
    r = requests.post(url, headers={"Authorization": f"Bearer {token}"}, json=body, timeout=20)
    r.raise_for_status()
    out = []
    for row in r.json():
        if "document" in row:
            doc = row["document"]
            doc_id = doc["name"].split("/")[-1]
            out.append((doc_id, doc["name"], decode_doc(doc)))
    return out

def mark_notified(token: str, doc_name: str):
    url = f"https://firestore.googleapis.com/v1/{doc_name}?updateMask.fieldPaths=notifiedTelegram"
    r = requests.patch(
        url,
        headers={"Authorization": f"Bearer {token}"},
        json={"fields": {"notifiedTelegram": {"booleanValue": True}}},
        timeout=15
    )
    r.raise_for_status()

def send_tg(text: str) -> bool:
    r = requests.post(
        f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage",
        json={"chat_id": CHAT_ID, "text": text, "parse_mode": "HTML"},
        timeout=15
    )
    return r.ok

def fmt_order(doc_id: str, d: dict) -> str:
    items = d.get("items") or []
    lignes = "\n".join(
        f"• {x.get('qty', 1)}x {x.get('nom', '?')} ({int(x.get('prix', 0) * x.get('qty', 1)):,} F)".replace(",", " ")
        for x in items
    )
    total = f"{int(d.get('total', 0)):,} F".replace(",", " ")
    note = f"\n<b>Note :</b> {d['note']}" if d.get("note") else ""
    return (
        f"🛒 <b>[COMMANDE WHATSAPP]</b> {d.get('ref', doc_id)}\n"
        f"{lignes}\n"
        f"<b>Total :</b> {total}\n"
        f"<b>Client :</b> {d.get('clientNom', 'Client')} ({d.get('clientTel', '-')})"
        f"{note}"
    )

def fmt_audit(doc_id: str, d: dict) -> str:
    kind = d.get("type", "MODIF")
    nom = d.get("nom", doc_id)
    by = d.get("by", "?")
    if kind == "MODIF":
        delta = f" ({d.get('avantPrix')} → {d.get('apresPrix')} F)"
    elif d.get("apresPrix") is not None:
        delta = f" ({d.get('apresPrix')} F)"
    else:
        delta = ""
    return f"🛠️ <b>[AUDIT {kind}]</b> {nom}{delta}\n<i>Par :</i> {by}"

def main():
    send_tg("✅ Pont Chez Jean actif (<code>orders</code> &amp; <code>audit_logs</code>).")
    while True:
        try:
            token = get_access_token()
            for doc_id, doc_name, data in query_unnotified(token, "orders"):
                if send_tg(fmt_order(doc_id, data)):
                    mark_notified(token, doc_name)
            for doc_id, doc_name, data in query_unnotified(token, "audit_logs"):
                if send_tg(fmt_audit(doc_id, data)):
                    mark_notified(token, doc_name)
        except Exception as e:
            print("[ERREUR]", e)
        time.sleep(POLL_SECONDS)

if __name__ == "__main__":
    main()
