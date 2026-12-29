const fs=require('fs');
const lines=fs.readFileSync('audit/events.jsonl','utf8').split(/\r?\n/).filter(Boolean);
const routes={}; let bad=0;
for(const l of lines){try{const o=JSON.parse(l); if(o.event_type==='task_auto_routed'){routes[o.resource]=(routes[o.resource]||0)+1;}}catch(e){bad++;}}
console.log(JSON.stringify({task_auto_routed_total:Object.values(routes).reduce((a,b)=>a+b,0), unique_resources:Object.keys(routes).length, per_resource:routes, invalid_json_lines:bad},null,2));
