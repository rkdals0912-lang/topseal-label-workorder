/* MES 주도 배치시트 출력 시제품 시험 — LOT_FEED_CONTRACT.md(Decision 175) 합성 예시 행 기준. 실제 MES 연결 없음.
   실행: 저장소 폴더에서 `python3 -m http.server 8766` 후 `node _tests/mesprint/run.cjs` (playwright 필요) */
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://localhost:8766';
const results=[];const check=(name,ok,detail)=>{results.push({name,ok:!!ok,detail:detail||''});console.log((ok?'PASS':'FAIL')+' · '+name+(detail?' · '+detail:''))};
const STUB=()=>{document.getElementById('lgOv')?.remove();window.__BS_BASE={RAWM:{},LBLM0:{items:{},rules:[]}};
  document.getElementById('DATA').textContent=JSON.stringify([{label:'Bulk',aliases:[],products:[{code:'B1',name:'Bulk A',sg:1.0},{code:'B2',name:'Bulk B',sg:1.0}],pigments:[],types:[{name:'기본',type:'기본',params:{unit:0,manual:0,method:'수동 보정'},bom:[{key:'계량1#1',code:'R_A',name:'원료A',bom:400,active:true,dig:1},{key:'혼합1#1',code:'R_B',name:'원료B',bom:100,active:true,dig:2}],routes:[{no:'계량1',name:'원료계량_투입',steps:['1. 계량한다.'],mats:[{key:'계량1#1'}]},{no:'믹서1',name:'원료투입',group:'혼합',steps:['1. 투입한다.'],cond:[['좌 RPM','250±20']],mats:[{key:'혼합1#1'}]}]}]}]);
  const sc=document.createElement('script');sc.textContent=document.getElementById('APP').textContent;document.body.appendChild(sc)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1300,height:900}});
  await ctx.route(/supabase|jsdelivr|cdnjs/,r=>r.abort());
  const errs=[];const watch=pg=>pg.on('pageerror',e=>{if(!/channel/.test(e.message))errs.push(e.message.slice(0,200))});
  ctx.on('page',pg=>{watch(pg);pg.on('load',async()=>{try{if(/\/batch\/.*bsprint=1/.test(pg.url())){await pg.waitForTimeout(600);await pg.evaluate(STUB);await pg.waitForTimeout(800);await pg.evaluate(()=>{DB.mode='local'})}}catch(e){}})});   // 시험 환경엔 공유 저장소(Supabase)가 막혀 있어 이 PC 저장 모드로
  const p=await ctx.newPage();await p.goto(BASE+'/batch/index.html');await p.waitForTimeout(1000);await p.evaluate(STUB);await p.waitForTimeout(1200);
  const R=await p.evaluate(async()=>{DB.mode='local';const out={};
    const B=(aid,slot,o)=>Object.assign({activeCount:2,assignmentId:aid,assignmentStatus:'READY',basicLot:null,batchCount:2,batchSize:500.0,hasStarted:false,labelLot:null,mixerCode:'MX1',mixerName:'Mixer 1',position:slot,previousProduct:false,productCode:'B1',productName:'Bulk A',productionDate:'2026-11-24',reviewRequired:false,shift:null,slotNumber:slot,status:'ISSUED',targets:[]},o||{});
    const E1a=B('MJOB-EXAMPLE-1',1,{basicLot:'T26115001',labelLot:'T26115001'}),E1b=B('MJOB-EXAMPLE-1',2,{basicLot:'T26115002',labelLot:'T26115002'});
    const E9=B('MJOB-EXAMPLE-9',1,{activeCount:1,batchCount:1,reviewRequired:true,basicLot:'T26115016',labelLot:'T26115016',targets:[{productCode:'F1',productName:'Finished One'}]});
    const E6u=B('MJOB-EXAMPLE-6',2,{status:'UNISSUED'}),E7v=B('MJOB-EXAMPLE-7',1,{position:0,previousProduct:true,status:'VOIDED',basicLot:'T26115012'});
    const E5=B('MJOB-EXAMPLE-5',1,{assignmentStatus:'CANCELLED',hasStarted:true,activeCount:1,basicLot:'T26115009'}),EX=B('MJOB-X',1,{productCode:'NOPE',productName:'없음',basicLot:'T999'});
    const E2=B('MJOB-EXAMPLE-2',1,{assignmentStatus:'COMPLETED',hasStarted:true,basicLot:'T26115003'});
    // DB 쓰기 감시
    let writes=0;const wrap=n=>{const f=window[n];window[n]=async(...a)=>{writes++;return f(...a)}};['setOrder','setKind','put','delDoc','markPrinted'].forEach(n=>{if(typeof window[n]==='function')wrap(n)});
    const snap=()=>JSON.stringify([DB.orders,DB.batches,DB.settings]);const before=snap();
    const pg=h=>(h.match(/class="pg/g)||[]).length;
    let r=await BS_PRINT.render([E1a]);out.one={ok:r.ok,sheets:r.sheets,pages:pg(r.html),lot:r.html.includes('T26115001'),other:r.html.includes('T26115002'),printed:r.printed};
    r=await BS_PRINT.render([E1a,E1b,E9]);out.multi={ok:r.ok,sheets:r.sheets,pages:pg(r.html),lots:['T26115001','T26115002','T26115016'].every(l=>r.html.includes(l)),warn:r.warnings.map(w=>w.code)};
    r=await BS_PRINT.render([E1b]);out.second={ok:r.ok,lot2:r.html.includes('T26115002'),lot1:r.html.includes('T26115001')};
    r=await BS_PRINT.render([E1a,E1a]);out.dup=r.sheets;
    r=await BS_PRINT.render([E6u]);out.unissued=r.errors.map(e=>e.code);
    r=await BS_PRINT.render([E7v]);out.prev=r.errors.map(e=>e.code);
    r=await BS_PRINT.render([E5]);out.cancel=r.errors.map(e=>e.code);
    r=await BS_PRINT.render([EX]);out.unknown=r.errors.map(e=>e.code);
    r=await BS_PRINT.render([E1a,E6u]);out.strict={ok:r.ok,sheets:r.sheets};
    r=await BS_PRINT.render([E1a,E6u],{strict:false});out.loose={ok:r.ok,sheets:r.sheets,err:r.errors.length};
    r=await BS_PRINT.render([E2]);out.completed={ok:r.ok,warn:r.warnings.map(w=>w.code)};
    out.shift=BS_PRINT.plan([E1a]).items[0].o.shift;
    out.batchSize=BS_PRINT.plan([B('MJOB-BS',1,{basicLot:'TBS1',batchSize:700})]).warnings.map(w=>w.code);
    out.noWrites={writes,same:snap()===before,orders:Object.keys(DB.orders).length};
    // 기존 작업지시가 있으면 그 설정(대체 원재료 · 비율 · 특이사항)을 읽어 같은 배치시트 — 기존 출력과 동일한지
    const ex={id:tsOid('MJOB-EXAMPLE-1'),tsId:'MJOB-EXAMPLE-1',status:'open',date:'2026-11-24',shift:'주간',mixer:'M1',fam:'Bulk',prod:'B1',prodName:'Bulk A',type:'기본',ratio:1.5,batches:2,lotUnit:'batch',lots:['T26115001','T26115002'],note:'현장 특이사항 테스트',subs:[],rcBase:false,createdAt:'x'};
    DB.orders[ex.id]=ex;const legacy=psheetHtml(ex,1,2,'T26115001');
    r=await BS_PRINT.render([E1a]);out.parity={same:r.html.includes(legacy),note:r.html.includes('현장 특이사항 테스트'),warn:r.warnings.map(w=>w.code)};
    printSheets([ex]);out.legacy={inDoc:PV.doc.includes(legacy),ids:PV.ids};document.getElementById('pvOv')?.remove();
    r=await BS_PRINT.render([E1a],{useOrder:false});out.noOrder={same:r.html.includes(legacy),noNote:!r.html.includes('현장 특이사항 테스트')};
    delete DB.orders[ex.id];
    // 미리보기: 기존 창 그대로 · 출력 표시 대상 없음
    r=await BS_PRINT.preview([E1a,E1b]);out.preview={ok:r.ok,ov:!!document.getElementById('pvOv'),ids:PV&&PV.ids.length,title:document.querySelector('#pvOv .pvbar b')?.textContent};
    out.origin={self:bspOrigins().has(location.origin),evil:bspOrigins().has('https://evil.example')};
    return out});
  console.log(JSON.stringify(R,null,1));
  check('배치 1개 선택 → 배치시트 1장(앞 · 뒤 2쪽)',R.one.ok&&R.one.sheets===1&&R.one.pages===2&&R.one.lot&&!R.one.other);
  check('여러 배치 · 여러 배정 선택 → 장수 일치 (3장 6쪽)',R.multi.ok&&R.multi.sheets===3&&R.multi.pages===6&&R.multi.lots);
  check('한 배정의 일부 배치만 (2번만) 출력',R.second.ok&&R.second.lot2&&!R.second.lot1);
  check('같은 배치 두 번 선택 → 한 장만',R.dup===1);
  check('미발행(UNISSUED) 거부',R.unissued.includes('NOT_ISSUED'));
  check('이전 제품 · 무효(VOIDED) 거부',R.prev.includes('PREVIOUS_PRODUCT'));
  check('취소된 배정 거부',R.cancel.includes('CANCELLED'));
  check('레시피에 없는 제품 → 오류',R.unknown.includes('UNKNOWN_PRODUCT'));
  check('기본(strict): 하나라도 오류면 출력 안 함',R.strict.ok===false&&R.strict.sheets===0);
  check('strict:false → 정상 배치만 출력 + 오류 목록',R.loose.ok&&R.loose.sheets===1&&R.loose.err===1);
  check('관리 마감 · 생산 시작 · 검토 필요 → 출력하되 경고',R.completed.ok&&R.completed.warn.includes('COMPLETED')&&R.completed.warn.includes('HAS_STARTED')&&R.multi.warn.includes('LABEL_LOT_REVIEW'));
  check('근무조 null → 미지정',R.shift==='미지정');
  check('MES batchSize와 배치시트 Batch Size 차이 → 경고',R.batchSize.includes('BATCH_SIZE_DIFFERS'));
  check('작업지시를 만들거나 바꾸지 않음 (DB 쓰기 0 · 자료 그대로)',R.noWrites.writes===0&&R.noWrites.same,JSON.stringify(R.noWrites));
  check('기존 작업지시가 있으면 그 설정 사용 · 기존 배치시트와 같은 내용',R.parity.same&&R.parity.note&&R.parity.warn.includes('USES_WORK_ORDER'));
  check('기존 일괄 출력(printSheets)은 그대로 · 출력 표시 대상 유지',R.legacy.inDoc&&R.legacy.ids.length===1);
  check('useOrder:false → 레시피 기본값으로 출력',!R.noOrder.same&&R.noOrder.noNote);
  check('미리보기: 기존 창 · 출력 표시(markPrinted) 대상 없음',R.preview.ok&&R.preview.ov&&R.preview.ids===0&&/2장/.test(R.preview.title||''));
  check('postMessage 허용 주소: 자기 주소만 기본 허용',R.origin.self&&!R.origin.evil);
  // LOT 관리 흉내 화면 → 새 창 → postMessage 왕복
  const h=await ctx.newPage();await h.goto(BASE+'/_proto/mes-print/index.html');await h.waitForTimeout(500);
  await h.click('#html');let txt='';for(let i=0;i<40;i++){await h.waitForTimeout(500);txt=await h.textContent('#log');if(/bs-print-result/.test(txt))break}
  let res={};try{res=JSON.parse(txt)}catch(e){}
  check('LOT 관리 화면 → 공정관리일지 창 postMessage 왕복 (2개 배치 → 2장)',res.ok===true&&res.sheets===2&&(res.printed||[]).length===2,txt.slice(0,160));
  check('화면 오류 없음',!errs.length,errs.join(' | '));
  await h.screenshot({path:process.env.SHOT||'/tmp/mesprint-harness.png',fullPage:true});
  fs.writeFileSync(process.env.OUT||'/tmp/mesprint-results.json',JSON.stringify(results,null,1));
  console.log(`${results.filter(x=>x.ok).length}/${results.length} 통과`);await b.close();process.exit(results.every(x=>x.ok)?0:1)})();
