import json, os
p=os.path.expanduser(r"~\.claude.json")
try:
    with open(p, "r", encoding="utf-8-sig") as f:
        j=json.load(f)
    print("top_keys:", ",".join(sorted(j.keys())))
    print("top_mcpServers:", ",".join(sorted((j.get("mcpServers") or {}).keys())))
    for name, proj in (j.get("projects") or {}).items():
        ms=(proj or {}).get("mcpServers") or {}
        if ms:
            print("project:", name, "mcpServers:", ",".join(sorted(ms.keys())))
except Exception as e:
    print("parse_error:", type(e).__name__, str(e)[:200])
