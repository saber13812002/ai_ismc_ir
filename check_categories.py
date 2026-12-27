# Check admin categories page renders (authenticated via token)
import json, subprocess, time, urllib.request
import websocket

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9351

def connect():
    for _ in range(20):
        try:
            data = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
            page = [t for t in data if t["type"] == "page"][0]
            return websocket.create_connection(page["webSocketDebuggerUrl"], timeout=30)
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("no CDP")

proc = subprocess.Popen([
    CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
    f"--remote-debugging-port={PORT}", "--window-size=1400,900",
    "--hide-scrollbars", "about:blank"
], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
ws = connect()
mid = [0]
def send(method, params=None):
    mid[0] += 1
    ws.send(json.dumps({"id": mid[0], "method": method, "params": params or {}}))
    while True:
        msg = json.loads(ws.recv())
        if msg.get("id") == mid[0]:
            return msg

def ev(expr):
    res = send("Runtime.evaluate", {"expression": expr, "returnByValue": True})
    return res.get("result", {}).get("result", {}).get("value")

send("Page.enable"); send("Log.enable"); send("Runtime.enable")
send("Page.navigate", {"url": "https://admin.ai.ismc.ir/login"})
time.sleep(5)
TOKEN = open("token_clean.txt", encoding="utf-8").read().strip()
send("Runtime.evaluate", {"expression": f"localStorage.setItem('auth_token', {json.dumps(TOKEN)}); document.cookie='auth_token={TOKEN}; path=/'; 'ok'", "returnByValue": True})

for path in ["/dashboard/categories"]:
    print("=" * 20, path)
    send("Page.navigate", {"url": "https://admin.ai.ismc.ir" + path})
    time.sleep(8)
    print("URL:", ev("location.href"))
    body = ev("document.body ? document.body.innerText.slice(0,1200) : 'NO BODY'")
    print("BODY:", (body or "").encode('utf-8', 'replace').decode('utf-8'))
    print("TABLE ROWS:", ev("document.querySelectorAll('table tbody tr').length"))
ws.close()
proc.kill()