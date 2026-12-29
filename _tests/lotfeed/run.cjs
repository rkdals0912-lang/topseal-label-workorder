/* 공정관리일지 작업배정 LOT 피드 시험 — Topseal Decision 175 계약서(LOT_FEED_CONTRACT.md)의 예시 응답 기준.
   실제 MES에 연결하지 않음: lot-feed 응답은 모두 가짜 자료(mock).
   실행: 저장소 폴더에서 `python3 -m http.server 8766` 후 `node _tests/lotfeed/run.cjs`
   필요: playwright, xlsx (SheetJS) — XLSX_PATH 환경변수로 xlsx.full.min.js 위치 지정 */
const {chromium}=require('playwright');const fs=require('fs');
const XLSX_PATH=process.env.XLSX_PATH||'/tmp/ej/node_modules/xlsx/dist/xlsx.full.min.js';
const BASE=process.env.BASE||'http://localhost:8766';
const results=[];const check=(name,ok,detail)=>{results.push({name,ok:!!ok,detail:detail||''});console.log((ok?'PASS':'FAIL')+' · '+name+(detail?' · '+detail:''))};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1000}});
  const errs=[];p.on('pageerror',e=>{if(!/channel/.test(e.message))errs.push(e.message.slice(0,200))});
  await p.route(/supabase|jsdelivr|cdnjs/,r=>r.abort());
  await p.route(/xlsx[^/]*\.min\.js/,r=>r.fulfill({body:fs.readFileSync(XLSX_PATH),contentType:'application/javascript'}));   // 나중에 등록한 규칙이 먼저 적용됨
  await p.goto(BASE+'/batch/index.html');await p.waitForTimeout(1000);
  await p.evaluate(()=>{document.getElementById('lgOv')?.remove();window.__BS_BASE={RAWM:{},LBLM0:{items:{},rules:[]}};
    document.getElementById('DATA').textContent=JSON.stringify([{label:'Bulk',aliases:[],products:[{code:'B1',name:'Bulk A',sg:1.0},{code:'B2',name:'Bulk B',sg:1.0}],pigments:[],types:[{name:'기본',type:'기본',params:{unit:0,manual:0,method:'수동 보정'},bom:[{key:'계량1#1',code:'R_A',name:'원료A',bom:100,active:true,dig:1}],routes:[{no:'계량1',name:'원료계량',steps:['1.'],mats:[{key:'계량1#1'}]}]}]}]);
    const sc=document.createElement('script');sc.textContent=document.getElementById('APP').textContent;document.body.appendChild(sc)});
  await p.waitForTimeout(1200);
  const R=await p.evaluate(async()=>{DB.mode='local';CAN_EDIT=true;localStorage.removeItem('bs.lotfeed');const out={};
    let calls=0;const of=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('/api/integration/lot-feed')){calls++;return new Response(JSON.stringify({success:true,rows:[]}),{status:200,headers:{'Content-Type':'application/json'}})}return of(u,o)};
    const toasts=[];const ot=window.toast;window.toast=m=>{toasts.push(m);try{ot(m)}catch(e){}};
    // 결정 9 · 연결 설정: 저장은 동기화 안 함 · 자동 연동 기본 꺼짐 · 지정 PC 한 대
    S.station='order';LF.open=true;renderAll();await new Promise(r=>setTimeout(r,50));
    document.getElementById('lfUrl').value='https://mes.example.test';document.getElementById('lfKey').value='k'.repeat(40);document.getElementById('lfPcName').value='생산관리 PC 1';
    document.querySelector('[data-oplan="lfsave"]').click();await new Promise(r=>setTimeout(r,300));
    out.saveCalls=calls;out.autoDefault=tsAutoOn();
    const cb=document.querySelector('[data-oplan="lfauto"]');cb.click();await new Promise(r=>setTimeout(r,400));
    out.autoOnHere=tsAutoOn();out.pcDoc=DB.settings.lotfeed&&DB.settings.lotfeed.name;
    DB.settings.lotfeed={pc:'pc-other',name:'다른 PC',at:'x'};out.autoOnOther=tsAutoOn();
    { const c=lfCfg();c.auto=false;lfCfgSave(c);DB.settings.lotfeed={pc:'',name:'',at:'x'}; }
    // 계약서 예시 응답
    const X=(aid,slot,o)=>Object.assign({activeCount:2,assignmentId:aid,assignmentStatus:'READY',basicLot:'T'+aid.replace(/\D/g,'')+'00'+slot,batchCount:2,batchSize:500.0,hasStarted:false,labelLot:'L'+aid.replace(/\D/g,'')+'-'+slot,mixerCode:'MX1',mixerName:'M1',position:slot,previousProduct:false,productCode:'B1',productName:'Bulk A',productionDate:'2026-11-24',reviewRequired:false,shift:null,slotNumber:slot,status:'ISSUED',targets:[]},o||{});
    const O=aid=>DB.orders[tsOid(aid)];const iss=()=>TSY.issues.map(x=>x.kind+':'+x.aid+':'+x.msg);
    // 미시작 · 발행 완료 → 새 미확정 작업지시
    let r=await tsApply([X('EX1',1),X('EX1',2)]);out.ex1={st:O('EX1')?.status,b:O('EX1')?.batches,shift:O('EX1')&&ordShift(O('EX1')),lots:O('EX1')?.lots};
    // 시작(hasStarted) 후 MES에서 생산일 변경 → 바꾸지 않고 경고
    r=await tsApply([X('EX1',1,{hasStarted:true,productionDate:'2026-11-25'}),X('EX1',2,{hasStarted:true,productionDate:'2026-11-25'})]);out.ex1s={date:O('EX1').date,warn:O('EX1').tsWarn};
    // 시작된 작업인데 공정관리일지에 없음 → 만들지 않음
    r=await tsApply([X('EX10',1,{hasStarted:true}),X('EX10',2,{hasStarted:true})]);out.ex10=!!O('EX10');out.ex10i=iss();
    // 관리 마감
    r=await tsApply([X('EX2',1,{assignmentStatus:'COMPLETED',hasStarted:true}),X('EX2',2,{assignmentStatus:'COMPLETED',hasStarted:true}),X('EX3',1,{assignmentStatus:'COMPLETED'}),X('EX3',2,{assignmentStatus:'COMPLETED'})]);out.ex2=!!O('EX2');out.ex3=!!O('EX3');
    // 취소 · 미시작 → 취소
    await tsApply([X('EX4',1),X('EX4',2)]);await tsApply([X('EX4',1,{assignmentStatus:'CANCELLED',status:'VOIDED',position:0,activeCount:0}),X('EX4',2,{assignmentStatus:'CANCELLED',status:'VOIDED',position:0,activeCount:0})]);out.ex4=O('EX4')?.status;
    // 취소 · 한 배치 생산 후(hasStarted) → 취소 안 함 · 경고
    await tsApply([X('EX5',1),X('EX5',2)]);await tsApply([X('EX5',1,{assignmentStatus:'CANCELLED',hasStarted:true,activeCount:1}),X('EX5',2,{assignmentStatus:'CANCELLED',hasStarted:true,status:'VOIDED',activeCount:1})]);out.ex5={st:O('EX5').status,warn:O('EX5').tsWarn};
    // 부분 발행 → 기다림, 모두 발행되면 생성
    await tsApply([X('EX6',1),X('EX6',2,{basicLot:null,labelLot:null,status:'UNISSUED'})]);out.ex6wait=!!O('EX6');await tsApply([X('EX6',1),X('EX6',2)]);out.ex6done=O('EX6')?.batches;
    // 재발행 전 제품 변경 (이전 제품 LOT VOIDED) → 기존 작업지시 보류 + 경고
    await tsApply([X('EX7',1),X('EX7',2)]);const lots7=O('EX7').lots.join(',');
    await tsApply([X('EX7',1,{previousProduct:true,status:'VOIDED',position:0}),X('EX7',2,{previousProduct:true,status:'VOIDED',position:0}),X('EX7',3,{productCode:'B2',productName:'Bulk B',basicLot:null,labelLot:null,status:'UNISSUED',position:1}),X('EX7',4,{productCode:'B2',productName:'Bulk B',basicLot:null,labelLot:null,status:'UNISSUED',position:2})]);
    out.ex7={hold:O('EX7').tsHold,warn:O('EX7').tsWarn,prod:O('EX7').prod,same:O('EX7').lots.join(',')===lots7,st:O('EX7').status};
    // 새 Batch No 발행 후 → 보류 풀리고 새 제품 반영
    await tsApply([X('EX7',1,{previousProduct:true,status:'VOIDED',position:0}),X('EX7',2,{previousProduct:true,status:'VOIDED',position:0}),X('EX7',3,{productCode:'B2',productName:'Bulk B',position:1}),X('EX7',4,{productCode:'B2',productName:'Bulk B',position:2})]);out.ex7r={hold:O('EX7').tsHold,prod:O('EX7').prod};
    // 시작 후 제품 변경 → 바꾸지 않고 경고
    await tsApply([X('EX8',1),X('EX8',2)]);await tsApply([X('EX8',1,{hasStarted:true,previousProduct:true}),X('EX8',2,{hasStarted:true,previousProduct:true,status:'VOIDED'}),X('EX8',3,{hasStarted:true,productCode:'B2',productName:'Bulk B',basicLot:null,labelLot:null,status:'UNISSUED',position:2})]);
    out.ex8={prod:O('EX8').prod,warn:O('EX8').tsWarn};
    // 검토 필요 → 라벨 LOT 보류 · 확정 막음
    await tsApply([X('EX9',1,{reviewRequired:true,activeCount:1,targets:[{productCode:'F1',productName:'Finished One'}]})]);
    out.ex9={lab:O('EX9')?.label?.lots,review:O('EX9')?.tsReview};
    toasts.length=0;odLoad(O('EX9'));S.od.picked=true;await addOrder();out.ex9confirm={st:O('EX9').status,toast:toasts.slice(-1)[0]||''};
    // 시작된 작업: 검토 필요 → 보류, 검토 끝 → 보류 해제 (다른 내용은 그대로)
    await tsApply([X('EX13',1),X('EX13',2)]);await tsApply([X('EX13',1,{hasStarted:true,reviewRequired:true}),X('EX13',2,{hasStarted:true})]);const h13=O('EX13').label.lots.map(x=>!!x.hold).join(',');
    await tsApply([X('EX13',1,{hasStarted:true}),X('EX13',2,{hasStarted:true})]);out.ex13={held:h13,after:O('EX13').label.lots.map(x=>(x.hold?'#':'')+x.lot).join(','),warn:O('EX13').tsWarn||''};
    // 공정관리일지에서 시작한 배치(DB.batches) → 변경 안 함
    await tsApply([X('EX11',1),X('EX11',2)]);DB.batches.b1={id:'b1',orderId:tsOid('EX11'),state:'run',kind:'main'};
    await tsApply([X('EX11',1,{mixerCode:'MX2',mixerName:'M2'}),X('EX11',2,{mixerCode:'MX2',mixerName:'M2'})]);out.ex11={mixer:O('EX11').mixer,warn:O('EX11').tsWarn};
    // 제품 코드 미일치 → 오류
    await tsApply([X('EX12',1,{productCode:'X9',productName:'없는 제품'}),X('EX12',2,{productCode:'X9',productName:'없는 제품'})]);out.ex12={has:!!O('EX12'),err:iss().some(x=>x.startsWith('error:EX12'))};
    // 응답에 없는 작업 → 취소로 보지 않음
    const before=O('EX1').status;await tsApply([X('EX6',1),X('EX6',2)]);out.missing={before,after:O('EX1').status};
    // 같은 자료 다시 → 바뀌는 것 없음
    const rows6=[X('EX6',1),X('EX6',2),X('EX9',1,{reviewRequired:true,activeCount:1})];await tsApply(rows6);const n0=Object.keys(DB.orders).length;const r2=await tsApply(rows6);out.again={n:Object.keys(DB.orders).length-n0,...r2};
    // 결정 7 · CSV 비상용: 「Batch No」 · 「배치 순번」 머리글, 미발행 · 무효 · 제외 건너뜀, 다른 작업지시 보호
    await setOrder({id:'manual1',status:'open',date:'2026-11-24',shift:'주간',mixer:'M3',fam:'Bulk',prod:'B2',prodName:'Bulk B',type:'기본',ratio:1,batches:1,lots:['MANUAL-1'],createdAt:'x'});
    const csv='\ufeff생산일,설비,주야간,제품명,제품코드,대상 완제품,배치 순번,Batch No,라벨 LOT,상태\r\n'+
      '2026-11-24,M1,,Bulk A,B1,,1/2,T1001,,발행 완료\r\n2026-11-24,M1,,Bulk A,B1,,2/2,T1002,,발행 완료\r\n'+   /* EX1과 같은 Batch No → 건너뜀 */
      '2026-11-24,M2,주간,Bulk B,B2,,1/2,T9901,L9901,발행 완료\r\n2026-11-24,M2,주간,Bulk B,B2,,2/2,T9902,L9902,발행 완료\r\n'+
      '2026-11-24,M4,야간,Bulk B,B2,,1/1,,,미발행\r\n2026-11-24,M5,야간,Bulk B,B2,,1/1,T9801,,무효\r\n2026-11-24,M6,야간,Bulk B,B2,,1/1,T9701,,제외\r\n';
    const tsBefore=Object.values(DB.orders).filter(o=>o.tsId&&o.status!=='cancel').length;toasts.length=0;
    await planImport(new File([csv],'lot.csv',{type:'text/csv'}));const all=Object.values(DB.orders);const nw=all.find(o=>(o.lots||[]).includes('T9901'));
    out.csv={msg:toasts.slice(-1)[0]||'',manualKept:!!DB.orders.manual1,tsKept:all.filter(o=>o.tsId&&o.status!=='cancel').length===tsBefore,dup:all.filter(o=>(o.lots||[]).includes('T1001')).length,
      newB:nw?{b:nw.batches,lots:nw.lots,shift:ordShift(nw)}:null,skipped:['T9801','T9701'].every(l=>!all.some(o=>(o.lots||[]).includes(l)))&&!all.some(o=>o.mixer==='M4'&&o.plan)};
    S.od.date='2026-11-24';S.od.shf='전체';LF.open=true;renderAll();return out});
  console.log(JSON.stringify(R,null,1));
  check('결정 9 · 연결 설정 저장 시 동기화 호출 없음',R.saveCalls===0,'호출 '+R.saveCalls);
  check('결정 9 · 자동 연동 기본 꺼짐',R.autoDefault===false);
  check('결정 9 · 자동 연동을 켠 PC가 지정 PC · 다른 PC가 지정되면 이 PC는 자동 연동 안 함',R.autoOnHere===true&&R.pcDoc==='생산관리 PC 1'&&R.autoOnOther===false);
  check('미시작 · 발행 완료 → 미확정 작업지시 (배치 2)',R.ex1.st==='draft'&&R.ex1.b===2);
  check('결정 8 · shift null → 근무조 미지정',R.ex1.shift==='미지정');
  check('결정 1·2 · hasStarted 후 MES 변경 → 자동 변경 안 함 · 경고',R.ex1s.date==='2026-11-24'&&/MES 생산 시작/.test(R.ex1s.warn||''));
  check('결정 1·2 · hasStarted · 작업지시 없음 → 자동 생성 안 함',R.ex10===false&&R.ex10i.some(x=>x.startsWith('warn:EX10')));
  check('결정 3 · COMPLETED(생산 후 마감) → 새 작업지시 안 만듦',R.ex2===false);
  check('결정 3 · COMPLETED(생산 없이 마감) → 새 작업지시 안 만듦',R.ex3===false);
  check('CANCELLED · 미시작 → 작업지시 취소',R.ex4==='cancel');
  check('결정 2 · CANCELLED · hasStarted → 자동 취소 안 함 · 경고',R.ex5.st!=='cancel'&&/취소/.test(R.ex5.warn||''));
  check('결정 4 · 부분 발행 → 새 작업지시 대기, 모두 발행 후 생성',R.ex6wait===false&&R.ex6done===2);
  check('결정 6 · 재발행 전 제품 변경(이전 LOT VOIDED) → 기존 작업지시 보류 · 경고 · 내용 유지',R.ex7.hold===true&&/제품 변경/.test(R.ex7.warn||'')&&R.ex7.prod==='B1'&&R.ex7.same&&R.ex7.st!=='cancel');
  check('결정 6 · 새 Batch No 발행 후 → 보류 해제 · 새 제품 반영',R.ex7r.hold===false&&R.ex7r.prod==='B2');
  check('결정 2 · 시작 후 제품 변경 → 자동 변경 안 함 · 경고',R.ex8.prod==='B1'&&!!R.ex8.warn);
  check('결정 5 · reviewRequired → 라벨 LOT 보류(값 비움 · hold)',R.ex9.lab&&R.ex9.lab[0].hold===true&&R.ex9.lab[0].lot===''&&R.ex9.review===1);
  check('결정 5 · 보류 라벨 LOT가 있으면 확정 막음',R.ex9confirm.st==='draft'&&/검토/.test(R.ex9confirm.toast));
  check('결정 5 · 시작된 작업도 검토 필요 라벨 LOT 보류 → 검토 끝나면 해제',R.ex13.held==='true,false'&&R.ex13.after==='L13-1,L13-2'&&!R.ex13.warn,JSON.stringify(R.ex13));
  check('결정 2 · 공정관리일지에서 시작한 배치 → 자동 변경 안 함 · 경고',R.ex11.mixer==='M1'&&/공정관리일지에서 생산 시작/.test(R.ex11.warn||''));
  check('제품 코드 미일치 → 오류 · 작업지시 안 만듦',R.ex12.has===false&&R.ex12.err);
  check('결정 10 · 응답에 없는 작업은 취소로 보지 않음',R.missing.after===R.missing.before&&R.missing.after!=='cancel');
  check('같은 자료 재동기화 → 생성 · 변경 없음',R.again.n===0&&R.again.nNew===0&&R.again.nUpd===0&&R.again.nCan===0,JSON.stringify(R.again));
  check('결정 7 · CSV 「Batch No」 · 「배치 순번」 머리글 읽음 (배치 2 · 근무조 그대로)',R.csv.newB&&R.csv.newB.b===2&&R.csv.newB.lots.join(',')==='T9901,T9902');
  check('결정 7 · CSV 미발행 · 무효 · 제외 줄 건너뜀',R.csv.skipped);
  check('결정 7 · CSV 다른 작업지시 보호 (수동 · 연동 작업지시 유지)',R.csv.manualKept&&R.csv.tsKept);
  check('결정 7 · CSV 같은 Batch No 중복 안 만듦',R.csv.dup===1);
  // 라벨 출력 앱: 보류 라벨 LOT는 출력 막음
  const p2=await b.newPage({viewport:{width:1400,height:900}});await p2.route(/supabase|jsdelivr|googleapis|gstatic/,r=>r.abort());
  await p2.goto(BASE+'/index.html?app=label');await p2.waitForTimeout(2500);
  const L=await p2.evaluate(async()=>{openWorkspace();document.getElementById('tabBatch').click();
    workOrders=[{id:1,date:'2026-11-24',shift:'주간',machine:'M1',batchDrums:2,customLot:'T9001',productCode:'F1',productName:'Finished One',bsHold:'라벨 LOT 검토 필요',status:'pending'}];renderOrderList();
    document.querySelector('#orderList .orderCard')?.click();await new Promise(r=>setTimeout(r,500));
    document.getElementById('genBatch').click();await new Promise(r=>setTimeout(r,300));
    return {flash:document.getElementById('flash').textContent,badge:/출력 금지/.test(document.getElementById('orderList').innerText),gen:typeof generated!=='undefined'?generated.length:-1}});
  check('결정 5 · 라벨 출력 앱: 보류 라벨 LOT 출력 금지 (라벨 생성 막음 · 표시)',/검토/.test(L.flash)&&L.badge&&L.gen===0,L.flash);
  check('화면 오류 없음',!errs.length,errs.join(' | '));
  await p.evaluate(()=>{LF.open=true;renderOrders()});await p.waitForTimeout(300);
  const el=await p.$('.sec:has([data-oplan="lfauto"])');if(el)await el.screenshot({path:process.env.SHOT||'/tmp/lotfeed-panel.png'});
  fs.writeFileSync(process.env.OUT||'/tmp/lotfeed-results.json',JSON.stringify(results,null,1));
  console.log(`${results.filter(x=>x.ok).length}/${results.length} 통과`);await b.close();process.exit(results.every(x=>x.ok)?0:1)})();
