import sqlite3, os, json
db=os.path.expanduser(r"~\.n8n\database.sqlite")
con=sqlite3.connect("file:"+db.replace("\\","/")+"?mode=ro", uri=True)
con.execute("PRAGMA query_only=ON")
cur=con.cursor()
print("user columns:", [r[1] for r in cur.execute("PRAGMA table_info(user)")])
print("users count:", cur.execute("select count(*) from user").fetchone()[0])
cols=[r[1] for r in cur.execute("PRAGMA table_info(user)")]
safe=[c for c in cols if c.lower() not in ("password","passwordhash","mfaSecret","mfaRecoveryCodes","authIdentity")]
print("user safe columns:", [c for c in cols if c in ("id","email","firstName","lastName","createdAt","updatedAt","roleSlug","isOwner","disabled","mfaEnabled")])
for r in cur.execute("select "+",".join([c for c in ("id","firstName","lastName","createdAt","updatedAt") if c in cols])+" from user"):
    print(" user row:", r)
print("all settings keys:")
for r in cur.execute("select key, value from settings order by key"):
    k=r[0]; v=str(r[1])
    if any(x in k.lower() for x in ("secret","token","password","key")):
        v="[REDACTED]"
    print(" ", k, "=", v[:120])
for t in ["instance_ai_mcp_registry_connections","mcp_registry_server"]:
    try:
        print(t, "columns:", [c[1] for c in cur.execute("PRAGMA table_info("+t+")")])
        print(t, "count:", cur.execute("select count(*) from "+t).fetchone()[0])
    except Exception as e: print(t,"ERR",e)
print("workflow_entity columns:", [c[1] for c in cur.execute("PRAGMA table_info(workflow_entity)")])
print("credentials_entity columns:", [c[1] for c in cur.execute("PRAGMA table_info(credentials_entity)")])
print("execution_entity columns:", [c[1] for c in cur.execute("PRAGMA table_info(execution_entity)")])
print("workflow count:", cur.execute("select count(*) from workflow_entity").fetchone()[0])
print("credential count:", cur.execute("select count(*) from credentials_entity").fetchone()[0])
print("execution count:", cur.execute("select count(*) from execution_entity").fetchone()[0])
con.close()
