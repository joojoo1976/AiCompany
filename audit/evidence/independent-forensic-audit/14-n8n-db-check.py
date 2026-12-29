import sqlite3, os
db=os.path.expanduser(r"~\.n8n\database.sqlite")
uri="file:"+db.replace("\\","/")+"?mode=ro"
con=sqlite3.connect(uri, uri=True)
con.execute("PRAGMA query_only=ON")
cur=con.cursor()
print("integrity_check:", cur.execute("PRAGMA integrity_check").fetchone()[0])
print("journal_mode:", cur.execute("PRAGMA journal_mode").fetchone()[0])
tables=[r[0] for r in cur.execute("select name from sqlite_master where type='table' order by name")]
print("tables_count:", len(tables))
for t in ["workflow_entity","credentials_entity","execution_entity","user","settings","migrations","shared_workflow","project","project_relation","installed_packages","workflow_history"]:
    if t in tables:
        try: print(t, cur.execute('select count(*) from "'+t+'"').fetchone()[0])
        except Exception as e: print(t,"ERR",e)
print("mcp_like_tables:", [t for t in tables if "mcp" in t.lower()])
print("workflow summary:")
try:
    for row in cur.execute("select id, name, active, createdAt, updatedAt from workflow_entity order by id"):
        print(" ", row)
except Exception as e: print(" workflow query err",e)
print("credentials metadata (no data):")
try:
    for row in cur.execute("select id, name, type, createdAt from credentials_entity order by id"):
        print(" ", row)
except Exception as e: print(" cred query err",e)
print("users metadata (no password/hash):")
try:
    for row in cur.execute("select id, email, role, createdAt from user order by id"):
        print(" ", row)
except Exception as e: print(" user query err",e)
print("execution count:", cur.execute("select count(*) from execution_entity").fetchone()[0] if "execution_entity" in tables else "none")
if "settings" in tables:
    try:
        for row in cur.execute("select key, value from settings"):
            if any(k in row[0].lower() for k in ("mcp","auth","user","owner")):
                print(" setting", row)
    except Exception as e: print(" settings err",e)
if "migrations" in tables:
    try:
        print("migrations count:", cur.execute("select count(*) from migrations").fetchone()[0])
    except Exception as e: print(" migrations err", e)
con.close()
