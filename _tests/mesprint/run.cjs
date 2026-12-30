/* v258 · MES 주도 배치시트 출력 시제품 시험 — LOT_FEED_CONTRACT.md(Decision 175) 합성 예시 행 기준. 실제 MES 연결 없음.
   실행: 저장소 폴더에서 `python3 -m http.server 8766` 후 `node _tests/mesprint/run.cjs` (playwright 필요) */
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://localhost:8766';
const results=[];const check=(name,ok,detail)=>{results.push({name,ok:!!ok,detail:detail||''});console.log((ok?'PASS':'FAIL')+' · '+name+(detail?' · '+detail:''))};
const FORM={"r1": 1, "c1": 1, "r2": 12, "c2": 4, "cw": [90, 170, 90, 90], "rh": [34, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24], "css": ["font-size:18px;font-weight:700;text-align:center;vertical-align:middle;", "font-size:12px;vertical-align:middle;", "font-size:12px;font-weight:700;background:#dde5f0;text-align:center;vertical-align:middle;"], "cells": [[1, 1, "배합 작업 지시서 (타사 양식 예시)", 0, 1, 4, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [2, 1, "BATCH SIZE", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [2, 2, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [2, 3, "Lot. No", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [2, 4, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [3, 1, "작업일", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [3, 2, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [3, 3, "설비 NO", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [3, 4, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [4, 1, "코드", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [4, 2, "원료명", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [4, 3, "표준량(kg)", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [4, 4, "실투입", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [5, 1, "R_A", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [5, 2, "원료A", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [5, 3, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [5, 4, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [6, 1, "R_B", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [6, 2, "원료B", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [6, 3, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [6, 4, "", 1, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [7, 1, "공정 조건", 0, 1, 4, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [8, 1, "RPM", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [8, 2, "250±20", 1, 1, 3, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [9, 1, "시간", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [9, 2, "30분", 1, 1, 3, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [10, 1, "확인", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [10, 2, "", 1, 1, 3, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [11, 1, "작업자", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [11, 2, "", 1, 1, 3, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [12, 1, "검사", 2, 1, 1, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"], [12, 2, "", 1, 1, 3, "1px solid #000|1px solid #000|1px solid #000|1px solid #000"]], "imgs": [], "brk": [6], "mk": {"B2": "TOT", "D2": "LOT", "B3": "DATE", "D3": "MIXER", "C5": "Q:계량1#1", "C6": "Q:믹서1#1"}};   /* 대표 엑셀 양식 레시피 (타사 양식: BATCH SIZE · Lot. No · 작업일 · 설비 NO · 표준량 자리표, 2쪽) */
const STUB=(FORM)=>{document.getElementById('lgOv')?.remove();window.__BS_BASE={RAWM:{},LBLM0:{items:{},rules:[]}};
  const R1=[{no:'계량1',name:'원료계량_투입',steps:['1. 계량한다.'],mats:[{key:'계량1#1'}]},{no:'믹서1',name:'원료투입',group:'혼합',steps:['1. 투입한다.'],cond:[['좌 RPM','250±20']],mats:[{key:'혼합1#1'}]}];
  const T=(type,a,b,x)=>Object.assign({name:type,type,params:{unit:0,manual:0,method:'수동 보정'},bom:[{key:'계량1#1',code:'R_A',name:'원료A',bom:a,active:true,dig:1},{key:'혼합1#1',code:'R_B',name:'원료B',bom:b,active:true,dig:2}],routes:R1},x||{});
  document.getElementById('DATA').textContent=JSON.stringify([
    {label:'Bulk',aliases:[],products:[{code:'B1',name:'Bulk A',sg:1.0},{code:'B2',name:'Bulk B',sg:1.0}],pigments:[],types:[T('기본',400,100),T('개정B',450,100)]},
    {label:'XL',aliases:[],products:[{code:'X1',name:'Excel Bulk',sg:1.0}],pigments:[],types:[T('엑셀양식',300,200,{formJ:JSON.stringify(FORM)})]}]);
  const sc=document.createElement('script');sc.textContent=document.getElementById('APP').textContent;document.body.appendChild(sc)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900}});
  await ctx.route(/supabase|jsdelivr|cdnjs/,r=>r.abort());
  const errs=[];const watch=pg=>pg.on('pageerror',e=>{if(!/channel/.test(e.message))errs.push(e.message.slice(0,200))});
  let popup=null;
  ctx.on('page',pg=>{watch(pg);pg.on('load',async()=>{try{if(/\/batch\/.*bsprint=1/.test(pg.url())){popup=pg;await pg.waitForTimeout(600);await pg.evaluate(STUB,FORM);await pg.waitForTimeout(800);await pg.evaluate(()=>{DB.mode='local'})}}catch(e){}})});   // 시험 환경엔 공유 저장소(Supabase)가 막혀 있어 이 PC 저장 모드로
  const p=await ctx.newPage();await p.goto(BASE+'/batch/index.html');await p.waitForTimeout(1000);await p.evaluate(STUB,FORM);await p.waitForTimeout(1200);
  const R=await p.evaluate(async()=>{DB.mode='local';const out={};
    const B=(aid,slot,o)=>Object.assign({activeCount:2,assignmentId:aid,assignmentStatus:'READY',basicLot:null,batchCount:2,batchSize:500.0,hasStarted:false,labelLot:null,mixerCode:'MX1',mixerName:'Mixer 1',position:slot,previousProduct:false,productCode:'B1',productName:'Bulk A',productionDate:'2026-11-24',reviewRequired:false,shift:null,slotNumber:slot,status:'ISSUED',targets:[]},o||{});
    const E1a=B('MJOB-EXAMPLE-1',1,{basicLot:'T26115001',labelLot:'T26115001'}),E1b=B('MJOB-EXAMPLE-1',2,{basicLot:'T26115002',labelLot:'T26115002'});
    const E9=B('MJOB-EXAMPLE-9',1,{activeCount:1,batchCount:1,reviewRequired:true,basicLot:'T26115016',labelLot:'T26115016',targets:[{productCode:'F1',productName:'Finished One'}]});
    const E6u=B('MJOB-EXAMPLE-6',2,{status:'UNISSUED'}),E7v=B('MJOB-EXAMPLE-7',1,{position:0,previousProduct:true,status:'VOIDED',basicLot:'T26115012'});
    const E5=B('MJOB-EXAMPLE-5',1,{assignmentStatus:'CANCELLED',hasStarted:true,activeCount:1,basicLot:'T26115009'}),EX=B('MJOB-X',1,{productCode:'NOPE',productName:'없음',basicLot:'T999'});
    const E2=B('MJOB-EXAMPLE-2',1,{assignmentStatus:'COMPLETED',hasStarted:true,basicLot:'T26115003'});
    /* 작업자 확인을 흉내: 모든 배정의 레시피(지금 고른 버전) 확인 + Batch Size 차이 확인 + 믹서 · 제품 확인 + 제외 확인 */
    const V=(rows,o)=>{o=o||{};const P=BS_PRINT.plan(rows,o);const rv={recipe:{},batchSize:{},mixer:{},product:{},partial:true};P.groups.forEach(g=>{rv.recipe[g.assignmentId]={type:(o.types||{})[g.assignmentId]||g.type,ok:true};if(g.batchSizeAckKey)rv.batchSize[g.assignmentId]=g.batchSizeAckKey});P.reviews.forEach(x=>{if(/^MIXER_/.test(x.code))rv.mixer[x.key]=true;if(x.code==='PRODUCT_NAME_MATCH')rv.product[x.key]=true});return {...o,review:rv}};
    const RV=async(rows,o)=>{let op=V(rows,o);let r=await BS_PRINT.render(rows,op);if(r.stage==='review-required'){op=V(rows,{...op});r=await BS_PRINT.render(rows,op)}return r};   // 버전을 바꾸면 Batch Size 확인을 다시 받음
    let writes=0;const wrap=n=>{const f=window[n];window[n]=async(...a)=>{writes++;return f(...a)}};['setOrder','setKind','put','delDoc','markPrinted'].forEach(n=>{if(typeof window[n]==='function')wrap(n)});
    const snap=()=>JSON.stringify([DB.orders,DB.batches,DB.settings]);const before=snap();
    const pg=h=>(h.match(/class="pg/g)||[]).length;const codes=r=>(r.review||[]).map(x=>x.code);
    let r=await BS_PRINT.render([E1a]);out.unverified={ok:r.ok,stage:r.stage,html:!!r.html,codes:codes(r),src:r.recipes[0].source};
    r=await RV([E1a]);out.one={ok:r.ok,stage:r.stage,sheets:r.sheets,pages:pg(r.html),lot:r.html.includes('T26115001'),other:r.html.includes('T26115002'),rendered:r.rendered,phys:r.physicalPrintConfirmed};
    r=await RV([E1a,E1b,E9]);out.multi={ok:r.ok,sheets:r.sheets,pages:pg(r.html),lots:['T26115001','T26115002','T26115016'].every(l=>r.html.includes(l)),warn:r.warnings.map(w=>w.code)};
    r=await RV([E1b]);out.second={ok:r.ok,lot2:r.html.includes('T26115002'),lot1:r.html.includes('T26115001')};
    r=await RV([E1a,E1a]);out.dup={sheets:r.sheets,warn:r.warnings.map(w=>w.code),state:r.selection.map(x=>x.state)};
    out.unissued=(await BS_PRINT.render([E6u])).errors.map(e=>e.code);out.prev=(await BS_PRINT.render([E7v])).errors.map(e=>e.code);
    out.cancel=(await BS_PRINT.render([E5])).errors.map(e=>e.code);out.unknown=(await BS_PRINT.render([EX])).errors.map(e=>e.code);
    /* 선택 전체 검사: 출력 불가가 섞이면 제외 확인 전에는 문서 없음 */
    r=await BS_PRINT.validate([E1a,E6u,EX]);out.whole={ok:r.ok,stage:r.stage,codes:codes(r),sel:r.selection.map(x=>x.state+':'+x.errors.concat(x.review.map(v=>v.code)).join('+'))};
    const opX=V([E1a,E6u]);r=await BS_PRINT.render([E1a,E6u],{...opX,review:{...opX.review,partial:false}});out.noAck={ok:r.ok,html:!!r.html,codes:codes(r)};
    r=await RV([E1a,E6u]);out.loose={ok:r.ok,sheets:r.sheets,err:r.errors.length};
    r=await RV([E1a,E6u],{strict:true});out.strict={ok:r.ok,stage:r.stage,sheets:r.sheets};
    r=await RV([E9,E1b,E1a]);const ix=['T26115016','T26115002','T26115001'].map(l=>r.html.indexOf('배치번호 '+l));out.order={ok:r.ok,ix,rendered:r.rendered.map(x=>x.basicLot),sel:r.selection.map(x=>x.basicLot)};
    r=await RV([E1a,{...E1a,basicLot:'T26115099'}]);out.conflict={codes:r.errors.map(e=>e.code),sheets:r.sheets};
    r=await RV([B('MJOB-L',1,{basicLot:'TL001',labelLot:'KR261124-A'})]);out.label=r.html.includes('KR261124-A');
    r=await RV([{...E9,labelLot:'KR-HOLD-9'}]);out.hold={held:r.html.includes('검토 필요 (보류)'),raw:r.html.includes('KR-HOLD-9')};
    r=await RV([B('MJOB-EXAMPLE-6',1,{basicLot:'T26115011',labelLot:'T26115011'})]);out.partial={ok:r.ok,sheets:r.sheets};
    r=await RV([E2]);out.completed={ok:r.ok,warn:r.warnings.map(w=>w.code)};
    out.shift=BS_PRINT.plan([E1a]).items[0].o.shift;
    /* v258 Batch Size: MES 값은 예상값 → 차이가 있어도 확인 요구 · 경고 없음, 레시피 값으로 출력, MES 값은 참고로만 */
    const EB=B('MJOB-BS',1,{basicLot:'TBS1',batchSize:700});
    r=await BS_PRINT.render([EB],{review:{recipe:{'MJOB-BS':{type:'기본',ok:true}}}});out.bs={ok:r.ok,codes:codes(r),warn:r.warnings.map(w=>w.code),has500:(r.html||'').includes('>500 kg<'),has700:(r.html||'').includes('700 kg'),mes:r.selection[0].batchSize.mes,bs:r.selection[0].batchSize.bs,grp:r.recipes[0].mesBatchSize};
    r=await BS_PRINT.render([B('MJOB-BS0',1,{basicLot:'TBS0',batchSize:null})],{review:{recipe:{'MJOB-BS0':{type:'기본',ok:true}}}});out.bs0={ok:r.ok,warn:r.warnings.map(w=>w.code)};
    r=await BS_PRINT.render([B('MJOB-BS2',1,{basicLot:'TBS2',batchSize:500})],{review:{recipe:{'MJOB-BS2':{type:'개정B',ok:true}}}});out.ver={ok:r.ok,type:r.recipes[0].type,bs:r.recipes[0].batchSize,codes:codes(r),has550:(r.html||'').includes('>550 kg<')};
    /* 믹서 · 제품 연결 */
    r=await BS_PRINT.render([B('MJOB-M',1,{basicLot:'TM1',mixerName:'Mixer 9',mixerCode:'MX9'})],V([B('MJOB-M',1,{basicLot:'TM1'})]));out.mx1=codes(r);
    const EM=B('MJOB-M',1,{basicLot:'TM1',mixerName:'Mixer 9',mixerCode:'MX9'});r=await RV([EM]);out.mx2={ok:r.ok,bs:r.selection[0].mixer.bs};
    const EMc=B('MJOB-M2',1,{basicLot:'TM2',mixerName:'Mixer 1',mixerCode:'MX3'});out.mx3=codes(await BS_PRINT.render([EMc],V([B('MJOB-M2',1,{basicLot:'TM2'})])));
    r=await RV([B('MJOB-M3',1,{basicLot:'TM3',mixerName:'',mixerCode:''})]);out.mx4={ok:r.ok,warn:r.warnings.map(w=>w.code)};
    out.mxMap=['Mixer 1','MX2','M3','mixer 4','MX5'].map(planMixer);
    const EP=B('MJOB-P',1,{basicLot:'TP1',productCode:'OLD-B2',productName:'Bulk B'});out.pn1=codes(await BS_PRINT.render([EP],{review:{recipe:{'MJOB-P':{type:'기본',ok:true}}}}));
    r=await RV([EP]);out.pn2={ok:r.ok,bs:r.selection[0].product.bs&&r.selection[0].product.bs.code};
    r=await RV([B('MJOB-P2',1,{basicLot:'TP2',productName:'Bulk A (new name)'})]);out.pn3=r.warnings.map(w=>w.code);
    const M=BS_PRINT.mappings();out.map={mixers:M.mixers.join(),x1:JSON.stringify(M.products.find(x=>x.code==='X1'))};
    /* 대표 엑셀 양식 레시피 */
    const EXL=B('MJOB-XL',1,{basicLot:'TXL01',labelLot:'KRXL01',productCode:'X1',productName:'Excel Bulk',mixerName:'Mixer 2',mixerCode:'MX2',productionDate:'2026-12-01',activeCount:1,batchCount:1});
    r=await RV([EXL]);const tx=(r.html||'').replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,'');out.xl={ok:r.ok,form:r.recipes[0].excelForm,ext:(r.html||'').includes('타사 양식 원본'),lot:(r.html||'').includes('>TXL01<'),date:(r.html||'').includes('>2026-12-01<'),mixer:tx.includes('설비 NOM2'),tot:tx.includes('BATCH SIZE500'),q:tx.includes('원료A300')&&tx.includes('원료B200'),pages:pg(r.html||''),title:(r.html||'').includes('타사 양식 예시')};
    r=await RV([EXL,E1a]);out.xlMix={ok:r.ok,sheets:r.sheets,ext:r.html.includes('타사 양식 원본'),std:r.html.includes('배치번호 T26115001')};
    out.noWrites={writes,same:snap()===before,orders:Object.keys(DB.orders).length};
    /* 확정된 작업지시가 있으면 레시피 확인 없이 그 설정 사용 · 같은 배치시트 */
    const ex={id:tsOid('MJOB-EXAMPLE-1'),tsId:'MJOB-EXAMPLE-1',status:'open',date:'2026-11-24',shift:'주간',mixer:'M1',fam:'Bulk',prod:'B1',prodName:'Bulk A',type:'기본',ratio:1.5,batches:2,lotUnit:'batch',lots:['T26115001','T26115002'],note:'현장 특이사항 테스트',subs:[],rcBase:false,createdAt:'x'};
    DB.orders[ex.id]=ex;const legacy=psheetHtml(ex,1,2,'T26115001');
    const want=psheetHtml({...ex,shift:'미지정',mixer:'M1',date:'2026-11-24',label:{lots:[{lot:'T26115001'}]}},1,2,'T26115001');
    r=await BS_PRINT.render([{...E1a,batchSize:750}]);out.parity={ok:r.ok,same:(r.html||'').includes(want),note:(r.html||'').includes('현장 특이사항 테스트'),warn:r.warnings.map(w=>w.code),src:r.recipes[0].source,codes:codes(r)};
    r=await BS_PRINT.render([{...E1a,productionDate:'2026-11-30',shift:'NIGHT',mixerName:'M3',mixerCode:'',batchSize:750}]);out.auth={date:r.html.includes('2026-11-30'),night:r.html.includes('>야간<'),m3:r.html.includes('M3'),oldDate:r.html.includes('>2026-11-24<')};
    printSheets([ex]);out.legacy={inDoc:PV.doc.includes(legacy),ids:PV.ids,badge:!!document.getElementById('pvMesSt')};document.getElementById('pvOv')?.remove();PV=null;
    r=await BS_PRINT.render([E1a],{useOrder:false});out.noOrder={ok:r.ok,codes:codes(r)};
    r=await RV([E1a],{useOrder:false});out.noOrder2={same:r.html.includes(legacy),noNote:!r.html.includes('현장 특이사항 테스트')};
    ex.status='draft';r=await BS_PRINT.render([{...E1a,batchSize:750}]);out.draft={ok:r.ok,codes:codes(r),warn:r.warnings.map(w=>w.code),src:r.recipes[0].source};ex.status='open';
    /* 작업자 화면: 확인할 것이 있으면 확인 화면 → 체크 → 미리보기 (인쇄 전) → 인쇄 창 열림/닫힘 */
    const stages=[];r=await BS_PRINT.preview([E1b,E9,E6u],{onStage:x=>stages.push(x.stage)});
    out.rv={stage:r.stage,ov:!!document.getElementById('bspOv'),pv:!!document.getElementById('pvOv'),go:document.querySelector('[data-bspgo]').disabled,rows:document.querySelector('#bspOv table').tBodies[0].rows.length,txt:document.getElementById('bspOv').innerText.slice(0,80)};
    const ck=sel=>{const x=document.querySelector(sel);x.click()};
    for(let i=0;i<9;i++){const x=document.querySelector('[data-bspv]:not(:checked),[data-bspb]:not(:checked)');if(!x)break;x.click()}const goAfter1=document.querySelector('[data-bspgo]').disabled;
    ck('[data-bspx]');const goAfter2=document.querySelector('[data-bspgo]').disabled;
    document.querySelector('[data-bspgo]').click();await new Promise(z=>setTimeout(z,50));
    out.rv2={goAfter1,goAfter2,ov:!!document.getElementById('bspOv'),pv:!!document.getElementById('pvOv'),badge:(document.getElementById('pvMesSt')||{}).textContent,title:document.querySelector('#pvOv .pvbar b')?.textContent,ids:PV&&PV.ids.length};
    const fr=document.getElementById('pvFrame');await new Promise(z=>setTimeout(z,300));try{fr.contentWindow.print=()=>{}}catch(e){}
    await pvAct('print');out.rv3={stages:stages.slice(),badge:(document.getElementById('pvMesSt')||{}).textContent};await pvAct('close');out.rv3.after=stages.slice();
    /* 레시피 확인 후 버전 바꾸면 다시 확인 */
    const st2=[];await BS_PRINT.preview([E9],{onStage:x=>st2.push(x.stage)});ck('[data-bspv="MJOB-EXAMPLE-9"]');const sel=document.querySelector('[data-bspt="MJOB-EXAMPLE-9"]');sel.value='개정B';sel.dispatchEvent(new Event('change',{bubbles:true}));
    out.reselect={go:document.querySelector('[data-bspgo]').disabled,checked:document.querySelector('[data-bspv="MJOB-EXAMPLE-9"]').checked};
    document.querySelector('[data-bspcancel]').click();out.cancel2={stages:st2,ov:!!document.getElementById('bspOv')};
    /* 확인할 것 없음(확정 작업지시) → 바로 미리보기 */
    const st3=[];r=await BS_PRINT.preview([{...E1a,batchSize:750},{...E1b,batchSize:750}],{onStage:x=>st3.push(x.stage)});out.direct={stage:r.stage,ov:!!document.getElementById('bspOv'),pv:!!document.getElementById('pvOv'),title:document.querySelector('#pvOv .pvbar b')?.textContent};await pvAct('close');
    delete DB.orders[ex.id];
    /* v258 인쇄 직전 LOT 재확인 (제안) */
    const RVrun=async(fn)=>{const st=[];await BS_PRINT.preview([{...E1a,batchSize:750},{...E1b,batchSize:750}],{onStage:x=>st.push(x.stage+(x.revalidation&&!x.revalidation.ok?':'+x.revalidation.invalid.map(i=>i.code).join('+'):'')),revalidate:fn,review:{recipe:{'MJOB-EXAMPLE-1':{type:'기본',ok:true}}}});
      const f=document.getElementById('pvFrame');await new Promise(z=>setTimeout(z,200));try{f.contentWindow.print=()=>{}}catch(e){}await pvAct('print');const badge=(document.getElementById('pvMesSt')||{}).textContent;await pvAct('close');return {st,badge}};
    const same=b=>b.map(x=>({...x,valid:true,status:'ISSUED'}));
    out.rvOk=await RVrun(async b=>same(b));
    out.rvLabel=await RVrun(async b=>same(b).map((x,i)=>i===1?{...x,labelLot:'KR-NEW'}:x));
    out.rvVoid=await RVrun(async b=>same(b).map((x,i)=>i===0?{...x,valid:false,status:'VOIDED',reason:'재발행됨'}:x));
    out.rvMiss=await RVrun(async b=>same(b).slice(0,1));
    out.rvErr=await RVrun(async b=>{throw new Error('REVALIDATE_TIMEOUT')});
    out.writes2={writes,same:snap()===before};
    out.origin={self:bspOrigins().has(location.origin),evil:bspOrigins().has('https://evil.example')};
    return out});
  console.log(JSON.stringify(R,null,1));
  check('확정 레시피 없음 → 레시피 확인 전에는 문서를 만들지 않음 (RECIPE_VERIFY)',R.unverified.ok===false&&R.unverified.stage==='review-required'&&!R.unverified.html&&R.unverified.codes.includes('RECIPE_VERIFY')&&R.unverified.src==='recipe-default',JSON.stringify(R.unverified));
  check('레시피 확인 후 배치 1개 → 배치시트 1장(앞 · 뒤 2쪽) · 인쇄 확인 아님',R.one.ok&&R.one.stage==='rendered'&&R.one.sheets===1&&R.one.pages===2&&R.one.lot&&!R.one.other&&R.one.phys===false);
  check('여러 배치 · 여러 배정 선택 → 장수 일치 (3장 6쪽)',R.multi.ok&&R.multi.sheets===3&&R.multi.pages===6&&R.multi.lots);
  check('한 배정의 일부 배치만 (2번만) 출력',R.second.ok&&R.second.lot2&&!R.second.lot1);
  check('같은 배치 두 번 선택 → 한 장만 · 중복 표시',R.dup.sheets===1&&R.dup.warn.includes('DUPLICATE')&&R.dup.state[1]==='duplicate');
  check('미발행 · 이전 제품 · 취소 · 레시피에 없는 제품 → 출력 불가',R.unissued.includes('NOT_ISSUED')&&R.prev.includes('PREVIOUS_PRODUCT')&&R.cancel.includes('CANCELLED')&&R.unknown.includes('UNKNOWN_PRODUCT'));
  check('미리보기 전에 선택 전체 검사 · 배치마다 상태와 이유',R.whole.ok===false&&R.whole.stage==='review-required'&&R.whole.sel.length===3&&/^review:RECIPE_VERIFY/.test(R.whole.sel[0])&&/^error:NOT_ISSUED/.test(R.whole.sel[1])&&/^error:UNKNOWN_PRODUCT/.test(R.whole.sel[2])&&R.whole.codes.includes('EXCLUDE_CONFIRM'),JSON.stringify(R.whole));
  check('출력 불가가 섞이면 「제외하고 진행」 확인 전에는 문서 없음',R.noAck.ok===false&&!R.noAck.html&&R.noAck.codes.join()==='EXCLUDE_CONFIRM',JSON.stringify(R.noAck));
  check('제외 확인 후 발행된 배치만 출력 + 뺀 배치 목록 (다시 고르지 않음)',R.loose.ok&&R.loose.sheets===1&&R.loose.err===1);
  check('strict:true → 하나라도 출력 불가면 전체 중단',R.strict.ok===false&&R.strict.stage==='rejected'&&R.strict.sheets===0);
  check('MES가 보낸 순서 그대로 (검사 목록 · 출력)',R.order.ok&&R.order.ix.every((v,i,a)=>v>=0&&(i===0||v>a[i-1]))&&R.order.rendered.join()==='T26115016,T26115002,T26115001'&&R.order.sel.join()==='T26115016,T26115002,T26115001',JSON.stringify(R.order));
  check('같은 배정 · 슬롯에 다른 Batch No → CONFLICT',R.conflict.codes.includes('CONFLICT')&&R.conflict.sheets===1);
  check('라벨 LOT = LOT 관리 labelLot (뒷면) · 검토 필요 → 「검토 필요 (보류)」',R.label&&R.hold.held&&!R.hold.raw);
  check('배정 일부만 발행돼도 발행된 배치 출력',R.partial.ok&&R.partial.sheets===1);
  check('관리 마감 · 생산 시작 · 라벨 검토 → 출력하되 경고',R.completed.ok&&R.completed.warn.includes('COMPLETED')&&R.completed.warn.includes('HAS_STARTED')&&R.multi.warn.includes('LABEL_LOT_REVIEW'));
  check('근무조 null → 미지정',R.shift==='미지정');
  check('MES Batch Size(예상값)가 달라도 확인 · 경고 없이 출력 · 레시피 Batch Size 500 kg 인쇄 · MES 값은 참고로만',R.bs.ok&&!R.bs.codes.length&&!R.bs.warn.some(w=>/BATCH_SIZE/.test(w))&&R.bs.has500&&!R.bs.has700&&R.bs.mes===700&&R.bs.bs===500&&R.bs.grp===700,JSON.stringify(R.bs));
  check('MES Batch Size 없음 → 경고 없음',R.bs0.ok&&!R.bs0.warn.some(w=>/BATCH_SIZE/.test(w)),JSON.stringify(R.bs0));
  check('작업자가 고른 레시피 버전의 Batch Size로 출력 (개정B · 550 kg, MES 500과 달라도 확인 요구 없음)',R.ver.ok&&R.ver.type==='개정B'&&R.ver.bs===550&&!R.ver.codes.length&&R.ver.has550,JSON.stringify(R.ver));
  check('믹서 연결: Mixer 1 · MX2 · M3 · mixer 4 · MX5 → M1~M5',R.mxMap.join()==='M1,M2,M3,M4,M5',R.mxMap.join());
  check('연결 안 되는 믹서 → 확인 필요 · 확인하면 믹서 칸 빈칸',R.mx1.includes('MIXER_UNMAPPED')&&R.mx2.ok&&R.mx2.bs==='',JSON.stringify([R.mx1,R.mx2]));
  check('믹서 이름 · 코드 불일치 → 확인 필요 · 믹서 정보 없음 → 경고',R.mx3.includes('MIXER_CONFLICT')&&R.mx4.ok&&R.mx4.warn.includes('MIXER_MISSING'));
  check('제품 코드 없이 이름으로만 연결 → 확인 필요 · 이름만 다르면 경고',R.pn1.includes('PRODUCT_NAME_MATCH')&&R.pn2.ok&&R.pn2.bs==='B2'&&R.pn3.includes('PRODUCT_NAME_DIFFERS'),JSON.stringify([R.pn1,R.pn2,R.pn3]));
  check('연결 확인 목록 (제품 · 레시피 버전 · 엑셀 양식 · 믹서)',R.map.mixers==='M1,M2,M3,M4,M5'&&/"excelForm":true/.test(R.map.x1),R.map.x1);
  check('대표 엑셀 양식 레시피: 같은 경로로 출력 (LOT · 생산일 · 믹서 · Batch Size · 표준량 자리표, 2쪽)',R.xl.ok&&R.xl.form&&R.xl.ext&&R.xl.lot&&R.xl.date&&R.xl.mixer&&R.xl.tot&&R.xl.q&&R.xl.title&&R.xl.pages===2,JSON.stringify(R.xl));
  check('엑셀 양식 · 기본 양식 배치를 섞어 선택 → 각자 양식대로 MES 순서',R.xlMix.ok&&R.xlMix.sheets===2&&R.xlMix.ext&&R.xlMix.std);
  check('작업지시를 만들거나 바꾸지 않음 (DB 쓰기 0 · 자료 그대로)',R.noWrites.writes===0&&R.noWrites.same,JSON.stringify(R.noWrites));
  check('확정된 작업지시 → 레시피 확인 없이 그 설정(비율 · 특이사항) · 같은 배치시트 화면',R.parity.ok&&R.parity.same&&R.parity.note&&R.parity.warn.includes('USES_WORK_ORDER')&&R.parity.src==='confirmed-work-order',JSON.stringify(R.parity));
  check('생산일 · 근무조 · 믹서 = LOT 관리 값 (작업지시보다 우선)',R.auth.date&&R.auth.night&&R.auth.m3&&!R.auth.oldDate,JSON.stringify(R.auth));
  check('임시 저장(확정 전) 작업지시 → 레시피 확인 필요',R.draft.ok===false&&R.draft.codes.includes('RECIPE_VERIFY')&&R.draft.warn.includes('USES_DRAFT_WORK_ORDER')&&R.draft.src==='draft-work-order',JSON.stringify(R.draft));
  check('기존 일괄 출력(printSheets)은 그대로 (MES 표시 없음 · 출력 표시 대상 유지)',R.legacy.inDoc&&R.legacy.ids.length===1&&!R.legacy.badge);
  check('useOrder:false → 작업지시 무시, 레시피 확인 필요 · 확인 후 레시피 기본값',R.noOrder.ok===false&&R.noOrder.codes.includes('RECIPE_VERIFY')&&!R.noOrder2.same&&R.noOrder2.noNote);
  check('작업자 화면: 확인할 것 있으면 「출력 확인」 화면 (미리보기 아직 없음 · 버튼 잠김 · 선택 3개 모두 표시)',R.rv.stage==='review-required'&&R.rv.ov&&!R.rv.pv&&R.rv.go===true&&R.rv.rows===3,JSON.stringify(R.rv));
  check('레시피 확인 + 제외 확인 → 미리보기 생성 (인쇄 전 표시 · 출력 표시 대상 없음)',R.rv2.goAfter1===true&&R.rv2.goAfter2===false&&!R.rv2.ov&&R.rv2.pv&&/아직 인쇄되지 않음/.test(R.rv2.badge||'')&&/2장/.test(R.rv2.title||'')&&R.rv2.ids===0,JSON.stringify(R.rv2));
  check('미리보기 생성 · 인쇄 창 열림/닫힘 · 닫기를 따로 알림 (실제 인쇄 확인 아님)',R.rv3.stages.join()==='preview-generated,print-dialog-opened,print-dialog-closed'&&/실제 인쇄 여부는 확인할 수 없음/.test(R.rv3.badge||'')&&R.rv3.after.slice(-1)[0]==='preview-closed',JSON.stringify(R.rv3));
  check('레시피 확인 후 버전을 바꾸면 확인 해제 · 취소 → cancelled',R.reselect.go===true&&R.reselect.checked===false&&R.cancel2.stages.join()==='cancelled'&&!R.cancel2.ov,JSON.stringify([R.reselect,R.cancel2]));
  check('확인할 것 없으면 바로 미리보기 (다시 고르지 않음)',R.direct.stage==='preview-generated'&&!R.direct.ov&&R.direct.pv&&/2장/.test(R.direct.title||''),JSON.stringify(R.direct));
  check('작업자 화면 · 인쇄 창까지 DB 쓰기 0',R.writes2.writes===0&&R.writes2.same,JSON.stringify(R.writes2));
  check('인쇄 직전 LOT 재확인: 모두 유효 → 재확인 완료 후 인쇄 창',R.rvOk.st.join()==='lot-revalidated,print-dialog-opened,print-dialog-closed,preview-closed',JSON.stringify(R.rvOk));
  check('인쇄 직전 LOT 재확인: 라벨 LOT 변경 · 무효 · 답 없음 · 실패 → 인쇄 중지 (인쇄 창 안 엶)',[R.rvLabel,R.rvVoid,R.rvMiss,R.rvErr].every(x=>x.st[0].startsWith('print-blocked')&&!x.st.includes('print-dialog-opened')&&/인쇄 중지/.test(x.badge||''))&&/LABEL_LOT_CHANGED/.test(R.rvLabel.st[0])&&/VOIDED/.test(R.rvVoid.st[0])&&/NO_ANSWER/.test(R.rvMiss.st[0])&&/REVALIDATE_TIMEOUT/.test(R.rvErr.st[0]),JSON.stringify([R.rvLabel.st,R.rvVoid.st,R.rvMiss.st,R.rvErr.st]));
  check('postMessage 허용 주소: 자기 주소만 기본 허용',R.origin.self&&!R.origin.evil);
  /* LOT 관리 흉내 화면 → 새 창 → 확인 화면 → 작업자 확인 → 미리보기 생성 알림 */
  const h=await ctx.newPage();await h.goto(BASE+'/_proto/mes-print/index.html');await h.waitForTimeout(500);
  const logOf=async()=>{try{return JSON.parse(await h.evaluate(()=>JSON.stringify(window.__results||[])))}catch(e){return []}};
  await h.click('#go');let L=[];for(let i=0;i<40;i++){await h.waitForTimeout(500);L=await logOf();if(L.some(x=>x.stage==='review-required'))break}
  const first=L.find(x=>x.stage==='review-required')||{};
  check('LOT 관리 → 공정관리일지 창: 선택 2개 검사 결과 먼저 받음 (확인 필요 · 문서 없음)',first.ok===false&&(first.selection||[]).length===2&&(first.review||[]).some(x=>x.code==='RECIPE_VERIFY')&&!first.html,JSON.stringify(first).slice(0,200));
  let shot2='';if(popup){await popup.waitForTimeout(300);await popup.screenshot({path:process.env.SHOT2||'/tmp/mesprint-review.png'});
    await popup.evaluate(()=>{for(let i=0;i<9;i++){const x=document.querySelector('[data-bspv]:not(:checked)');if(!x)break;x.click()}});await popup.waitForTimeout(100);await popup.click('[data-bspgo]');}
  for(let i=0;i<20;i++){await h.waitForTimeout(300);L=await logOf();if(L.some(x=>x.stage==='preview-generated'))break}
  const gen=L.find(x=>x.stage==='preview-generated')||{};
  check('작업자 확인 후 → LOT 관리 쪽에 미리보기 생성 알림 (2장 · MES 순서 · 인쇄 확인 아님)',gen.ok===true&&gen.sheets===2&&(gen.rendered||[]).map(x=>x.basicLot).join()==='T26115001,T26115002'&&gen.physicalPrintConfirmed===false,JSON.stringify(gen).slice(0,200));
  if(popup){await popup.waitForTimeout(500);await popup.screenshot({path:process.env.SHOT3||'/tmp/mesprint-preview.png'});
    await popup.evaluate(()=>{try{document.getElementById('pvFrame').contentWindow.print=()=>{}}catch(e){}});await popup.click('[data-pv="print"]');}
  for(let i=0;i<20;i++){await h.waitForTimeout(300);L=await logOf();if(L.some(x=>x.stage==='print-dialog-closed'||x.stage==='print-blocked'))break}
  check('LOT 관리 쪽 인쇄 직전 재확인 왕복 → 재확인 완료 · 인쇄 창 열림/닫힘 알림',['lot-revalidated','print-dialog-opened','print-dialog-closed'].every(s=>L.some(x=>x.stage===s))&&(await h.evaluate(()=>window.__revalidated||0))>=1,L.map(x=>x.stage).join());
  await h.evaluate(()=>{document.getElementById('rvBad').checked=true});
  if(popup){await popup.click('[data-pv="print"]');}
  for(let i=0;i<20;i++){await h.waitForTimeout(300);L=await logOf();if(L.some(x=>x.stage==='print-blocked'))break}
  check('LOT 관리에서 그 사이 LOT가 바뀌면 → 인쇄 중지 알림',L.some(x=>x.stage==='print-blocked'),L.map(x=>x.stage).join());
  await h.click('#html');for(let i=0;i<20;i++){await h.waitForTimeout(300);L=await logOf();if(L.filter(x=>x.mode==='html').length)break}
  const hm=L.filter(x=>x.mode==='html').slice(-1)[0]||{};
  check('HTML 모드는 작업자 확인을 대신할 수 없음 (확인 필요 → 문서 없음)',hm.ok===false&&hm.stage==='review-required'&&!hm.html,JSON.stringify(hm).slice(0,160));
  check('화면 오류 없음',!errs.length,errs.join(' | '));
  await h.screenshot({path:process.env.SHOT||'/tmp/mesprint-harness.png',fullPage:true});
  fs.writeFileSync(process.env.OUT||'/tmp/mesprint-results.json',JSON.stringify(results,null,1));
  console.log(`${results.filter(x=>x.ok).length}/${results.length} 통과`);await b.close();process.exit(results.every(x=>x.ok)?0:1)})();
