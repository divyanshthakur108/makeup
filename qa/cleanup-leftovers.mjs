import fs from 'node:fs'; import path from 'node:path';
const API='http://localhost:5051/api';
const env=Object.fromEntries(fs.readFileSync(path.resolve(import.meta.dirname,'..','backend','.env'),'utf8').split(/\r?\n/).filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
const J={'content-type':'application/json'};
const tok=(await (await fetch(API+'/auth/login',{method:'POST',headers:J,body:JSON.stringify({email:env.ADMIN_EMAIL,password:env.ADMIN_PASSWORD})})).json()).data.token;
const A={...J,Authorization:'Bearer '+tok};
for(const p of (await (await fetch(API+'/admin/portfolio?limit=100',{headers:A})).json()).data.filter(x=>x.title==='QA temp item')) console.log('portfolio',(await fetch(`${API}/admin/portfolio/${p._id}`,{method:'DELETE',headers:A})).status);
for(const m of (await (await fetch(API+'/admin/media?limit=100',{headers:A})).json()).data.filter(x=>x.originalName==='qa-upload.png')) console.log('media',(await fetch(`${API}/admin/media/${m._id}`,{method:'DELETE',headers:A})).status);
for(const u of (await (await fetch(API+'/admin/users',{headers:A})).json()).data.filter(x=>x.email.endsWith('@example.test'))) console.log('user',(await fetch(`${API}/admin/users/${u._id}`,{method:'DELETE',headers:A})).status);
