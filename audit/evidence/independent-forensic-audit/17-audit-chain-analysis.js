const fs=require('fs'),crypto=require('crypto');
const p='audit/events.jsonl';
const buf=fs.readFileSync(p);
const sha=crypto.createHash('sha256').update(buf).digest('hex');
const lines=buf.toString('utf8').split(/\r?\n/).filter(Boolean);
let valid=0,invalid=[],withHash=0,withPrev=0; const types={}, bad=[];
lines.forEach((l,i)=>{ try{const o=JSON.parse(l); valid++; types[o.event_type]=(types[o.event_type]||0)+1; if('hash' in o)withHash++; if('prev_hash' in o)withPrev++; if(!('hash' in o)||!('prev_hash' in o)) bad.push(i+1);}catch(e){ invalid.push({line:i+1,err:e.message.slice(0,80)}); } });
console.log(JSON.stringify({file:p,bytes:buf.length,sha256:sha,lines:lines.length,valid_json:valid,invalid_json:invalid,events_with_hash:withHash,events_with_prev_hash:withPrev,event_types:types,missing_hash_sample:bad.slice(0,10)},null,2));
// tolerant totals for metrics comparison
let task_created=0, completed_new_status=0, completed_status=0, veto=0;
for(const l of lines){ try{const o=JSON.parse(l); if(o.event_type==='task_created')task_created++; if(o.event_type==='task_status_updated'){ if(o.details&&o.details.status==='COMPLETED')completed_status++; if(o.details&&o.details.new_status==='COMPLETED')completed_new_status++; } if(o.event_type==='compliance_veto'||o.event_type==='security_veto')veto++;}catch(e){} }
console.log(JSON.stringify({tolerant_expected:{tasks:task_created,completed_metric_definition:completed_status,completed_new_status:completed_new_status,vetoes:veto}},null,2));
