// Données par défaut : valeurs fournies pour la démonstration du projet.
const defaultTrendRows = [
  ['Huile de table 5L',78,12], ['Sucre granulé 2kg',55,-4],
  ['Farine de blé 5kg',62,6], ['Thé vert 200g',84,18],
  ['Sardines en conserve',71,3], ['Jus d’orange 1L',66,9],
  ['Eau minérale 1,5L',90,15], ['Café moulu 250g',58,-7],
  ['Lentilles 1kg',49,-2], ['Tomates concentrées',60,1],
  ['Pâtes alimentaires 1kg',52,-5], ['Biscuits assortis',74,11]
];

function seededTrendData(){
  return defaultTrendRows.map(([productName,index,changePct])=>{
    const product=state.products.find(p=>p.name===productName);
    return {productId:product?.id||null,productName,index,changePct,updatedAt:'2026-12-05'};
  });
}

if(!Array.isArray(state.trends)||!state.trends.length)state.trends=seededTrendData();
state.promoDrafts ||= [];

// Keep the bonus pages in the same role-aware navigation as the main app.
function renderNav(){
  const extras=[
    ['promotions','✦','Promotions',['patron']],
    ['trends','⌁','Tendances du marché',['patron','superviseur']]
  ];
  document.querySelector('#nav').innerHTML=navItems.concat(extras).filter(x=>x[3].includes(state.user)).map(x=>`<button class="nav-item ${state.page===x[0]?'active':''}" data-page="${x[0]}"><span class="nav-icon">${x[1]}</span><span class="nav-text">${x[2]}</span>${x[0]==='orders'&&state.orders.filter(o=>o.status==='À valider').length?`<span class="nav-badge">${state.orders.filter(o=>o.status==='À valider').length}</span>`:''}</button>`).join('');
}

function promotionSuggestions(){
  const sold=delivered(),recent=sold.slice(-5),previous=sold.slice(-10,-5);
  return state.products.map(p=>{
    const units=orders=>orders.reduce((sum,o)=>sum+o.lines.filter(l=>l.productId===p.id).reduce((v,l)=>v+l.qty,0),0);
    const now=units(recent),before=units(previous),change=before?((now-before)/before)*100:0,rate=p.price?(p.price-p.buy)/p.price*100:0;
    const discount=Math.max(0,Math.min(15,Math.floor(rate-1))),promo=Math.max(p.buy,Math.round(p.price*(1-discount/100)*100)/100);
    const reason=rate>=30?'Marge attractive':before&&change<0?'Ventes en baisse':'Potentiel de promotion';
    return {p,now,before,change,rate,discount,promo,reason,score:(rate>=20?2:0)+(before&&change<0?2:0)+(p.stock>100?1:0)};
  }).filter(x=>x.discount>0).sort((a,b)=>b.score-a.score||b.rate-a.rate);
}

function promotionsPage(){
  const suggestions=promotionSuggestions();
  return `${heading('BONUS · PUBLICITÉ','Promotions produits','Suggestions calculées selon les marges et les ventes observées.',`<span class="pill blue">Brouillons : ${state.promoDrafts.length}</span>`)}<div class="invoice-lock">Le prix conseillé reste supérieur ou égal au prix d’achat. La publication Facebook n’est pas configurée ; les actions créent un brouillon de campagne.</div><section class="panel table-panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Produits à promouvoir</div><div class="panel-subtitle">Remise calculée pour préserver la marge brute</div></div></div><div class="table-wrap"><table><thead><tr><th>Produit</th><th>Motif</th><th>Prix actuel</th><th>Remise conseillée</th><th>Prix promotionnel</th><th>Marge restante</th><th></th></tr></thead><tbody>${suggestions.slice(0,10).map(x=>`<tr><td><span class="product-icon">${x.p.icon}</span> <span class="strong">${esc(x.p.name)}</span></td><td>${x.reason}${x.before?` · ${fmt(x.change)} % ventes`:''}</td><td>${money(x.p.price)}</td><td><span class="pill green">${x.discount} %</span></td><td class="strong">${money(x.promo)}</td><td>${money(x.promo-x.p.buy)} / unité</td><td><button class="small-link" data-action="promo-draft" data-id="${x.p.id}">Créer brouillon</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">Aucune promotion sans perte possible.</td></tr>'}</tbody></table></div><div class="table-foot"><span>Remise maximale limitée à la marge produit, avec une marge de sécurité de 1 %.</span><span>${suggestions.length} suggestion(s)</span></div></section>`;
}

function salesForProduct(productId){
  return delivered().reduce((sum,order)=>sum+order.lines.filter(line=>line.productId===productId).reduce((n,line)=>n+line.qty,0),0);
}

// Les ventes faibles sont strictement sous la moyenne de tout le catalogue.
function marketDecision(changePct,units,average){
  if(changePct===0)return 'Surveiller';
  const lowSales=units<average;
  if(changePct>0)return lowSales?'Mettre en avant':'Augmenter le stock';
  return lowSales?'Ne pas investir':'Surveiller';
}

function trendScatter(rows,average){
  const left=62,right=620,top=20,bottom=214,maxUnits=Math.max(1,average,...rows.map(x=>x.units)),xOf=units=>left+(units/maxUnits)*(right-left),yOf=index=>bottom-(index/100)*(bottom-top);
  return `<div class="trend-chart"><svg viewBox="0 0 660 260" role="img" aria-label="Indice de recherche comparé aux unités vendues"><line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" class="chart-grid"/><line x1="${left}" y1="${top}" x2="${right}" y2="${top}" class="chart-grid"/><line x1="${left}" y1="${yOf(50)}" x2="${right}" y2="${yOf(50)}" class="chart-grid"/><line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" class="chart-grid"/><line x1="${xOf(average)}" y1="${top}" x2="${xOf(average)}" y2="${bottom}" class="trend-average"/><text x="9" y="${top+4}" class="chart-label">100</text><text x="19" y="${yOf(50)+4}" class="chart-label">50</text><text x="25" y="${bottom+4}" class="chart-label">0</text>${rows.map((x,i)=>`<circle cx="${xOf(x.units)}" cy="${yOf(x.trend.index)}" r="8" class="trend-dot ${x.trend.changePct>=0?'rising':'falling'}"><title>${esc(x.p.name)} · ${x.trend.index}/100 · ${fmt(x.units)} unités vendues · ${x.trend.changePct>0?'+':''}${x.trend.changePct}%</title></circle><text x="${xOf(x.units)}" y="${yOf(x.trend.index)+3}" text-anchor="middle" class="trend-point-label">${i+1}</text>`).join('')}<text x="${left}" y="244" class="chart-label">0</text><text x="${right}" y="244" text-anchor="end" class="chart-label">${fmt(maxUnits)} unités vendues</text><text x="${left}" y="12" class="chart-label">Indice de recherche</text></svg><div class="legend"><span><i class="trend-key rising-key"></i>Tendance en hausse</span><span><i class="trend-key falling-key"></i>Tendance en baisse</span><span class="muted">Trait vertical : moyenne des ventes (${fmt(average)} unités)</span></div><div class="trend-key-list">${rows.map((x,i)=>`<span><b>${i+1}</b> ${esc(x.p.name)}</span>`).join('')}</div></div>`;
}

function trendsPage(){
  const deliveredOrders=delivered(),trendsById=new Map(state.trends.filter(t=>t.productId).map(t=>[Number(t.productId),t]));
  const rows=state.products.map(p=>({p,units:deliveredOrders.reduce((sum,o)=>sum+o.lines.filter(l=>l.productId===p.id).reduce((n,l)=>n+l.qty,0),0),trend:trendsById.get(p.id)})).filter(x=>x.trend).sort((a,b)=>b.trend.index-a.trend.index);
  const average=state.products.length?state.products.reduce((sum,p)=>sum+salesForProduct(p.id),0)/state.products.length:0,missing=state.trends.filter(t=>!t.productId&&t.changePct>0);
  return `${heading('BONUS · MARCHÉ','Tendances du marché','Comparez les recherches avec les unités vendues.',`<label class="btn btn-primary">Importer un CSV<input id="trend-file" type="file" accept=".csv,text/csv" hidden></label>`)}<section class="panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Indice de recherche vs unités vendues</div><div class="panel-subtitle">Seuil ventes faibles / bonnes : moyenne de ${fmt(average)} unités par produit</div></div><button class="small-link" data-action="reset-trends">Réinitialiser les données</button></div>${trendScatter(rows,average)}</section><section class="panel table-panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Décision suggérée</div><div class="panel-subtitle">Décision selon la direction de la tendance et la moyenne des ventes</div></div></div><div class="table-wrap"><table><thead><tr><th>Produit</th><th>Indice de recherche (0–100)</th><th>Variation (%)</th><th>Unités vendues</th><th>Décision suggérée</th></tr></thead><tbody>${rows.map(x=>`<tr><td class="strong">${x.p.icon} &nbsp;${esc(x.p.name)}</td><td>${fmt(x.trend.index)}</td><td><span class="pill ${x.trend.changePct>=0?'green':'orange'}">${x.trend.changePct>0?'+':''}${fmt(x.trend.changePct)} %</span></td><td>${x.units}</td><td>${marketDecision(x.trend.changePct,x.units,average)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Importez un CSV pour afficher les produits.</td></tr>'}</tbody></table></div><div class="table-foot"><span>Les ventes comptent les unités des commandes livrées.</span><span>${rows.length} produit(s)</span></div></section><section class="panel" style="margin-top:14px"><div class="panel-head"><div><div class="panel-title">Produits à ajouter au catalogue</div><div class="panel-subtitle">Produits recherchés en hausse, absents du catalogue actuel</div></div></div>${missing.length?`<div class="risk-list">${missing.map(t=>`<div class="risk-item"><span class="product-icon">＋</span><div class="risk-info"><b>${esc(t.productName)}</b><small>Indice ${fmt(t.index)}/100 · tendance +${fmt(t.changePct)} %</small></div><span class="pill green">À ajouter</span></div>`).join('')}</div>`:'<div class="empty">Aucun produit tendance importé n’est absent du catalogue.</div>'}</section>`;
}

// L’import garde aussi les termes inconnus au catalogue pour les proposer à l’ajout.
document.addEventListener('change',event=>{
  if(event.target.id!=='trend-file'||!event.target.files?.[0])return;
  const reader=new FileReader();
  reader.onload=()=>{
    const text=String(reader.result||'').replace(/^\uFEFF/,''),lines=text.split(/\r?\n/).filter(Boolean),delimiter=lines[0]?.includes(';')?';':',';
    if(lines.length<2)return toast('Le CSV doit inclure une ligne d’en-tête et des données.');
    const headers=lines[0].split(delimiter).map(x=>x.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''));
    const productCol=headers.findIndex(x=>x==='produit'||x==='product'||x==='terme'),indexCol=headers.findIndex(x=>x.includes('indice')||x==='index'),changeCol=headers.findIndex(x=>x.includes('variation')||x.includes('change')||x.includes('evolution'));
    if(productCol<0||indexCol<0)return toast('Colonnes attendues : produit;indice_tendance;variation_pct.');
    const imported=[];
    for(const line of lines.slice(1)){
      const cells=line.split(delimiter).map(x=>x.trim().replace(/^"|"$/g,'')),name=cells[productCol],product=state.products.find(p=>p.name.toLowerCase()===name.toLowerCase()),index=Number(String(cells[indexCol]).replace('%','').replace(',','.')),change=changeCol<0?0:Number(String(cells[changeCol]).replace('%','').replace(',','.'));
      if(name&&Number.isFinite(index)&&Number.isFinite(change))imported.push({productId:product?.id||null,productName:product?.name||name,index:Math.max(0,Math.min(100,index)),changePct:change});
    }
    if(!imported.length)return toast('Aucune ligne valide dans le CSV.');
    state.trends=imported.map(t=>({...t,updatedAt:new Date().toISOString()}));persist();render();toast(`${imported.length} tendance(s) importée(s).`);
  };
  reader.readAsText(event.target.files[0]);
});

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  if(button.dataset.action==='promo-draft'){
    const suggestion=promotionSuggestions().find(x=>x.p.id===Number(button.dataset.id));if(!suggestion)return;
    state.promoDrafts.push({productId:suggestion.p.id,discount:suggestion.discount,price:suggestion.promo,createdAt:new Date().toISOString()});persist();render();toast('Brouillon de campagne enregistré.');
  }
  if(button.dataset.action==='reset-trends'){state.trends=seededTrendData();persist();render();toast('Données de démonstration restaurées.');}
});

window.promotionsPage=promotionsPage;
window.trendsPage=trendsPage;
render();
