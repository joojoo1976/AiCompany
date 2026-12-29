const fs=require('fs');
for (const p of ['audit/events.jsonl', process.argv[2]]) {
 const buf=fs.readFileSync(p); const lines=buf.toString('utf8').split(/\r?\n/).filter(Boolean);
 let valid=0, invalid=[], hash=0, types={};
 lines.forEach((l,i)=>{try{const o=JSON.parse(l);valid++;types[o.event_type]=(types[o.event_type]||0)+1;if(o.hash||o.prev_hash)hash++;}catch(e){invalid.push(i+1);}});
 console.log(JSON.stringify({file:p,lines:lines.length,valid,invalid,hash_fields:hash,types}));
}
