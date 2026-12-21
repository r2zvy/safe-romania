const ALLOWED_ORIGIN = "https://r2zvy.github.io";
const ANM_URL = "https://opendata.geo.meteoromania.ro/data/warnings/current.geojson";
const MAPN_URL = "https://www.mapn.ro/cpresa/index.php";

function cors(origin) {
  const ok = origin === ALLOWED_ORIGIN || origin === "http://localhost:8788";
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status=200, origin=ALLOWED_ORIGIN) {
  return new Response(JSON.stringify(data), {
    status, headers: {...cors(origin), "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store"}
  });
}
function clean(v, max=1200) {
  return String(v ?? "").replace(/<[^>]*>/g," ").replace(/&nbsp;/gi," ")
    .replace(/&amp;/gi,"&").replace(/&#39;/g,"'").replace(/&quot;/g,'"')
    .replace(/\s+/g," ").trim().slice(0,max);
}
function pick(p, keys) {
  for (const k of keys) if (p && p[k] != null && p[k] !== "") return p[k];
  return "";
}
async function save(db, a) {
  await db.prepare(`INSERT INTO alerts
    (id,category,level,title,summary,county,issuer,source_url,published_at,expires_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET category=excluded.category, level=excluded.level,
    title=excluded.title, summary=excluded.summary, county=excluded.county,
    issuer=excluded.issuer, source_url=excluded.source_url,
    published_at=COALESCE(excluded.published_at,alerts.published_at),
    expires_at=excluded.expires_at, updated_at=excluded.updated_at`)
    .bind(a.id,a.category,a.level,a.title,a.summary,a.county,a.issuer,a.sourceUrl,
      a.publishedAt||null,a.expiresAt||null,new Date().toISOString()).run();
}
async function syncAnm(env) {
  const res = await fetch(ANM_URL,{headers:{"User-Agent":"SAFE-Romania/1.0 contact: public-information-app"},cf:{cacheTtl:0}});
  if (!res.ok) throw new Error("ANM feed HTTP "+res.status);
  const data = await res.json();
  for (const f of (data.features||[])) {
    const p=f.properties||{};
    const id=String(p.identifier||p.id||f.id||JSON.stringify([p.type,p.onset,p.expires,p.text]).slice(0,180));
    const level=String(p.level||p.severity||"").toLowerCase();
    const color=level.includes("red")||level.includes("roș")||level==="3"?"urgent":
      level.includes("orange")||level.includes("portocal")||level==="2"?"warning":"info";
    const title=clean(pick(p,["headline","title","phenomenon","event","type"])||"Avertizare meteorologică",180);
    const summary=clean(pick(p,["description","text","summary","instruction"])||title,1500);
    const areas=pick(p,["areas","areaDesc","county","counties","geocode"]);
    await save(env.DB,{id:"anm-"+id,category:"weather",level:color,title,summary,
      county:clean(Array.isArray(areas)?areas.join(", "):areas||"România",220),
      issuer:"ANM",sourceUrl:"https://www.meteoromania.ro/avertizari/",
      publishedAt:pick(p,["sent","published","onset"]),expiresAt:pick(p,["expires","ends"])});
  }
}
async function syncMapn(env) {
  const res=await fetch(MAPN_URL,{headers:{"User-Agent":"SAFE-Romania/1.0 public information reader"},cf:{cacheTtl:0}});
  if(!res.ok)throw new Error("MApN archive HTTP "+res.status);
  const html=await res.text();
  const re=/<a[^>]+href=["']([^"']*\/cpresa\/\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m, count=0, seen=new Set();
  while((m=re.exec(html))&&count<35){
    const href=m[1].startsWith("http")?m[1]:"https://www.mapn.ro"+(m[1].startsWith("/")?m[1]:"/"+m[1]);
    const title=clean(m[2],220);
    if(!title||seen.has(href))continue; seen.add(href);
    const id=(href.match(/\/(\d+)_/)||href.match(/\/(\d+)/)||[])[1];
    if(!id)continue;
    await save(env.DB,{id:"mapn-"+id,category:"security",level:"info",title,
      summary:"Comunicat publicat de Ministerul Apărării Naționale. Deschide sursa oficială pentru conținutul integral.",
      county:"România",issuer:"MApN",sourceUrl:href,publishedAt:null,expiresAt:null});
    count++;
  }
}
async function syncAll(env) {
  const results={anm:"pending",mapn:"pending",checkedAt:new Date().toISOString()};
  try{await syncAnm(env);results.anm="ok"}catch(e){results.anm="error: "+String(e.message||e)}
  try{await syncMapn(env);results.mapn="ok"}catch(e){results.mapn="error: "+String(e.message||e)}
  await env.DB.prepare("INSERT INTO sync_log (checked_at, result_json) VALUES (?,?)")
    .bind(results.checkedAt,JSON.stringify(results)).run();
  return results;
}
export default {
  async fetch(request,env) {
    const origin=request.headers.get("Origin")||ALLOWED_ORIGIN;
    if(request.method==="OPTIONS")return new Response(null,{headers:cors(origin)});
    const url=new URL(request.url);
    if(url.pathname==="/health")return json({ok:true,service:"SAFE Romania API",time:new Date().toISOString()},200,origin);
    if(url.pathname==="/api/alerts"&&request.method==="GET"){
      const category=url.searchParams.get("category");
      const limit=Math.min(Number(url.searchParams.get("limit")||150),300);
      let query="SELECT * FROM alerts ORDER BY COALESCE(published_at,updated_at) DESC LIMIT ?";
      let rows;
      if(category&&category!=="all"&&category!=="archive"){
        rows=await env.DB.prepare("SELECT * FROM alerts WHERE category=? ORDER BY COALESCE(published_at,updated_at) DESC LIMIT ?").bind(category,limit).all();
      }else if(category==="archive"){
        rows=await env.DB.prepare("SELECT * FROM alerts WHERE expires_at IS NOT NULL AND expires_at < ? ORDER BY expires_at DESC LIMIT ?").bind(new Date().toISOString(),limit).all();
      }else{
        rows=await env.DB.prepare(query).bind(limit).all();
      }
      const alerts=(rows.results||[]).map(r=>({id:r.id,category:r.category,level:r.level,title:r.title,
        summary:r.summary,county:r.county,issuer:r.issuer,sourceUrl:r.source_url,
        publishedAt:r.published_at,expiresAt:r.expires_at,archived:!!(r.expires_at&&r.expires_at<new Date().toISOString())}));
      return json({alerts,updatedAt:new Date().toISOString(),count:alerts.length},200,origin);
    }
    if(url.pathname==="/api/status"){
      const row=await env.DB.prepare("SELECT checked_at,result_json FROM sync_log ORDER BY id DESC LIMIT 1").first();
      return json({lastSync:row?.checked_at||null,result:row?JSON.parse(row.result_json):null},200,origin);
    }
    return json({error:"Not found"},404,origin);
  },
  async scheduled(event,env,ctx){ctx.waitUntil(syncAll(env));}
};
