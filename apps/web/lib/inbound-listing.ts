const rescueKeywords = ['tomato','tomatoes','mango','mangoes','pepper','peppers','pineapple','pineapples','plantain','plantains','cassava','yam','yams','fish','vegetable','vegetables','fruit','fruits','bread','food','produce'];
const exchangeKeywords = ['husk','husks','peel','peels','sawdust','scrap','scraps','offcut','offcuts','plastic','textile','fabric','wood','glass','metal','packaging','pallet','pallets','oil'];
const unitPattern = '(kg|kgs|kilograms?|tonnes?|tons?|crates?|bags?|pieces?|pcs|litres?|liters?|boxes?|sacks?|buckets?)';

function cleanTitle(v:string){return v.replace(/^of\s+/i,'').replace(/[.;]+$/,'').trim().replace(/\b(rescue|exchange)\b/ig,'').trim()}
function titleCase(v:string){return v.replace(/\b\w/g,c=>c.toUpperCase())}
function normalizeUnit(unit:string){const u=unit.toLowerCase();if(/^kgs?|kilograms?$/.test(u))return'kg';if(/^tons?|tonnes?$/.test(u))return'tonnes';if(/^crates?$/.test(u))return'crates';if(/^bags?$/.test(u))return'bags';if(/^pieces?|pcs$/.test(u))return'pieces';if(/^litres?|liters?$/.test(u))return'litres';if(/^boxes?$/.test(u))return'boxes';if(/^sacks?$/.test(u))return'sacks';if(/^buckets?$/.test(u))return'buckets';return u}

export function parseInboundListing(text:string){
  const raw=text.trim().replace(/\s+/g,' ');
  const lower=raw.toLowerCase();
  const qtyMatch=raw.match(new RegExp(`(?:^|\\b)(\\d+(?:\\.\\d+)?)\\s*${unitPattern}\\b`,'i'));
  const quantity=qtyMatch?Number(qtyMatch[1]):null;
  const unit=qtyMatch?normalizeUnit(qtyMatch[2]):null;
  const parts=raw.split(/[,|]/).map(x=>x.trim()).filter(Boolean);
  let title='';
  if(qtyMatch){
    const after=raw.slice((qtyMatch.index||0)+qtyMatch[0].length).split(/[,|]/)[0]||'';
    title=cleanTitle(after);
  }
  if(!title && parts.length) title=cleanTitle(parts[0].replace(new RegExp(`^\\d+(?:\\.\\d+)?\\s*${unitPattern}\\s*`,'i'),''));
  const location=parts.find((p,i)=>i>0&&!/harvest|today|tomorrow|expire|price|ghs|cedi|available|condition|grade/i.test(p))||'';
  const priceMatch=raw.match(/(?:ghs|gh¢|cedis?)\s*([\d,.]+)|([\d,.]+)\s*(?:ghs|gh¢|cedis?)/i);
  const askingPrice=priceMatch?Number(String(priceMatch[1]||priceMatch[2]).replace(/,/g,'')):null;
  let kind:'rescue'|'exchange'='exchange';
  if(/\brescue\b/i.test(raw)||rescueKeywords.some(k=>lower.includes(k)))kind='rescue';
  if(/\bexchange\b/i.test(raw)||exchangeKeywords.some(k=>lower.includes(k)))kind='exchange';
  const category=title?titleCase(title.split(/\s+/).slice(-2).join(' ')):(kind==='rescue'?'Food / produce':'Reusable material');
  const harvestedAt=/harvested?\s+today/i.test(raw)?new Date().toISOString():null;
  let expiresAt:string|null=null;
  if(/expire[sd]?\s+tomorrow|expires?\s+tomorrow|until\s+tomorrow/i.test(raw)){const d=new Date();d.setDate(d.getDate()+1);expiresAt=d.toISOString()}
  return {raw,kind,title:title||category,category,quantity,unit,locationLabel:location,askingPrice,harvestedAt,expiresAt,confidence:[quantity,unit,title,location].filter(Boolean).length/4};
}
