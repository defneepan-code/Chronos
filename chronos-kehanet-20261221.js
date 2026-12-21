(()=>{
'use strict';
const DAY=86400000,R=Math.PI/180;
const P=[
 ['Merkür', [0.38709843,0.20563661,7.00559432,252.25166724,77.45771895,48.33961819],[0,.00002123,-.00590158,149472.67486623,.15940013,-.12214182],[], '#c3ac86'],
 ['Venüs',[.72332102,.00676399,3.39777545,181.97970850,131.76755713,76.67261496],[-.00000026,-.00005107,.00043494,58517.81560260,.05679648,-.27274174],[],'#e4b66e'],
 ['Dünya',[1.00000018,.01673163,-.00054346,100.46691572,102.93005885,-5.11260389],[-.00000003,-.00003661,-.01337178,35999.37306329,.31795260,-.24123856],[],'#79a8bb'],
 ['Mars',[1.52371243,.09336511,1.85181869,-4.56813164,-23.91744784,49.71320984],[.00000097,.00009149,-.00724757,19140.29934243,.45223625,-.26852431],[],'#c57a61'],
 ['Jüpiter',[5.20248019,.04853590,1.29861416,34.33479152,14.27495244,100.29282654],[-.00002864,.00018026,-.00322699,3034.90371757,.18199196,.13024619],[-.00012452,.06064060,-.35635438,38.35125000],'#dfb48c'],
 ['Satürn',[9.54149883,.05550825,2.49424102,50.07571329,92.86136063,113.63998702],[-.00003065,-.00032044,.00451969,1222.11494724,.54179478,-.25015002],[.00025899,-.13434469,.87320147,38.35125000],'#f0d39b'],
 ['Uranüs',[19.18797948,.04685740,.77298127,314.20276625,172.43404441,73.96250215],[-.00020455,-.00001550,-.00180155,428.49512595,.09266985,.05739699],[.00058331,-.97731848,.17689245,7.67025000],'#a6d6ca'],
 ['Neptün',[30.06952752,.00895439,1.77005520,304.22289287,46.68158724,131.78635853],[.00006447,.00000818,.00022400,218.46515314,.01009938,-.00606302],[-.00041348,.68346318,-.10162547,7.67025000],'#8f9fdb']
];
const norm=v=>((v%360)+360)%360;
const iso=t=>new Date(t).toISOString().slice(0,10);
function parseDay(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;let v=Date.parse(s+'T12:00:00Z');return Number.isFinite(v)&&iso(v)===s?v:NaN}
function cart(planet,T){
 const [name,base,rates,extra]=planet;let [a,e,I,L,p,O]=base.map((x,i)=>x+rates[i]*T);
 let M=L-p;
 if(extra.length){let [b,c,s,f]=extra;M+=b*T*T+c*Math.cos(f*T*R)+s*Math.sin(f*T*R)}
 M=(norm(M+180)-180)*R;let E=M+e*Math.sin(M);
 for(let i=0;i<15;i++){const d=(M-E+e*Math.sin(E))/(1-e*Math.cos(E));E+=d;if(Math.abs(d)<1e-12)break}
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),w=(p-O)*R,o=O*R,inc=I*R;
 const X=x*Math.cos(w)-y*Math.sin(w),Y=x*Math.sin(w)+y*Math.cos(w);
 return [X*Math.cos(o)-Y*Math.cos(inc)*Math.sin(o),X*Math.sin(o)+Y*Math.cos(inc)*Math.cos(o),Y*Math.sin(inc)];
}
function positions(t){
 const T=(t/DAY+2440587.5-2451545)/36525,earth=cart(P[2],T);
 return P.filter((_,i)=>i!==2).map(p=>{const v=cart(p,T).map((x,i)=>x-earth[i]);return {name:p[0],longitude:norm(Math.atan2(v[1],v[0])/R),color:p[4]}})
}
const gap=(a,b)=>Math.abs(norm(a-b+180)-180);
function aspects(pos){
 let out=[];
 for(let i=0;i<pos.length;i++)for(let j=i+1;j<pos.length;j++){
  const d=gap(pos[i].longitude,pos[j].longitude);
  if(d<=8||d>=172) out.push({i,j,a:pos[i].name,b:pos[j].name,type:d<=8?'Kavuşum':'Karşıtlık',angle:d,orb:d<=8?d:180-d});
 }
 return out.sort((x,y)=>x.orb-y.orb);
}
function matches(pos,target){return target.length>0&&target.every(x=>{const d=gap(pos[x.i].longitude,pos[x.j].longitude);return x.type==='Kavuşum'?d<=8:d>=172})}

const $=id=>document.getElementById(id), nf=(n,d=0)=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fdate=s=>s.split('-').reverse().join('.');
const src={earthquake:'NOAA NCEI · önemli depremler',volcano:'NOAA NCEI · önemli volkan olayları',tsunami:'NOAA NCEI · kesin tsunami kayıtları',flood:'Global Flood Database · seçilmiş uydu kayıtları',storm:'GFZ · günlük Kp ≥5'};
const cache=new Map();
const inBox=(e,b)=>Number.isFinite(e[3])&&Number.isFinite(e[4])&&e[3]>=b.minlatitude&&e[3]<=b.maxlatitude&&e[4]>=b.minlongitude&&e[4]<=b.maxlongitude;
const historical=(events,date)=>{const lower=String(Math.max(1,Number(date.slice(0,4))-2000)).padStart(4,'0')+date.slice(4);return events.filter(e=>e[0]<date&&e[0]>=lower)};
function matchesDate(date,target){
 if(!target.length)return false;
 let p=cache.get(date);if(!p){p=positions(parseDay(date));cache.set(date,p)}return matches(p,target)
}
const matching=(a,target)=>a.filter(x=>matchesDate(x[0],target)).sort((a,b)=>b[0].localeCompare(a[0]));
const medianGap=rows=>{const d=[...new Set(rows.map(e=>e[0]))].sort().map(parseDay),g=d.slice(1).map((x,i)=>(x-d[i])/DAY).sort((a,b)=>a-b);return g.length?(g[Math.floor((g.length-1)/2)]+g[Math.floor(g.length/2)])/2:null};
const panel=(title,body)=>'<section class="oracle-result-panel"><h3>'+esc(title)+'</h3>'+body+'</section>';
const stat=(n,label)=>'<div class="oracle-stat"><strong>'+esc(n)+'</strong><span>'+esc(label)+'</span></div>';
const rowsHtml=(a,kind)=>a.map(e=>'<div class="oracle-event"><time>'+fdate(e[0])+'</time><div>'+esc(e[1])+(Number.isFinite(e[2])?' · '+(kind==='volcano'?'VEI ':kind==='storm'?'Kp ':'M ')+nf(e[2],1):'')+'</div></div>').join('');
function drawSky(p,target){
 const dots=p.map((v,i)=>{const a=(v.longitude-90)*R,r=82-(i%3)*12;return '<span class="oracle-planet" title="'+esc(v.name+' '+nf(v.longitude,1)+'°')+'" style="left:'+(100+r*Math.cos(a))+'px;top:'+(100+r*Math.sin(a))+'px;background:'+v.color+'">'+esc(v.name.slice(0,2))+'</span>'}).join('');
 const angles=target.map(x=>'<div class="oracle-angle"><b>'+esc(x.a+' · '+x.b)+'</b><span>'+esc(x.type)+' · '+nf(x.angle,1)+'°</span></div>').join('');
 return panel('Gezegen hizalanmaları','<div class="oracle-sky-wrap"><div class="oracle-sky"><span>Dünya</span>'+dots+'</div><div>'+ (angles||'<p class="muted">±8° içinde kavuşum veya karşıtlık yok.</p>')+'</div></div><p class="muted">NASA/JPL Kepler yaklaşımı, 12.00 UTC. Dünya merkezli ekliptik boylam. 0° / 180° ±8°; Ay dahil değil. Açıların yaklaşık değerleri gösterilir.</p>');
}
function category(title,events,target,kind,coverage,unknown=0,notAvailable=false){
 if(notAvailable)return panel(title,'<p class="muted">'+esc(coverage)+'</p>');
 const m=matching(events,target),g=medianGap(m);
 return panel(title,'<p class="muted">'+esc(coverage)+'</p><div class="oracle-stat-grid">'+stat(nf(events.length),'Geçmiş kayıt')+stat(target.length?nf(m.length):'—','Aynı hizalanma')+'</div>'+
 (unknown?'<p class="muted">'+nf(unknown)+' koordinatı eksik kayıt bölgesel karşılaştırmaya dahil edilmedi.</p>':'')+
 (g!==null?'<p>Farklı eşleşen olay günleri arasındaki medyan aralık <b>'+nf(g,1)+' gün</b>. Sabit döngü değildir.</p>':'')+
 (m.length?'<details open><summary>Son '+Math.min(8,m.length)+' eşleşen olay</summary>'+rowsHtml(m.slice(0,8),kind)+'</details>':'<p class="muted">'+(target.length?'Katalogda bu desenle eşleşen kayıt yok.':'Seçilen tarihte tanımlı hizalanma bulunmadı.')+'</p>'));
}
function historicalRates(events,date,target,start,end){
 const first=parseDay(start),last=Math.min(parseDay(end),parseDay(date)-DAY);
 if(!Number.isFinite(last)||last<first)return null;
 const days=new Set(events.map(e=>e[0]));let a=0,b=0,ea=0,eb=0;
 for(let t=first;t<=last;t+=DAY){
  const d=iso(t);
  let match;
  if(target.length)match=matchesDate(d,target);
  else{let p=cache.get(d);if(!p){p=positions(t);cache.set(d,p)}match=aspects(p).length===0;}
  const event=days.has(d);
  if(match){a++;if(event)ea++}else{b++;if(event)eb++}
 }
 return {a,b,ea,eb,start,last:iso(last)};
}
function earthquakePercent(events,date,target,world){
 const start=world?'2000-01-01':'2011-01-01',end='2025-12-31',threshold=world?'M≥7':'M≥5,5';
 const rates=historicalRates(events,date,target,start,end),minDays=30;
 const detail='<p class="muted">USGS ComCat · '+threshold+' · seçilen coğrafi alan · en az bir katalog depremi olan UTC günü. Seçilen tarihten sonraki kayıtlar kullanılmaz.</p>';
 const disclaimer='<p class="oracle-warning"><strong>Seçilen gün için gerçek deprem olasılığı: belirlenemiyor.</strong> Bu tarihsel yüzdeler ileriye dönük doğrulanmış tahmin değildir. %0, gelecekte deprem olmayacağı anlamına gelmez.</p>';
 if(!rates)return panel('Deprem ihtimali · tarihsel yüzde', '<div class="oracle-stat-grid">'+stat('—','Tarihsel sıklık')+stat('—','Diğer günlerde sıklık')+'</div><p>Seçilen tarihten önce modern katalog kapsamı yok.</p>'+detail+disclaimer);
 const {a,b,ea,eb,last}=rates;
 const pct=(count,n)=>n>=minDays?'%'+nf(100*count/n,2):'—';
 const label=target.length?'Benzer hizalanmalı geçmiş günlerde':'Tanımlı hizalanma olmayan geçmiş günlerde';
 return panel('Deprem ihtimali · tarihsel yüzde',
  '<div class="oracle-stat-grid">'+stat(pct(ea,a),label+' · '+nf(ea)+'/'+nf(a)+' deprem günü')+stat(pct(eb,b),'Diğer geçmiş günlerde · '+nf(eb)+'/'+nf(b)+' deprem günü')+'</div>'+
  (a<minDays||b<minDays?'<p class="muted">30 günden az örnek içeren grup için yüzde gösterilmez (asgari örnek eşiği; bilimsel doğrulama değildir).</p>':'')+
  '<p class="muted">'+fdate(start)+' – '+fdate(last)+' · Tarihsel sıklık = deprem görülen farklı günler / ilgili grubun toplam günleri × 100. Aynı gün birden çok olay olsa da bir gün sayılır.</p>'+detail+disclaimer+
  '<p class="muted"><a href="https://www.usgs.gov/faqs/can-you-predict-earthquakes" target="_blank" rel="noopener">USGS: Depremler tahmin edilebilir mi?</a></p>');
}
function coincidences(q,v,f,s,region){
 const sets=[q,v,f,s].map(a=>new Set(a.map(x=>x[0]))),labels=['Deprem','Volkan','Sel','Tsunami'];
 const pairs=[[0,1],[0,3],[1,3],...(region==='world'?[[0,2],[1,2]]:[])];
 const blocks=pairs.map(([i,j])=>{const dates=[...sets[i]].filter(x=>sets[j].has(x)).sort().reverse();return '<div class="oracle-angle"><b>'+labels[i]+' / '+labels[j]+'</b><span>'+nf(dates.length)+' aynı gün'+(dates.length?' · '+dates.slice(0,3).map(fdate).join(', '):'')+'</span></div>'}).join('');
 return panel('Üst üste gelen tarihsel olaylar','<p class="muted">Seçilen tarihten önceki kayıtlı olay başlangıçları. Aynı gün sayılır; tek bir olay zincirinin parçaları da olabilir.</p>'+blocks+'<p class="muted">Kayıt yoğunluğu dönemlere göre değişir. Çakışma nedensellik göstermez.</p>');
}
function render(d,date,region){
 const p=positions(parseDay(date)),target=aspects(p),box=d.boxes.find(x=>x.id===region),world=region==='world';
 if(!world&&!box)throw new Error('Bölge seçimi geçersiz.');
 cache.clear();
 const qAll=historical(d.earthquake,date),vAll=historical(d.volcano,date),tAll=historical(d.tsunami,date);
 const filt=a=>world?a:a.filter(e=>inBox(e,box)),unknown=a=>world?0:a.filter(e=>!Number.isFinite(e[3])||!Number.isFinite(e[4])).length;
 const q=filt(qAll),v=filt(vAll),ts=filt(tAll),f=world?historical(d.flood,date):[],storm=historical(d.storm,date);
 const modern=world?historical(d.globalModern,date):historical((d.regionalModern[box.parent??box.id]??[]).filter(e=>inBox(e,box)),date);
 const matched=matching(q,target);
 const title='<div class="oracle-result-head"><div><small>CHRONOS · Tarihsel yorum</small><h2>'+fdate(date)+'</h2><p>'+esc(world?'Dünya geneli':box.label)+'</p></div><span class="oracle-version">Deneysel</span></div>';
 const synthesis=target.length?'<p>Seçilen tarihte '+target.length+' gezegen çifti tanımlı açıya yakın. Önceki '+nf(q.length)+' önemli deprem kaydı içinde '+nf(matched.length)+' kayıt aynı desenle eşleşiyor.</p>':'<p>Seçilen tarihte tanımlı kavuşum veya karşıtlık bulunmadı. Bu durum afet olmayacağı anlamına gelmez.</p>';
 let out=title+earthquakePercent(modern,date,target,world)+panel('Tarihsel sentez',synthesis+'<p class="oracle-warning">Bu veriler belirli bir günde, bölgede veya büyüklükte deprem ya da afet gerçekleşeceğini göstermez. Doğrulanmış bir tahmin kuralı yoktur.</p>'+
 (!world?'<p class="muted">Bölge sınırı: '+box.minlatitude+'°–'+box.maxlatitude+'° enlem, '+box.minlongitude+'°–'+box.maxlongitude+'° boylam. Coğrafi dikdörtgen, resmi fay veya ülke sınırı değildir.</p>':'')+'<p class="muted">Arşiv 20.12.2026 tarihli sabit veri kopyasıdır. Seçilen tarihten sonraki kayıt kullanılmaz; 2.000 yıllık geçmiş penceresi, mevcut kapsamla sınırlıdır.</p>')+drawSky(p,target);
 out+=category('Tarihsel depremler',q,target,'earthquake',src.earthquake+' · 26–2026 sorgusu, gün bilgisi bulunan kayıtlar.',unknown(qAll));
 out+=category('Modern depremler',modern,target,'earthquake','USGS ComCat · '+(world?'M≥7, 2000–2025':'M≥5,5, 2011–2025'),0,date<=(world?'2000-01-01':'2011-01-01'));
 out+=category('Volkanik faaliyet',v,target,'volcano',src.volcano+' · 26–2026 sorgusu',unknown(vAll));
 out+=category('Tsunami',ts,target,'tsunami',src.tsunami+' · 26–2026 sorgusu',unknown(tAll));
 out+=category('Seller',f,target,'flood',world?src.flood+' · 2000–2018, seçilmiş 913 olay.':'Sel başlangıç arşivinde bölgesel koordinatlar yok; Dünya geneli seçilirse değerlendirilir.',0,!world||date<='2000-01-01');
 out+=category('Jeomanyetik fırtına (küresel)',storm,target,'storm',src.storm+' · 2011–2025. Bölgesel bir ölçüm veya Güneş patlaması kaydı değildir.',0,date<='2011-01-01');
 out+=panel('Güneş patlamaları','<p class="muted">Doğrulanmış patlama kataloğu henüz yok. Bu verinin eksikliği sıfır olay olarak değerlendirilmez.</p>');
 out+=coincidences(q,v,f,ts,region);
 const volcanoDays=new Map();for(const e of v){const k=e[0];if(!volcanoDays.has(k))volcanoDays.set(k,[]);volcanoDays.get(k).push(e)}
 const near=[];let nearCount=0;
 for(const e of matched){const t=parseDay(e[0]);for(let i=-3;i<=3;i++){for(const ve of (volcanoDays.get(iso(t+i*DAY))??[])){nearCount++;if(near.length<8)near.push([e,ve])}}}
 out+=panel('Deprem ve volkan · ±3 gün',target.length?'<p>'+nf(nearCount)+' tarihsel kayıt çifti, aynı hizalanmalı deprem ve ±3 gün çevresindeki volkan olayı.</p>'+near.map(([e,ve])=>'<div class="oracle-event"><time>'+fdate(e[0])+'</time><div>'+esc(e[1])+'<br><small>'+esc(ve[1])+' · '+fdate(ve[0])+'</small></div></div>').join('')+'<p class="muted">Eşleşmeler olay sayısı değil, kayıt çifti sayısıdır; nedensellik göstermez.</p>':'<p class="muted">Tanımlı hizalanma yok.</p>');
 out+=panel('Kaynaklar ve yöntem','<p>Yalnızca açık kaynakların olay tarihi, konum ve ölçümleri kullanılmıştır. 2.000 yılın tamamında eşit kayıt yoğunluğu yoktur; olayların katalogda olmaması, gerçekleşmediğini göstermez.</p><p class="muted">Mevcut CHRONOS deney arşivi ve AI sunucusu değiştirilmedi. Bu modül hesaplamayı doğrudan cihazda yapar, ayrı giriş gerekmez.</p><p class="oracle-source-links"><a href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" target="_blank" rel="noopener">NASA/JPL</a> · <a href="https://www.ncei.noaa.gov/products/natural-hazards/tsunamis-earthquakes-volcanoes" target="_blank" rel="noopener">NOAA NCEI</a> · <a href="https://earthquake.usgs.gov/fdsnws/event/1/" target="_blank" rel="noopener">USGS</a> · <a href="https://developers.google.com/earth-engine/datasets/catalog/GLOBAL_FLOOD_DB_MODIS_EVENTS_V1" target="_blank" rel="noopener">GFD</a> · <a href="https://kp.gfz.de/" target="_blank" rel="noopener">GFZ</a></p>');
 return out;
}
const files=['earthquake-a','earthquake-b','hazards','regions'].map(x=>'chronos-catalog-'+x+'-20261220.b64');
async function readCatalogFile(path){const r=await fetch(path,{cache:'force-cache'});if(!r.ok)throw Error('Katalog HTTP '+r.status);const bytes=Uint8Array.from(atob((await r.text()).trim()),c=>c.charCodeAt(0));if(bytes[0]===31&&bytes[1]===139){if(typeof DecompressionStream==='undefined')throw Error('Bu tarayıcı güncel katalog biçimini desteklemiyor. Safari’yi güncelleyin.');const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return new Response(stream).json()}return JSON.parse(new TextDecoder().decode(bytes))}
let catalogPromise;
function loadCatalog(){if(!catalogPromise)catalogPromise=Promise.all(files.map(readCatalogFile)).then(parts=>{const d=Object.assign({},...parts);d.earthquake=[...d.earthquakeA,...d.earthquakeB];delete d.earthquakeA;delete d.earthquakeB;if(d.version!==1||d.earthquake?.length!==6120||d.volcano?.length!==712||d.tsunami?.length!==1091||d.globalModern?.length!==387||d.flood?.length!==913||!d.regionalModern||!d.boxes||!d.storm)throw Error('Katalog bütünlüğü doğrulanamadı');return d}).catch(e=>{catalogPromise=null;throw e});return catalogPromise}
const form=$('prophecy-form'),results=$('prophecy-results'),submit=$('prophecy-submit');
form.addEventListener('submit',async e=>{
 e.preventDefault();const date=$('prophecy-date').value,region=$('prophecy-region').value;
 if(!Number.isFinite(parseDay(date))||date<'0001-01-01'||date>'2999-12-31'){results.hidden=false;results.innerHTML='<p class="oracle-warning">0001–2999 arasında geçerli bir tarih gir.</p>';return}
 submit.disabled=true;submit.textContent='Analiz ediliyor…';results.hidden=false;results.innerHTML='<div class="panel" role="status">Açık kataloglar okunuyor ve gezegen açıları hesaplanıyor…</div>';
 try{const d=await loadCatalog();results.innerHTML=render(d,date,region);results.scrollIntoView({behavior:'smooth',block:'start'})}
 catch(err){results.innerHTML='<div class="panel"><h2>Analiz tamamlanamadı</h2><p>Gezegen geometrisi hesaplanabiliyor, ancak katalog yüklenemedi. Bağlantını kontrol edip Kehanet’e tekrar bas.</p>'+drawSky(positions(parseDay(date)),aspects(positions(parseDay(date))))+'<p class="muted">'+esc(err.message)+'</p></div>'}
 finally{submit.disabled=false;submit.textContent='Kehanet'}
});
})();
