const fs=require('fs'), cp=require('child_process');
function analyze(label, text){
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
 let valid=0, invalid=[], hash=0, types={};
 lines.forEach((l,i)=>{try{const o=JSON.parse(l);valid++;types[o.event_type]=(types[o.event_type]||0)+1;if(o.hash||o.prev_hash)hash++;}catch(e){invalid.push(i+1);}});
 console.log(JSON.stringify({label,lines:lines.length,valid,invalid,hash_fields:hash,types}));
}
analyze('WORKTREE audit/events.jsonl', fs.readFileSync('audit/events.jsonl','utf8'));
analyze('HEAD audit/events.jsonl', cp.execFileSync('git',['show','HEAD:audit/events.jsonl'],{encoding:'utf8'}));
