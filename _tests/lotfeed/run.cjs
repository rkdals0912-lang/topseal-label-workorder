/* 공정관리일지 작업배정 LOT API 연동 시험 (Topseal 이슈 #6) — 실제 MES에 연결하지 않음.
   lot-feed 응답은 아래 가짜 자료(mock)만 씀.
   실행: 저장소 폴더에서 `python3 -m http.server 8766` 후 `node _tests/lotfeed/run.cjs`
   필요: playwright, xlsx (SheetJS) — XLSX_PATH 환경변수로 xlsx.full.min.js 위치 지정 */
const {chromium}=require('playwright');const fs=require('fs');
const XLSX_PATH=process.env.XLSX_PATH||'/tmp/ej/node_modules/xlsx/dist/xlsx.full.min.js';
const BASE=process.env.BASE||'http://localhost:8766';
const results=[];const check=(name,ok,detail)=>{results.push({name,ok:!!ok,detail});console.log((ok?'PASS':'FAIL')+' · '+name+(detail?' · '+detail:''))};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1000}});
  const errs=[];p.on('pageerror',e=>{if(!/channel/.test(e.message))errs.push(e.message.slice(0,200))});
  await p.route(/supabase|jsdelivr|cdnjs/,r=>r.abort());
  await p.route(/xlsx[^/]*\.min\.js/,r=>r.fulfill({body:fs.readFileSync(XLSX_PATH),contentType:'application/javascript'}));   // 나중에 등록한 규칙이 먼저 적용됨
  await p.goto(BASE+'/batch/index.html');await p.waitForTimeout(1000);
  await p.evaluate(()=>{document.getElementById('lgOv')?.remove();window.__BS_BASE={RAWM:{},LBLM0:{items:{},rules:[]}};
    document.getElementById('DATA').textContent=JSON.stringify([{label:'5만 MTP',aliases:[],products:[{code:'B_MTP_001',name:'5만MTP',sg:1.0},{code:'B_MTP_002',name:'5만MTP-2',sg:1.0}],pigments:[],types:[{name:'기본',type:'기본',params:{unit:0,manual:0,method:'수동 보정'},bom:[{key:'계량1#1',code:'R_A',name:'원료A',bom:100,active:true,dig:1}],routes:[{no:'계량1',name:'원료계량',steps:['1.'],mats:[{key:'계량1#1'}]}]}]}]);
    const sc=document.createElement('script');sc.textContent=document.getElementById('APP').textContent;document.body.appendChild(sc)});
  await p.waitForTimeout(1200);
  const R=await p.evaluate(async()=>{DB.mode='local';CAN_EDIT=true;localStorage.removeItem('bs.lotfeed');const out={};
    // 가짜 fetch: lot-feed 호출 횟수만 셈
    let calls=0;const of=window.fetch;window.fetch=async(u,o)=>{if(String(u).includes('/api/integration/lot-feed')){calls++;return new Response(JSON.stringify({success:true,rows:[]}),{status:200,headers:{'Content-Type':'application/json'}})}return of(u,o)};
    // 1) 연결 설정 저장은 동기화하지 않음
    S.station='order';LF.open=true;renderAll();await new Promise(r=>setTimeout(r,50));
    document.getElementById('lfUrl').value='https://mes.example.test';document.getElementById('lfKey').value='k'.repeat(40);
    document.querySelector('[data-oplan="lfsave"]').click();await new Promise(r=>setTimeout(r,300));
    out.saveCalls=calls;out.saved=!!(lfCfg().url&&lfCfg().key);
    // 2) 자동 연동 기본 꺼짐
    out.autoDefault=tsAutoOn();out.autoChecked=!!document.querySelector('[data-oplan="lfauto"]')?.checked;
    // 3~7) 동기화 규칙
    const row=(aid,slot,o)=>Object.assign({assignmentId:aid,slotNumber:slot,position:slot,activeCount:2,productionDate:'2027-01-05',mixerCode:'M1',mixerName:'M1',shift:'DAY',productCode:'B_MTP_001',productName:'5만MTP',targets:[],basicLot:'T2701050'+aid.slice(-1)+slot,labelLot:'',status:'ISSUED',reviewRequired:false,assignmentStatus:'READY',previousProduct:false,batchCount:2,batchSize:500},o||{});
    await setOrder({id:tsOid('A5'),tsId:'A5',status:'open',date:'2027-01-05',shift:'주간',mixer:'M1',fam:'5만 MTP',prod:'B_MTP_001',prodName:'5만MTP',type:'기본',ratio:1,batches:1,lots:['OLD51'],createdAt:'x'});
    await setOrder({id:tsOid('A8'),tsId:'A8',status:'open',date:'2027-01-04',shift:'주간',mixer:'M1',fam:'5만 MTP',prod:'B_MTP_001',prodName:'5만MTP',type:'기본',ratio:1,batches:1,lots:['T270105081'],createdAt:'x'});
    const rows=[row('A1',1),row('A1',2),
      row('A2',1,{assignmentStatus:'STARTED'}),row('A3',1,{assignmentStatus:'COMPLETED'}),
      row('A4',1,{productCode:'X_NOPE_999',productName:'없는 제품'}),
      row('A5',1,{productCode:'B_OLD_001',previousProduct:true,basicLot:'OLD51'}),row('A5',2,{status:'UNISSUED',basicLot:null}),
      row('A6',1),row('A6',2,{status:'UNISSUED',basicLot:null}),
      row('A7',1,{reviewRequired:true,labelLot:'LBL-OLD'}),
      row('A8',1,{assignmentStatus:'STARTED',productionDate:'2027-01-05',activeCount:1})];
    const r=await tsApply(rows);out.sum=r;
    const O=id=>DB.orders[tsOid(id)];
    out.A1=O('A1')&&{st:O('A1').status,b:O('A1').batches,lots:O('A1').lots};
    out.A2=!!O('A2');out.A3=!!O('A3');out.A4=!!O('A4');
    out.A5=O('A5')&&{warn:O('A5').tsWarn,prod:O('A5').prod,lots:O('A5').lots};
    out.A6=O('A6')&&{b:O('A6').batches,partial:O('A6').tsPartial};
    out.A7=O('A7')&&{label:!!O('A7').label,review:O('A7').tsReview};
    out.A8=O('A8')&&{date:O('A8').date};
    out.issues=TSY.issues.map(x=>x.kind+':'+x.aid+':'+x.msg);
    // 같은 자료로 한 번 더 → 새로 만들거나 바꾸지 않음 (중복 없음)
    const n0=Object.keys(DB.orders).length;const r2=await tsApply(rows);out.again={n:Object.keys(DB.orders).length-n0,new:r2.nNew,upd:r2.nUpd};
    // 8) CSV: 무효 줄 제외 · 같은 기본 LOT 중복 방지 · 연동 작업지시 보존
    const csv='\ufeff생산일,설비,주야간,제품명,제품코드,대상 완제품,배치,기본 LOT,라벨 LOT,상태\r\n'+
      '2027-01-05,M1,주간,5만MTP,B_MTP_001,,1/2,T270105011,,발행 완료\r\n2027-01-05,M1,주간,5만MTP,B_MTP_001,,2/2,T270105012,,발행 완료\r\n'+
      '2027-01-05,M2,주간,5만MTP-2,B_MTP_002,,1/1,T270105991,,발행 완료\r\n'+
      '2027-01-05,M3,야간,5만MTP-2,B_MTP_002,,1/1,T270105881,,무효\r\n';
    const before=Object.values(DB.orders).filter(o=>o.tsId&&o.status!=='cancel').length;
    let msg='';const ot=window.toast;window.toast=m=>{msg=m;try{ot(m)}catch(e){}};
    await planImport(new File([csv],'lot.csv',{type:'text/csv'}));
    const all=Object.values(DB.orders);
    out.csv={msg,tsKept:all.filter(o=>o.tsId&&o.status!=='cancel').length,tsBefore:before,
      dupA1:all.filter(o=>(o.lots||[]).includes('T270105011')&&o.status!=='cancel').length,
      newM2:all.filter(o=>(o.lots||[]).includes('T270105991')).length,voided:all.filter(o=>(o.lots||[]).includes('T270105881')).length};
    S.od.date='2027-01-05';S.od.shf='전체';renderAll();return out});
  console.log(JSON.stringify(R,null,1));
  check('연결 설정 저장 시 동기화 호출 없음',R.saved&&R.saveCalls===0,'호출 '+R.saveCalls);
  check('자동 연동 기본 꺼짐',R.autoDefault===false&&R.autoChecked===false);
  check('확정 전 작업 → 미확정 작업지시 1건 · 배치 2',R.A1&&R.A1.st==='draft'&&R.A1.b===2);
  check('STARTED 작업 → 새 작업지시 안 만듦',R.A2===false);
  check('COMPLETED 작업 → 새 작업지시 안 만듦',R.A3===false);
  check('제품 코드 미일치 → 오류 · 작업지시 안 만듦',R.A4===false&&R.issues.some(x=>x.startsWith('error:A4')));
  check('제품 변경 · 새 LOT 발행 전 → 경고 · 기존 작업지시 그대로',R.A5&&/제품 변경/.test(R.A5.warn||'')&&R.A5.lots[0]==='OLD51'&&R.issues.some(x=>x.startsWith('warn:A5')));
  check('부분 발행 → 발행된 배치만 · 부분 발행 표시',R.A6&&R.A6.b===1&&R.A6.partial==='1/2');
  check('검토 필요 → 라벨 LOT 반영 보류 · 표시',R.A7&&!R.A7.label&&R.A7.review===1);
  check('기존 작업지시는 MES가 STARTED여도 변경 반영',R.A8&&R.A8.date==='2027-01-05');
  check('같은 자료 재동기화 → 중복 없음',R.again.n===0&&R.again.new===0&&R.again.upd===0,JSON.stringify(R.again));
  check('CSV: 연동 작업지시 보존',R.csv.tsKept===R.csv.tsBefore,R.csv.tsKept+'/'+R.csv.tsBefore);
  check('CSV: 같은 기본 LOT 중복 작업지시 안 만듦',R.csv.dupA1===1);
  check('CSV: 새 LOT 줄은 작업지시로',R.csv.newM2===1);
  check('CSV: 무효 줄 제외',R.csv.voided===0);
  check('화면 오류 없음',!errs.length,errs.join(' | '));
  await p.evaluate(()=>{LF.open=true;renderOrders()});await p.waitForTimeout(300);
  const el=await p.$('.sec:has([data-oplan="lfauto"])');if(el)await el.screenshot({path:process.env.SHOT||'/tmp/lotfeed-panel.png'});
  fs.writeFileSync(process.env.OUT||'/tmp/lotfeed-results.json',JSON.stringify(results,null,1));
  console.log(`${results.filter(x=>x.ok).length}/${results.length} 통과`);await b.close();process.exit(results.every(x=>x.ok)?0:1)})();
