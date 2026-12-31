/* TOPSEAL POP ↔ 배치시트 출력 사양 버전 5 시험 (합성 자료 · 실제 MES 연결 없음)
   실행: `python3 _proto/mes-print/serve.py` 를 켜 두고 `node _tests/mesprint/run.cjs` (playwright 필요) */
const {chromium}=require('playwright');const fs=require('fs');
const BS='http://localhost:8766',MES='http://localhost:8768';const SHOT=process.env.SHOTS||'';
const results=[];const check=(name,ok,d)=>{const t=d===undefined?'':JSON.stringify(d);results.push({name,ok:!!ok});console.log((ok?'PASS':'FAIL')+' · '+name+(ok||!t?'':' · '+t.slice(0,900)))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1320,height:950}});
  /* 'channel' 오류: 시험 서버가 공유 저장소 연결을 빼서 나는 것 (실제 파일에는 없음) */
  const errs=[],ext=[];ctx.on('page',p=>p.on('pageerror',e=>/reading 'channel'/.test(e.message)||errs.push(e.message.slice(0,200))));ctx.on('request',r=>{if(!/^(http:\/\/localhost|data:|blob:|about:|https:\/\/fonts\.)/.test(r.url()))ext.push(r.url())});
  /* ── 1. 배치시트 안쪽 ── */
  const p=await ctx.newPage();await p.goto(BS+'/batch/index.html');await p.waitForFunction(()=>window.__SYN);
  const R=await p.evaluate(async()=>{const out={};const PP=[{productCode:'F1',productName:'Finished One'}];
    const B=(aid,o)=>Object.assign({assignmentId:aid,slotNumber:1,status:'ISSUED',basicLot:'T'+aid,labelLot:'L'+aid,productionDate:'2026-11-24',shift:null,mixerCode:'M1',mixerName:'Mixer 1',productCode:'B1',productName:'Bulk A',position:1,activeCount:2,pressProducts:[]},o||{});
    const C=(aid,o)=>B(aid,{productCode:'B3',productName:'Bulk C',activeCount:1,...o}),X=(aid,o)=>B(aid,{productCode:'X1',productName:'Excel Bulk',activeCount:1,...o});
    const V=(rows,types)=>{const P=BS_PRINT.plan(rows);const v={recipe:{},partial:true};P.groups.forEach(g=>v.recipe[g.assignmentId]={type:(types||{})[g.assignmentId]||g.type,ok:true});return v};
    const RV=(rows,types)=>BS_PRINT.render(rows,{review:V(rows,types)});const txt=h=>h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,'');
    const cut=h=>{const i=h.indexOf('class="pg p2');return [h.slice(h.indexOf('<body'),i),h.slice(i)]},cnt=(h,t)=>h.split(t).length-1,codes=r=>r.review.map(x=>x.code),err=async r=>(await BS_PRINT.render([r],{review:V([r])})).errors.map(e=>e.code+':'+(e.fields||[]).join('+')).join();
    let writes=0;['setOrder','setKind','put','delDoc','markPrinted','saveMaster'].forEach(n=>{const f=window[n];if(typeof f==='function')window[n]=(...a)=>{writes++;return f(...a)}});const snap=()=>JSON.stringify([DB.orders,DB.batches,DB.settings,DB.master]);const before=snap();
    let r=await BS_PRINT.render([B('a')]);out.unver={ok:r.ok,html:!!r.html,codes:codes(r)};
    r=await RV([B('a'),B('a',{slotNumber:2,position:2,basicLot:'Ta2'}),X('x'),C('c')]);out.multi={ok:r.ok,n:r.sheets,order:r.rendered.map(x=>x.basicLot).join(),dom:['Ta','Ta2','Tx','Tc'].map(l=>r.html.indexOf(l+'<'))};
    r=await RV([B('a',{slotNumber:2,position:2,basicLot:'Ta2'})]);out.second=r.ok&&r.html.includes('2 / 2');
    r=await RV([B('a'),B('a')]);out.dup=[r.sheets,r.selection[1].state];r=await RV([B('a'),B('a',{basicLot:'other'})]);out.conflict=[r.sheets,r.errors.map(e=>e.code).join()];
    r=await RV([B('a',{}),B('a',{slotNumber:2,position:2,basicLot:'Z',productCode:'B2'})]);out.mixed=r.errors.map(e=>e.code).join();
    /* 행 검사 */
    out.bad={};const bads={basicLot:[null,'',' '],labelLot:[null,'',undefined,'x'.repeat(101)],productionDate:[null,'','2026-13-40','11/24'],shift:[undefined,'','day','EVENING'],productCode:['',null],productName:[null],position:[0,3,'1',null,undefined],activeCount:[0,null,1.5],pressProducts:[undefined,null,'x',[{}],[{productCode:'',productName:''}]]};
    for(const k in bads)for(const v of bads[k]){const e=await err(B('b',{[k]:v}));if(!e.startsWith('INVALID_ROW:')||!e.includes(k))out.bad[k+'='+JSON.stringify(v)]=e}
    out.mixNone=await err(B('b',{mixerCode:'',mixerName:''}));out.idBad=[await err(B('',{})),await err(B('b',{slotNumber:'1'}))];out.unissued=await err(B('b',{status:'UNISSUED',basicLot:null,labelLot:null}));out.unknown=await err(B('b',{productCode:'OLD',productName:'Bulk B'}));out.unknown2=await err(B('b',{productCode:'OLD',productName:'없는 이름'}));
    /* 라벨 LOT 그대로 */
    r=await RV([B('l',{labelLot:'KR{A}-7 <b>'}),X('lx',{labelLot:'KR{A}-7 <b>'})]);out.label=[cnt(r.html,'KR{A}-7 &lt;b&gt;'),r.html.includes('KR{A}-7 <b>')];
    /* 믹서 */
    const mx=async(c,n)=>{const x=B('m',{mixerCode:c,mixerName:n});const z=await BS_PRINT.render([x],{review:{recipe:{m:{type:'기본',ok:true}},mixer:{'m#1':true},partial:true}});return z.ok?(z.html.match(/<i>믹서<\/i><b>([^<]*)/)||[])[1]+(z.warnings.some(w=>w.code==='MIXER_NAME_DIFFERS')?'!':''):z.errors.map(e=>e.code).join()+(z.html?'+html':'')};
    out.mix=[];for(const [c,n] of [['M2','Mixer 2'],['M5',''],['M1','Mixer 3'],['M1','아무 이름'],['M10','Mixer 10'],['MX3','Mixer 3'],['','Mixer 1'],['m1','Mixer 1'],['constructor','Mixer 1'],['M12 <1>','']])out.mix.push(await mx(c,n));
    /* 프레스 완제품 */
    const many=[{productCode:'F2',productName:'Sealant 20kg, white / grey'},{productCode:'F3',productName:'Sealant <Drum> & Lid'},{productCode:'F4',productName:'긴 이름 '.repeat(40)+'끝'},{productCode:'',productName:'이름만'},{productCode:'F5',productName:''}];
    r=await RV([C('p',{pressProducts:PP})]);{const [f,k]=cut(r.html);out.pf={h1:f.includes('<h1>Bulk C</h1>'),front:f.includes('Finished One'),n:cnt(r.html,'Finished One'),inPress:/압송_충진[\s\S]*?class="pfg"[\s\S]*?Finished One[\s\S]*?여과망을 확인/.test(k)}}
    r=await RV([C('p',{pressProducts:many})]);out.pfMany=many.every(x=>[x.productName,x.productCode].every(t=>!t||r.html.includes(esc(t))))&&cnt(r.html,'<p><b>')===5;
    r=await RV([C('p',{targets:PP})]);out.pfNone=[r.ok,/class="pfg|Finished One|프레스 완제품/.test(r.html),r.warnings.length];
    r=await RV([C('p',{productCode:'F9',productName:'Finished Nine',pressProducts:[{productCode:'F9',productName:'Finished Nine'}]})]);{const [f,k]=cut(r.html);out.pfSelf=f.includes('<h1>Finished Nine</h1>')&&/class="pfg"[\s\S]*Finished Nine/.test(k)}
    r=await RV([B('p',{pressProducts:PP})]);{const [f,k]=cut(r.html);out.pfAlone=!f.includes('Finished One')&&/class="pfg alone"[\s\S]*Finished One[\s\S]*포장 · 취출 기록/.test(k)}
    r=await RV([X('p',{pressProducts:many,shift:'NIGHT',mixerCode:'M2',mixerName:'Mixer 2'})]);{const q=r.html.split('<div class="pg">').slice(1);const st=q.map(x=>(x.match(/<div class="side">([\s\S]*?)<\/div>/)||[])[1]||'');out.xl={pages:q.length,strips:st.every(t=>['배치번호 Tp','라벨 LOT Lp','야간','2026-11-24','믹서 M2'].every(k=>t.includes(k))&&!t.includes('· LOT ')),press:[q[0].includes('class="pfg'),cnt(q[q.length-1],'<p><b>')],q:/원료A300/.test(txt(r.html))&&/원료B200/.test(txt(r.html)),cells:/>M2<[\s\S]*/.test(q[0])&&q[0].includes('>2026-11-24<')}}
    /* 레시피 버전 · 작업지시 */
    r=await RV([B('v')],{v:'개정B'});out.ver=r.html.includes('>550 kg<');
    const ex={id:tsOid('w'),tsId:'w',status:'open',date:'2020-01-01',shift:'야간',mixer:'M5',fam:'Bulk',prod:'B1',prodName:'Bulk A',type:'기본',ratio:1.5,batches:2,lotUnit:'batch',lots:['Tw'],note:'현장 메모',fcode:'F_X',fname:'작업지시 판매제품',subs:[],rcBase:false,createdAt:'x'};
    DB.orders[ex.id]=ex;DB.batches.tb={id:'tb',orderId:ex.id,seq:1,state:'done',mixer:'M4',vessel:'V7'};
    r=await BS_PRINT.render([B('w')]);out.wo={ok:r.ok,ratio:r.html.includes('>750 kg<'),memo:r.html.includes('현장 메모'),sale:r.html.includes('작업지시 판매제품'),mixer:(r.html.match(/<i>믹서<\/i><b>([^<]*)/)||[])[1],date:r.html.includes('2020-01-01'),
      same:r.html.includes(psheetHtml({...ex,fcode:'',fname:'',date:'2026-11-24',shift:'미지정',mixer:'M1',mesMixer:'M1',label:{lots:[{lot:'Lw'}]}},1,2,'Tw'))};
    ex.status='draft';out.draft=codes(await BS_PRINT.render([B('w')]));ex.status='open';
    /* 같은 제품 코드가 여러 제품군에 있음 */
    {const D=(a,o)=>B(a,{productCode:'D1',productName:'Bulk D',activeCount:1,...o}),go=(rec,row)=>BS_PRINT.render([row||D('d')],{review:rec?{recipe:{d:rec}}:{}}),kg=q=>q.ok?(q.html.match(/>(\d+) kg</)||[])[1]:q.review.map(x=>x.code).join();const F=out.fam={};
      F.none=kg(await go());F.typeOnly=kg(await go({type:'기본',ok:true}));F.a=kg(await go({fam:'DUP',type:'기본',ok:true}));F.b=kg(await go({fam:'DUP 전용',type:'기본',ok:true}));F.bad=kg(await go({fam:'없는 제품군',type:'기본',ok:true}));F.cross=kg(await go({fam:'DUP',type:'개정B',ok:true}));
      const w={...ex,id:tsOid('d'),tsId:'d',prod:'D1',prodName:'Bulk D',fam:'DUP 전용',type:'기본',ratio:1,lots:['Td'],batches:1,status:'open'};DB.orders[w.id]=w;F.order=kg(await go());w.fam='DUP 옛이름';F.alias=kg(await go());w.fam='삭제된 제품군';F.gone=kg(await go());w.fam='DUP 전용';w.type='삭제된 버전';F.goneType=kg(await go());w.type='기본';w.status='draft';F.draft=kg(await go());F.draftOk=kg(await go({fam:'DUP 전용',type:'기본',ok:true}));F.draftOther=kg(await go({fam:'DUP',type:'기본',ok:true}));delete DB.orders[w.id];
      const M=DB.master.typeoff;DB.master.typeoff={list:{'DUP|기본':1}};F.off=kg(await go({type:'기본',ok:true}));F.allOff=(await go(null,D('d',{productCode:'D2',productName:'Bulk E'}))).errors.map(e=>e.code).join();if(M)DB.master.typeoff=M;else delete DB.master.typeoff}
    /* 기존 출력: 파일 받기 · 판매 제품 · 출력 표시 그대로 */
    printSheets([ex]);const sv=document.querySelector('#pvOv [data-pv="save"]');out.legacy=[!!sv&&!sv.disabled,PV.doc.includes('작업지시 판매제품'),PV.ids.length,!document.getElementById('pvMesSt')];document.getElementById('pvOv').remove();PV=null;delete DB.orders[ex.id];delete DB.batches.tb;
    /* 재확인 답 판정 */
    const rd=[{assignmentId:'a',slotNumber:1,basicLot:'T',labelLot:'L'},{assignmentId:'a',slotNumber:2,basicLot:'T2',labelLot:'L2'}],ok=rd.map(x=>({...x,valid:true,status:'OK',reason:''}));const j=f=>{const q=bspRevalidate(rd,f(ok.map(x=>({...x}))));return q.ok+':'+q.invalid.map(x=>x.code).join('+')};
    out.judge=[j(a=>a),j(a=>a.reverse()),j(a=>a.slice(1)),j(a=>{delete a[0].labelLot;return a}),j(a=>{a[0].labelLot='';return a}),j(a=>{a[0].basicLot=null;return a}),j(a=>{a[1].labelLot='X';return a}),j(a=>{a[0].status='CHANGED';return a}),j(a=>{a[0].valid='true';return a}),j(()=>null),j(()=>[])];
    out.noFn=await (async()=>{const st=[];await BS_PRINT.preview([B('n')],{onStage:x=>st.push(x.stage),review:{recipe:{n:{type:'기본',ok:true}}}});await pvAct('print');await pvAct('save');await pvAct('close');return st.join()})();
    out.writes=[writes,snap()===before];out.origins=BSP_MES_ORIGINS.join();return out});
  await p.evaluate(()=>{const r={assignmentId:'u',slotNumber:1,status:'ISSUED',basicLot:'TU',labelLot:'LU',productionDate:'2026-11-24',shift:null,mixerCode:'M1',mixerName:'Mixer 1',productCode:'D1',productName:'Bulk D',position:1,activeCount:1,pressProducts:[]};BS_PRINT.preview([r],{})});await p.waitForSelector('#bspOv');if(SHOT)await p.screenshot({path:SHOT+'/4_family.png'});
  const U=[await p.isDisabled('[data-bspv]'),await p.isDisabled('[data-bspgo]')];await p.selectOption('[data-bspf]','DUP 전용');U.push(await p.isDisabled('[data-bspgo]'));await p.check('[data-bspv]');U.push(await p.isDisabled('[data-bspgo]'));await p.selectOption('[data-bspf]','DUP');U.push(await p.isChecked('[data-bspv]'),await p.isDisabled('[data-bspgo]'));await p.selectOption('[data-bspf]','DUP 전용');await p.selectOption('[data-bspt]','개정B');await p.check('[data-bspv]');await p.click('[data-bspgo]');await p.waitForSelector('#pvOv');U.push(await p.evaluate(()=>PV.doc.includes('>850 kg<')));await p.evaluate(()=>{document.getElementById('pvOv').remove();PV=null});
  check('화면: 제품군을 고르기 전에는 확인 칸 · 미리보기 잠김 · 제품군을 바꾸면 확인 해제',U.join()==='true,true,true,false,false,true,true',U);
  check('레시피 확인 전에는 문서 없음 (RECIPE_VERIFY)',!R.unver.ok&&!R.unver.html&&R.unver.codes.join()==='RECIPE_VERIFY',R.unver);
  check('여러 배정 · 표준/엑셀 섞어도 MES 순서 그대로 · 2번 배치만도 가능',R.multi.ok&&R.multi.n===4&&R.multi.order==='Ta,Ta2,Tx,Tc'&&R.multi.dom.every((v,i,a)=>v>0&&(!i||v>a[i-1]))&&R.second,R.multi);
  check('중복 한 장 · CONFLICT · MIXED_PRODUCT',R.dup.join()==='1,duplicate'&&R.conflict.join()==='1,CONFLICT'&&R.mixed==='MIXED_PRODUCT',[R.dup,R.conflict,R.mixed]);
  check('빠졌거나 형식이 틀린 값 34가지 → INVALID_ROW + 필드 이름 (날짜 · 순번 대신 채우지 않음)',!Object.keys(R.bad).length&&R.mixNone==='INVALID_ROW:mixer'&&R.idBad.every(x=>x.startsWith('INVALID_ROW')),[R.bad,R.mixNone,R.idBad]);
  check('미발행 → NOT_ISSUED · 제품은 코드로만 (이름만 같으면 PRODUCT_NAME_MATCH · 둘 다 없으면 UNKNOWN_PRODUCT · 확인으로 넘길 수 없음)',R.unissued.startsWith('NOT_ISSUED')&&R.unknown.startsWith('PRODUCT_NAME_MATCH')&&R.unknown2.startsWith('UNKNOWN_PRODUCT'),[R.unissued,R.unknown,R.unknown2]);
  check('라벨 LOT 받은 그대로 ({ 포함 · 표준 뒷면 1 + 엑셀 2쪽) · HTML로 해석 안 함',R.label.join()==='3,false',R.label);
  check('믹서: 연결표의 코드만 · 이름은 연결로 안 봄 · 연결 안 된 믹서는 확인해도 출력 불가 · 코드와 이름이 다르면 코드 기준 + 알림',R.mix.join('|')==='M2|M5|M1!|M1|'+Array(6).fill('MIXER_UNMAPPED').join('|'),R.mix);
  check('프레스 완제품: 앞면은 배합 품목만 · 프레스 칸 안에 한 번',R.pf.h1&&!R.pf.front&&R.pf.n===1&&R.pf.inPress,R.pf);
  check('여러 개 · 쉼표/슬래시/긴 이름 → 하나도 빠지거나 잘리지 않음',R.pfMany);
  check('빈 목록 → 칸 숨김 · 경고 없음 · targets로 대신하지 않음',R.pfNone.join()==='true,false,0',R.pfNone);
  check('생산 품목 자체가 완제품이면 앞면 제목과 프레스 칸 양쪽 · 프레스 공정 없는 레시피는 취출 기록 위',R.pfSelf&&R.pfAlone);
  check('엑셀 양식: 모든 쪽 옆줄에 배치번호 · 라벨 LOT · 근무조 · 날짜 · 믹서, 완제품은 마지막 쪽에 모두, 표준량 그대로',R.xl.pages===2&&R.xl.strips&&R.xl.press.join()==='false,5'&&R.xl.q&&R.xl.cells,R.xl);
  check('레시피 버전에 맞는 Batch Size',R.ver);
  check('확정 작업지시: 레시피 설정만 사용 · 판매 제품/기록된 믹서/날짜는 안 씀 · 그 밖은 기존 시트와 동일',R.wo.ok&&R.wo.ratio&&R.wo.memo&&!R.wo.sale&&R.wo.mixer==='M1'&&!R.wo.date&&R.wo.same&&R.draft.join()==='RECIPE_VERIFY',[R.wo,R.draft]);
  check('같은 제품 코드가 제품군 2곳: 고르지 않으면 못 만듦 · 고른 제품군의 레시피 · 확정 작업지시는 그 제품군 (옛이름 포함)',JSON.stringify(R.fam)===JSON.stringify({none:'RECIPE_VERIFY',typeOnly:'RECIPE_VERIFY',a:'500',b:'800',bad:'RECIPE_VERIFY',cross:'RECIPE_VERIFY',order:'800',alias:'800',gone:'RECIPE_VERIFY',goneType:'RECIPE_VERIFY',draft:'RECIPE_VERIFY',draftOk:'800',draftOther:'500',off:'800',allOff:'UNKNOWN_PRODUCT'}),R.fam);
  check('MES가 아닌 기존 출력: 파일 받기 · 판매 제품 · 출력 표시 그대로',R.legacy.join()==='true,true,1,true',R.legacy);
  check('재확인 답 판정: 전부 유효할 때만 (순서 무관) · 빠짐/빈 값/다른 값/모순 → 막음',R.judge.join('|')==='true:|true:|false:NO_ANSWER|false:LABEL_LOT_CHANGED|false:LABEL_LOT_CHANGED|false:BATCH_NO_CHANGED|false:LABEL_LOT_CHANGED|false:NO_ANSWER|false:OK|false:NO_ANSWER+NO_ANSWER|false:NO_ANSWER+NO_ANSWER',R.judge);
  check('재확인 통로가 없으면 인쇄 못 함 · 파일 받기 막힘',R.noFn==='print-blocked,preview-closed',R.noFn);
  check('DB 쓰기 0 · 자료 그대로',R.writes.join()==='0,true',R.writes);
  /* 저장소 파일에는 허용 주소가 비어 있음 */
  check('저장소의 배치시트 파일: 허용 MES 주소 비어 있음 → 지금은 어떤 요청도 안 받음',/const BSP_MES_ORIGINS=\[\];/.test(fs.readFileSync(__dirname+'/../../batch/index.html','utf8')));
  /* ── 2. 가짜 LOT 관리 ↔ 배치시트 (서로 다른 주소) ── */
  const h=await ctx.newPage();await h.goto(MES+'/');const L=()=>h.evaluate(()=>window.__log),stages=async()=>(await L()).filter(x=>x.type==='bs-print-result').map(x=>x.stage),msg=()=>h.textContent('#msg');
  const pick=ids=>h.evaluate(ids=>{document.querySelectorAll('#rows input').forEach(x=>{x.checked=ids.includes(keyOf(DATA[+x.dataset.i]).replace('MJOB-EXAMPLE-',''))});cnt();window.__log=[]},ids);
  const until=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await wait(100)}return false};
  const open=async(ids,btn='#go')=>{if(ids)await pick(ids);const [w]=await Promise.all([ctx.waitForEvent('page'),h.click(btn)]);return w};
  const confirm=async w=>{await w.waitForSelector('#bspOv');await w.evaluate(()=>{for(let i=0;i<30;i++){const x=document.querySelector('#bspOv input[type=checkbox]:not(:checked)');if(!x)break;x.click()}});await w.click('[data-bspgo]');await w.waitForSelector('#pvOv');await wait(500);
    await w.evaluate(()=>{window.__prints=0;document.getElementById('pvFrame').contentWindow.print=()=>{window.__prints++}})};
  const prints=w=>w.evaluate(()=>window.__prints),st=w=>w.textContent('#pvMesSt');
  let w=await open(['1#2','2#1','3#1','5#1']);await w.waitForSelector('#bspOv');if(SHOT)await w.screenshot({path:SHOT+'/1_review.png'});
  let l=await L();const keys=x=>Object.keys(x).sort().join();const sent=l.find(x=>x.type==='bs-print');
  check('순서: ready(버전만) → bs-print(사양 필드만 · options 없음) → review-required',l[0].type==='bs-print-ready'&&keys(l[0])==='dir,type,version'&&keys(sent)==='dir,requestId,rows,type,version'&&sent.rows.every(r=>keys(r)==='activeCount,assignmentId,basicLot,labelLot,mixerCode,mixerName,position,pressProducts,productCode,productName,productionDate,shift,slotNumber,status')&&l[2].stage==='review-required',l);
  {const f=require('os').tmpdir()+'/bspr_'+process.pid+'.pdf';await w.pdf({path:f});const t=require('child_process').execFileSync('pdftotext',[f,'-']).toString();fs.unlinkSync(f);check('출력 확인 화면도 브라우저 인쇄로는 안내문만',!/T26115002/.test(t)&&/인쇄되지 않았습니다/.test(t),t)}
  await confirm(w);await until(async()=>(await stages()).includes('preview-generated'));l=await L();const gen=l.find(x=>x.stage==='preview-generated');
  check('미리보기 알림: rendered = 화면 순서 · 네 필드만 · 모든 메시지 버전 5 · 시트 문서는 보내지 않음',gen.rendered.map(x=>x.basicLot).join()==='T26115002,T26115003,T26115005,T26115009'&&keys(gen.rendered[0])==='assignmentId,basicLot,labelLot,slotNumber'&&l.every(x=>x.version===5)&&!JSON.stringify(l).includes('<html'),gen);
  if(SHOT)await w.screenshot({path:SHOT+'/2_preview.png'});
  const clip=await w.evaluate(()=>{const d=document.getElementById('pvFrame').contentDocument;return [...d.querySelectorAll('.pfg')].map(x=>{const pg=x.closest('.pg').getBoundingClientRect(),r=x.getBoundingClientRect();return r.bottom<=pg.bottom+1&&r.right<=pg.right+1&&[...x.querySelectorAll('p')].every(q=>q.scrollWidth<=q.clientWidth+1)})});
  check('실제 화면에서 프레스 완제품이 쪽 밖으로 잘리지 않음 (긴 이름 포함 · 3장)',clip.length===3&&clip.every(Boolean),clip);
  check('파일로 받기 버튼 막힘',await w.evaluate(()=>[...document.querySelectorAll('#pvOv .pvbar button')].some(x=>/HTML 파일/.test(x.textContent)&&x.disabled&&!x.dataset.pv)));
  /* 버튼 밖 인쇄: 실제 PDF로 확인 (pdftotext 필요) */
  {const pdf=async pg=>{const f=require('os').tmpdir()+'/bsp_'+process.pid+'.pdf';await pg.pdf({path:f});const t=require('child_process').execFileSync('pdftotext',['-layout',f,'-']).toString();fs.unlinkSync(f);return {lot:/T26115002/.test(t),note:/인쇄되지 않았습니다/.test(t),pages:t.split('\f').length-1}};
    const G={};G.top=await pdf(w);const doc=await w.evaluate(()=>document.getElementById('pvFrame').srcdoc);const f=await ctx.newPage();await f.setContent(doc);G.frame=await pdf(f);
    /* 확인을 통과한 인쇄: bspPrintOnce 안에서 beforeprint가 나면 시트, 끝나면 다시 숨김 */
    const seq=await w.evaluate(()=>{const W=document.getElementById('pvFrame').contentWindow,R=W.document.documentElement,old=W.print,has=()=>R.classList.contains('bspgo'),fire=n=>W.dispatchEvent(new W.Event(n)),q=[];const t=(fn,after)=>{W.print=fn;bspPrintOnce(W);after&&after()};
      fire('beforeprint');q.push(has());
      t(()=>{fire('beforeprint');q.push(has());fire('afterprint')});q.push(has());fire('beforeprint');q.push(has());
      t(()=>{fire('beforeprint')},()=>{q.push(has());fire('afterprint');q.push(has());fire('beforeprint');q.push(has())});
      t(()=>{fire('beforeprint')},()=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:'p',ctrlKey:true}));q.push(has());fire('beforeprint');q.push(has())});
      t(()=>{},()=>{fire('beforeprint');q.push(has())});W.print=old;return q.map(Number).join('')});
    await f.evaluate(()=>document.documentElement.classList.add('bspgo'));G.ok=await pdf(f);await f.close();
    check('버튼 밖 인쇄(창 · 시트 프레임) → PDF에 시트 없이 안내문만 / 확인된 인쇄 → 4장 8쪽',!G.top.lot&&G.top.note&&!G.frame.lot&&G.frame.note&&G.ok.lot&&!G.ok.note&&G.ok.pages>=8,G);
    check('시트는 확인된 인쇄 한 번 동안만 보임 (끝난 뒤 · 다음 키 입력 · 인쇄가 안 열린 경우 다시 숨김)',seq==='0100100000',seq)}
  await h.selectOption('#fault','slow');await w.evaluate(()=>{const x=document.querySelector('[data-pv="print"]');x.click();x.click()});await wait(300);const dis=await w.isDisabled('[data-pv="print"]');await until(async()=>(await stages()).includes('print-dialog-closed'));
  check('인쇄 두 번 눌러도 재확인 1번 · 인쇄 창 1번 · 기다리는 동안 버튼 잠김',dis&&await prints(w)===1&&(await L()).filter(x=>x.type==='bs-print-revalidate').length===1&&(await stages()).slice(-3).join()==='lot-revalidated,print-dialog-opened,print-dialog-closed',await stages());
  await h.selectOption('#fault','');await w.click('[data-pv="print"]');await until(async()=>await prints(w)===2);const rid=(await L()).filter(x=>x.type==='bs-print-revalidate').map(x=>x.revalidateId);check('다시 누르면 새 revalidateId로 다시 확인',await prints(w)===2&&new Set(rid).size===2);
  await w.click('[data-pv="close"]');await until(async()=>(await stages()).includes('preview-closed'));await w.close();
  /* 변경 하나씩 */
  w=await open(['3#1','5#1']);await confirm(w);const blk={};
  for(const c of ['labelLot','productionDate','shift','mixer','position','pressName','_product','void','_target','_review','_closed','_cancelled','pressOrder']){await h.click('#reset');await h.evaluate(()=>{window.__log=[]});await h.selectOption('#chg',c);await h.click('#apply');const n=await prints(w);await w.click('[data-pv="print"]');await until(async()=>(await stages()).some(s=>/print-blocked|print-dialog-closed/.test(s)));const q=(await L()).find(x=>x.stage==='print-blocked');blk[c]=(q?q.revalidation.invalid.map(x=>x.basicLot+' '+x.code+(x.fields?':'+x.fields.join('+'):'')).join('|'):'printed')+' '+((await prints(w))-n);if(c==='pressName'&&SHOT)await w.screenshot({path:SHOT+'/3_blocked.png'})}
  const T='T26115005 ',exp={labelLot:T+'CHANGED:labelLot 0',productionDate:T+'CHANGED:productionDate 0',shift:T+'CHANGED:shift 0',mixer:T+'CHANGED:mixerCode+mixerName 0',position:T+'CHANGED:activeCount 0',pressName:T+'CHANGED:pressProducts 0',_product:T+'PRODUCT_CHANGED 0',void:T+'VOIDED 0',_target:T+'TARGET_UNAVAILABLE 0',_review:T+'REVIEW_REQUIRED 0',_closed:T+'JOB_CLOSED 0',_cancelled:T+'JOB_CANCELLED 0',pressOrder:'printed 1'};
  check('미리보기 뒤 MES 변경 12가지 → 각각 제 코드 · 필드 이름으로 막힘 / 완제품 순서만 바뀌면 인쇄',JSON.stringify(blk)===JSON.stringify(exp),blk);
  const add={};for(const [c,f] of [['_item','r._item=1'],['_machine','r._machine=1'],['_press','r._press=1'],['route',"r.pressProducts=[...r.pressProducts,P('F8','경로 저장된 완제품')]"]]){await h.click('#reset');await h.evaluate(f=>{window.__log=[];const r=DATA.find(x=>x.basicLot==='T26115005');eval(f)},f);const n=await prints(w);await w.click('[data-pv="print"]');await until(async()=>(await stages()).some(s=>/print-blocked|print-dialog-closed/.test(s)));const q=(await L()).find(x=>x.stage==='print-blocked');add[c]=(q?q.revalidation.invalid.map(x=>x.code+(x.fields?':'+x.fields.join('+'):'')).join('|'):'printed')+' '+((await prints(w))-n)}
  check('개정 사양: 품목 · 믹서 · 프레스 완제품 확인 불가와 경로 저장으로 생긴 완제품 → 막힘',JSON.stringify(add)===JSON.stringify({_item:'PRODUCT_UNVERIFIED 0',_machine:'MIXER_UNVERIFIED 0',_press:'PRESS_PRODUCT_UNAVAILABLE 0',route:'CHANGED:pressProducts 0'}),add);
  await h.click('#reset');
  /* 답 이상 */
  const flt={};for(const f of ['nolabel','part','SESSION_EXPIRED','UNAVAILABLE']){await h.evaluate(()=>{window.__log=[]});await h.selectOption('#fault',f);const n=await prints(w);await w.click('[data-pv="print"]');await until(async()=>(await stages()).includes('print-blocked'));const q=(await L()).find(x=>x.stage==='print-blocked');flt[f]=q.revalidation.invalid.map(x=>x.code).join('+')+' '+((await prints(w))-n)}
  check('라벨 LOT 없는 valid · 일부만 답 · 로그인 만료 · 자료 못 읽음 → 막힘',JSON.stringify(flt)===JSON.stringify({nolabel:'LABEL_LOT_CHANGED+LABEL_LOT_CHANGED 0',part:'NO_ANSWER 0',SESSION_EXPIRED:'SESSION_EXPIRED+SESSION_EXPIRED 0',UNAVAILABLE:'UNAVAILABLE+UNAVAILABLE 0'}),flt);
  const tmo={};for(const f of ['late','ver','rid']){await h.evaluate(()=>{window.__log=[]});await h.selectOption('#fault',f);const n=await prints(w),t=Date.now();await w.click('[data-pv="print"]');await until(async()=>(await stages()).includes('print-blocked'),26000);const sec=(Date.now()-t)/1000;if(f==='late')await wait(2500);const q=(await L()).find(x=>x.stage==='print-blocked');tmo[f]=[q&&q.revalidation.invalid[0].code,sec>19.5&&sec<22,(await prints(w))-n]}
  check('20초 안에 맞는 답 없음 (늦은 답 · 버전 4 답 · 다른 requestId) → REVALIDATE_TIMEOUT · 늦은 답이 와도 인쇄 안 함',Object.values(tmo).every(x=>x.join()==='REVALIDATE_TIMEOUT,true,0'),tmo);
  /* 확인 중 닫기 */
  await h.selectOption('#fault','slow');await h.evaluate(()=>{window.__log=[]});const n0=await prints(w);await w.click('[data-pv="print"]');await w.click('[data-pv="close"]');await wait(3800);check('확인 중 미리보기를 닫으면 답을 버림 (인쇄 없음)',await prints(w)===n0&&(await stages()).join()==='preview-closed',await stages());await w.close();await h.selectOption('#fault','');
  /* 제외된 배치 변경 */
  w=await open(['1#1','10#1']);await confirm(w);l=await L();const er=l.find(x=>x.stage==='preview-generated').errors;await h.evaluate(()=>{DATA.find(r=>r.assignmentId==='MJOB-EXAMPLE-10').labelLot='ZZ'});await w.click('[data-pv="print"]');await until(async()=>(await stages()).includes('print-dialog-closed'));
  check('배치시트가 뺀 배치는 errors로 알림 · 그 배치가 바뀌어도 나머지는 인쇄',er.length===1&&er[0].code==='UNKNOWN_PRODUCT'&&er[0].basicLot==='T26115018'&&await prints(w)===1,er);
  /* 두 번째 bs-print · 남의 창 · 자기 자신 */
  const inj=async(pg,body)=>pg.evaluate(body);const before=(await L()).length;
  await w.evaluate(()=>{window.postMessage({type:'bs-print',version:5,requestId:'self',rows:[]},'*')});
  await h.evaluate(()=>{const W=[...WINS.keys()].pop();W.postMessage({type:'bs-print',version:5,requestId:'second',rows:[]},BATCH_SHEET_ORIGIN)});await wait(500);
  check('창 하나에 요청 하나 · 자기 창 메시지 무시 (답도 없음)',(await L()).length===before);
  /* MES 탭 닫힘 */
  const h2=await ctx.newPage();await h2.goto(MES+'/');const [w2]=await Promise.all([ctx.waitForEvent('page'),h2.click('#go')]);await confirm(w2);await h2.close();await w2.click('[data-pv="print"]');await wait(800);check('MES 탭이 닫혔으면 인쇄 안 함',await prints(w2)===0&&/인쇄 중지/.test(await st(w2)),await st(w2));await w2.close();await w.close();
  /* MES 쪽 거절 */
  await pick(['1#1','8#1','9#1']);const n1=ctx.pages().length;await h.click('#go');await wait(400);const t1=await msg();const none=!(await L()).length&&ctx.pages().length===n1;const lbl=await h.textContent('#rest');w=await open(null,'#rest');await w.waitForSelector('#bspOv');l=await L();
  check('MES 거절: 이유 표시 · 아무것도 안 보냄 → 「나머지 1개 출력」을 눌러야 나머지만 보냄',none&&/REVIEW_REQUIRED/.test(t1)&&/JOB_CLOSED/.test(t1)&&/나머지 1개 출력/.test(lbl)&&l.find(x=>x.type==='bs-print').rows.length===1,[t1,lbl]);await w.click('[data-bspcancel]');await until(async()=>(await stages()).includes('cancelled'));check('확인 화면 취소 → cancelled',(await stages()).includes('cancelled'));await w.close();
  /* 여는 동안 바뀜 (최신 자료로 다시 검사) */
  w=await open(['1#1','1#2']);await h.evaluate(()=>{DATA[0]._review=1});await until(async()=>w.isClosed());check('창이 열리는 동안 바뀐 배치 → 창을 닫고 보내지 않음',w.isClosed()&&!(await L()).some(x=>x.type==='bs-print')&&/REVIEW_REQUIRED/.test(await msg()));await h.click('#reset');
  /* 가짜 버전 · 주소 */
  const fake=async(html,o)=>{const c=await b.newContext();await c.route(BS+'/batch/**',r=>r.fulfill({contentType:'text/html',body:html}));const q=await c.newPage();await q.goto(MES+'/');await Promise.all([c.waitForEvent('page'),q.click('#go')]);await wait(700);const r=await q.evaluate(()=>({log:window.__log,msg:document.getElementById('msg').textContent}));await c.close();return r};
  const v4=await fake('<script>opener.postMessage({type:"bs-print-ready",version:4},"*")</script>'),v0=await fake('<script>opener.postMessage({type:"bs-print-ready"},"*")</script>');
  check('배치시트가 버전 4 · 버전 없음을 알리면 MES는 아무것도 안 보냄',[v4,v0].every(x=>!x.log.some(m=>m.type==='bs-print')&&/버전이 다릅니다/.test(x.msg)),[v4,v0]);
  const opener=async(origin,m,q='')=>{const c=await b.newContext();const o=await c.newPage();await o.route(origin+'/opener',r=>r.fulfill({contentType:'text/html',body:'<script>window.got=[];addEventListener("message",e=>got.push(e.data));function go(u){window.W=open(u)}</script>'}));await o.goto(origin+'/opener');const [x]=await Promise.all([c.waitForEvent('page'),o.evaluate(u=>{go(u)},BS+'/batch/?bsprint=1'+q)]);
    if(!q)await x.waitForFunction(()=>window.__SYN);if(q)await x.waitForFunction(()=>document.readyState==='complete');await wait(q?300:500);await o.evaluate(([m,t])=>W.postMessage(m,t),[m,BS]);await wait(500);const got=await o.evaluate(()=>got);const ov=await x.evaluate(()=>!!document.getElementById('bspOv'));await c.close();return {got,ov}};
  const row={assignmentId:'z',slotNumber:1,status:'ISSUED',basicLot:'T1',labelLot:'L1',productionDate:'2026-11-24',shift:null,mixerCode:'M1',mixerName:'Mixer 1',productCode:'B1',productName:'Bulk A',position:1,activeCount:1,pressProducts:[]};const M={type:'bs-print',version:5,requestId:'q',rows:[row]};
  const okk=await opener(MES,M),bad4=await opener(MES,{...M,version:4}),badN=await opener(MES,{type:'bs-print',requestId:'q',rows:[row]}),evil=await opener('http://127.0.0.1:8768',M),selfO=await opener(BS,M),early=await opener(MES,M,'&slow=4000'),norid=await opener(MES,{...M,requestId:undefined});
  const res=x=>x.got.filter(m=>m.type==='bs-print-result').map(m=>m.stage+':'+m.errors.map(e=>e.code).join()+':'+m.version).join();
  check('허용 주소 · 버전 5 → 받음 / 버전 4 · 버전 없음 → rejected VERSION_MISMATCH',res(okk)==='review-required::5'&&okk.ov&&res(bad4)==='rejected:VERSION_MISMATCH:5'&&res(badN)==='rejected:VERSION_MISMATCH:5'&&!bad4.ov,[res(okk),res(bad4),res(badN)]);
  check('목록에 없는 주소 · 배치시트 자신의 주소 · requestId 없음 → 답 없이 무시',[evil,selfO,norid].every(x=>res(x)===''&&!x.ov),[evil,selfO].map(res));
  check('준비 전 요청 → NOT_READY',res(early)==='rejected:NOT_READY:5',early.got);
  const opt=await opener(MES,{...M,options:{mode:'html',revalidate:false,review:{recipe:{z:{type:'기본',ok:true}}}}});check('options(html · 재확인 끄기 · 작업자 확인 대신)는 무시',res(opt)==='review-required::5'&&!opt.got.some(m=>m.html),res(opt));
  /* 로그인이 60초 넘게 걸려도 준비 신호가 옴 */
  const sl=await (async()=>{const c=await b.newContext();const o=await c.newPage();await o.route(MES+'/opener',r=>r.fulfill({contentType:'text/html',body:'<script>window.got=[];addEventListener("message",e=>got.push(e.data));function go(u){window.W=open(u)}</script>'}));await o.goto(MES+'/opener');await o.evaluate(u=>{go(u)},BS+'/batch/?bsprint=1&slow=64000');const t=Date.now();let g=[];while(Date.now()-t<75000&&!g.length){await wait(500);g=await o.evaluate(()=>got)}const sec=(Date.now()-t)/1000;await c.close();return [g[0]&&g[0].type,sec>62]})();check('자료 준비가 60초를 넘어도 ready를 보냄 (64초)',sl.join()==='bs-print-ready,true',sl);
  check('바깥 인터넷 요청 0 (공유 저장소 · 실제 MES 연결 없음)',!ext.length,ext.slice(0,3));check('화면 오류 없음',!errs.length,errs);
  console.log(`${results.filter(x=>x.ok).length}/${results.length} 통과`);await b.close();process.exit(results.every(x=>x.ok)?0:1)})().catch(e=>{console.error(e);process.exit(2)});
