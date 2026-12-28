// 단위 시험: node test/logic.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const src=html.split('/*LOGIC-START*/')[1].split('/*LOGIC-END*/')[0];
const ctx={};vm.createContext(ctx);vm.runInContext(src+';this.L=ClockLogic;',ctx);const L=ctx.L;
let pass=0,fail=0;function ok(c,m){if(c)pass++;else{fail++;console.log('FAIL',m);}}
// 각도: 전 경우 (12시간 x 60분)
for(let h=1;h<=12;h++)for(let m=0;m<60;m++){
  ok(L.minuteAngle(m)===m*6,'minAng '+h+':'+m);
  ok(Math.abs(L.hourAngle(h,m)-(((h%12)*30)+m*0.5))<1e-9,'hourAng '+h+':'+m);
  // 각도→시각 왕복
  ok(L.minuteFromAngle(L.minuteAngle(m),1)===m,'minRT '+m);
  ok(L.hourFromAngle(L.hourAngle(h,m),m)===h,'hourRT '+h+':'+m);
  ok(L.digital(h,m)===h+':'+(m<10?'0':'')+m,'digital');
}
ok(L.norm12(0)===12&&L.norm12(13)===1&&L.norm12(24)===12&&L.norm12(-1)===11,'norm12');
ok(L.minuteFromAngle(359,5)===0&&L.minuteFromAngle(2,5)===0&&L.minuteFromAngle(4,5)===0&&L.minuteFromAngle(5,5)===0,'snap5');
ok(L.minuteFromAngle(100,5)===15,'snap5b');
// 한글시각
ok(L.hangul(3,0)==='세시','h3');ok(L.hangul(1,5)==='한시 오분','h1:05');ok(L.hangul(2,10)==='두시 십분','2:10');
ok(L.hangul(1,35)==='한시 삼십오분','1:35');ok(L.hangul(12,1)==='열두시 일분','12:01');ok(L.hangul(11,59)==='열한시 오십구분','11:59');
ok(L.hangul(10,20)==='열시 이십분','10:20');ok(L.hangul(4,11)==='네시 십일분','4:11');ok(L.hangul(8,30)==='여덟시 삼십분','8:30');
for(let m=1;m<60;m++)ok(/분$/.test(L.hangul(5,m)),'han m '+m);
ok(L.say(3,0)==='3시'&&L.say(3,30)==='3시 30분'&&L.say(12,5)==='12시 5분','say');
// 몇 시 몇 분 전
ok(L.sayBefore(7,55)==='8시 5분 전','before 7:55');ok(L.sayBefore(12,50)==='1시 10분 전','before 12:50');ok(L.sayBefore(11,35)==='12시 25분 전','before 11:35');ok(L.sayBefore(12,55)==='1시 5분 전','before 12:55');
// 풀
for(const lv of L.LEVELS)for(let u=2;u<=6;u++){const p=L.minutesPool(lv,u);ok(p.length>0&&p.every(m=>m>=0&&m<60),'pool '+lv+u);}
ok(L.minutesPool('easy',2).join()==='0','easy2 정각');ok(L.minutesPool('normal',3).join()==='0,10,20,30,40,50','normal3 10분');
ok(L.minutesPool('hard',3).length===60,'hard3 1분');
// 문제 생성 전 경우: 수준 3 x 차시 6 x 시드 200
let nq=0;
for(const lv of L.LEVELS)for(let u=1;u<=6;u++)for(let seed=1;seed<=200;seed++){
  const round=L.makeRound(u,lv,seed);ok(round.length===(u===5?3:5),'len '+lv+u);
  const seenT={};
  round.forEach((q,qi)=>{nq++;
    if(q.type==='read'||q.type==='readBefore'||q.type==='pickClock'){
      ok(q.options.length===(q.type==='pickClock'?3:L.optCount(lv)),'optlen '+lv+u+q.type+' '+q.options.length);
      const ids=q.options.map(o=>o.id);ok(new Set(ids).size===ids.length,'dup opts '+lv+u);
      ok(ids.includes(q.answer),'answer in opts');
      ok(q.options.filter(o=>L.judgeChoice(q,o.id)).length===1,'one correct');
      if(q.type==='read'){ok(q.options.filter(o=>o.h===L.norm12(q.h)&&o.m===q.m).length===1,'only correct matches time');
        const pool=L.minutesPool(lv,u);ok(pool.includes(q.m),'time in pool '+lv+u+' '+q.m);}
      if(q.type==='readBefore'||q.type==='pickClock'){ok([35,40,45,50,55].includes(q.m),'before m');
        if(q.type==='readBefore'){ok(q.options.find(o=>o.id===q.answer).label===L.sayBefore(q.h,q.m),'before label');
          // 오답 선택지 중 같은 시각을 뜻하는 것이 없어야 함: 마지막 읽기 "N시 M분 전" 에서 N시(M분 전)=정답 뿐
          const lab=q.options.map(o=>o.label);ok(new Set(lab).size===lab.length,'before dup');}
        else{ok(q.options.filter(o=>o.h===q.h&&o.m===q.m).length===1,'pickClock single');}}
    }
    if(q.type==='set'){ok(L.judgeSet(q,{h:q.h,m:q.m}),'set ok');ok(L.judgeSet(q,{h:q.h===12?24:q.h+12,m:q.m})===true,'12h wrap');
      ok(!L.judgeSet(q,{h:q.h,m:(q.m+1)%60}),'set wrong min');ok(!L.judgeSet(q,{h:q.h%12+1,m:q.m}),'set wrong hr');
      ok(!(q.start.h===q.h&&q.start.m===q.m),'start != target');}
    if(q.type==='write'){ok(L.judgeWrite(q,{h:q.h,m:q.m}),'write ok');ok(!L.judgeWrite(q,{h:q.h,m:(q.m+5)%60}),'write wrong');ok(!L.judgeWrite(q,{h:null,m:null}),'write null');}
    if(q.type==='pair'){
      q.pairs.forEach((p,i)=>{const j=q.right.indexOf(i);ok(L.judgePair(q,i,j),'pair ok');ok(q.pairs.length<=1||!L.judgePair(q,i,(j+1)%q.right.length),'pair wrong');});
      const ks=q.pairs.map(L.key);ok(new Set(ks).size===ks.length,'pair unique');ok(q.pairs.length===L.optCount(lv)||q.pairs.length===3||q.pairs.length===4,'pair count');
      ok(q.mode===(qi===2?'d2h':'a2d'),'pair mode');}
    if(q.type==='tapHand')ok(q.answer===q.which,'tap');
    ok(L.hintLines(q).length===2&&L.hintLines(q).every(x=>x.length>3),'hint lines');
  });
}
// 힌트 내용 예
const hint=q=>L.hintLines(q).join(' ');
ok(/30분/.test(hint({type:'read',h:3,m:30})),'hint 30 '+hint({type:'read',h:3,m:30}));
ok(/12/.test(hint({type:'read',h:3,m:0}))&&/3시/.test(hint({type:'read',h:3,m:0})),'hint 0');
ok(/2/.test(hint({type:'read',h:2,m:50}))&&/50분/.test(hint({type:'read',h:2,m:50})),'hint depart');
ok(/8시 5분 전/.test(L.hintLines({type:'readBefore',h:7,m:55})[1]),'hint before');
// 바늘 색은 교과서와 같게: 짧은바늘 빨강, 긴바늘 파랑
for(const w of ['hour','minute']){const s=hint({type:'tapHand',which:w});ok(w==='hour'?/빨간 짧은바늘/.test(s):/파란 긴바늘/.test(s),'색 '+w);}
ok(!/빨간 (긴|분)|파란 (짧은|시바)/.test(html),'바늘 색 말이 뒤바뀐 곳 없음');
// 「몇 시」·「몇 시 30분」 나누기
ok(L.minutesPool('easy',2,'half').join()==='30'&&L.minutesPool('easy',2,'oclock').join()==='0','쉬움 묶음 나누기');
// 묶음 안에서는 정각과 30분을 섞지 않아요. 섞는 것은 「섞어서」 묶음(both)에서만
for(let s=1;s<=100;s++)for(const g of ['oclock','half'])L.makeRound(2,'easy',s,{grp:g}).forEach((q,i)=>ok(q.m===(g==='half'?30:0),'묶음 '+g+i));
// 바늘 맞추기는 오른쪽으로만: 시작이 목표 분을 지나 있지 않아요
for(const lv of L.LEVELS)for(let s=1;s<=100;s++)L.makeRound(3,lv,s).forEach(q=>{if(q.type==='set')ok(q.start.m<=q.m,'시작 분 '+lv+' '+q.start.m+'>'+q.m);});
// 1시부터 12시까지 12문제: 차례대로·섞기·무작위, 읽기·맞추기·쓰기
const H12='1,2,3,4,5,6,7,8,9,10,11,12',hrs=o=>o.map(q=>q.h),srt=x=>x.slice().sort((a,b)=>a-b).join();
for(const u of [2,3,4,7])for(const g of ['oclock','half'])for(let s=1;s<=60;s++){
  const o={grp:g,help:1,n:12},A=L.makeRound(u,'easy',s,{...o,ord:'seq'}),B=L.makeRound(u,'easy',s,{...o,ord:'mix'}),C=L.makeRound(u,'easy',s,{...o,ord:'rand'});
  ok(hrs(A).join()===H12,'차례대로');ok(srt(hrs(B))===H12&&hrs(B).slice(0,6).join()==='1,2,3,4,5,6','섞기 '+hrs(B));ok(srt(hrs(C))===H12,'무작위');
  ok(L.makeRound(u,'easy',s,{...o,n:3,ord:'seq'}).map(q=>q.h).join()==='1,2,3','세 문제');
}
ok(new Set([1,2,3,4,5].map(s=>L.hourList('rand',12,s).join())).size===5,'무작위는 판마다 달라요');
// 답 모양·답 개수
for(const lv of L.LEVELS)for(const g of lv==='easy'?['oclock','half']:[''])for(const c of [2,3,4,6])for(const an of ['han','digi','both'])for(let s=1;s<=40;s++)
  L.makeRound(2,lv,s,{grp:g,help:0,n:lv==='easy'?12:10,ord:g?'mix':'',ans:an,cnt:c}).forEach((q,i)=>{
    ok(q.type==='read'&&q.options.length===c&&new Set(q.options.map(o=>o.id)).size===c&&q.options.filter(o=>L.judgeChoice(q,o.id)).length===1,'답 '+c+'개');
    ok(q.ans===(an==='both'?(i%2?'digi':'han'):an),'답 모양');});
ok(L.makeRound(2,'easy',1,{grp:'oclock',help:2,n:12,ans:'turn'}).every(q=>q.type==='set'),'바늘 돌리기');
// 같은 시각 찾기: 답은 하나, 시각과 모양이 서로 달라요
for(const lv of L.LEVELS)for(const g of lv==='easy'?['oclock','half']:[''])for(const c of [0,2,3,4,6])for(let s=1;s<=40;s++)
  L.makeRound(7,lv,s,{grp:g,help:1,n:10,ord:g?'rand':'',cnt:c}).forEach(q=>{const o=q.options,n=c||L.optCount(lv);
    ok(q.type==='same'&&o.length===n&&new Set(o.map(x=>x.id)).size===n&&new Set(o.map(x=>x.look)).size===n,'같은 시각 보기');
    ok(o.filter(x=>x.h===q.h&&x.m===q.m).length===1&&o.filter(x=>L.judgeChoice(q,x.id)).length===1&&o.every(x=>x.m%5===0),'같은 시각 답 하나');});
// 섞어서: 12시간이 한 번씩, 정각과 30분이 모두 나오고 헷갈리는 짝(같은 시 정각/30분)도 보기로 나와요
for(const u of [2,7]){let both=0,sw=0;for(let s=1;s<=60;s++){const R=L.makeRound(u,'easy',s,{grp:'both',help:1,n:12,ord:'rand',grow:1});ok(new Set(R.map(q=>q.h)).size===12,'섞어서 12시간');const M=new Set(R.map(q=>q.m));if(M.size===2)both++;ok([...M].every(m=>m===0||m===30),'섞어서 분');sw+=R.filter(q=>q.options.some(o=>o.h===q.h&&o.m===30-q.m)).length;}ok(both===60,'정각과 30분 '+both);ok(sw>300,'헷갈리는 짝 '+sw);}
// 점점 늘리기
for(const u of [2,7])for(const h of [2,1,0])for(let s=1;s<=30;s++){const n=L.makeRound(u,'easy',s,{grp:'oclock',help:h,n:12,ord:'seq',grow:1,ans:'han'}).map(q=>q.options.length).join('');ok(n===[ '333344446666','222233334444','222222223333'][h],'점점 늘리기 '+h+' '+n);}
// 짧은바늘만: 보기는 모두 정각
for(let s=1;s<=60;s++)L.makeRound(2,'easy',s,{grp:'oclock',solo:1,help:1,n:12,ord:'seq',cnt:4,ans:'han'}).forEach(q=>ok(q.solo&&q.options.every(o=>o.m===0),'짧은바늘만'));
// 맞추기: 긴바늘이 점점 흐트러져요. 12를 지나면 시도 넘어가요
for(const g of ['oclock','half'])for(let s=1;s<=60;s++){const A=L.makeRound(3,'easy',s,{grp:g,n:12,ord:'seq',mix:'step'});A.forEach((q,i)=>{ok(i<4?q.start.m===0&&!q.mf:q.start.m>0&&q.start.m%5===0&&q.start.m!==q.m,'흐트러뜨리기 '+i);ok(g==='half'?q.start.m<=30:(i<4||(q.mf&&q.start.h%12+1!==q.h)),'분 먼저');});
  L.makeRound(3,'easy',s,{grp:g,n:12,ord:'seq',mix:'step',fix:1}).forEach(q=>ok(q.start.m===q.m&&!q.mf,'고정이면 흐트러지지 않음'));}
// 쓰기: 분 답이 2 → 4 → 12개
for(const g of ['oclock','half'])for(let s=1;s<=60;s++)L.makeRound(4,'easy',s,{grp:g,n:12,ord:'seq',mix:'step'}).forEach((q,i)=>ok(i<4?!q.pads:q.pads.length===(i<8?4:12)&&q.pads.includes(q.m)&&q.pads.includes(0)&&q.pads.includes(30)&&new Set(q.pads).size===q.pads.length,'분 답'));
// 짝 찾기: 한 판에 1시~12시가 모두, 한 화면 안의 시는 서로 다르고, 처음부터 나란히 놓이지 않아요
for(const n of [2,3,4])for(const pt of ['step','oclock','half','both'])for(let s=1;s<=40;s++){const R=L.makeRound(5,'easy',s,{n:12/n,pn:n,pt,ord:'rand'});ok(new Set(R.flatMap(q=>q.pairs.map(p=>p.h))).size===12,'짝 12시간');R.forEach((q,i)=>{ok(q.pairs.length===n&&!q.right.every((v,k)=>v===k),'짝 섞기');if(pt==='oclock'||pt==='half'||(pt==='step'&&i===0))ok(q.pairs.every(p=>p.m===(pt==='half'?30:0)),'짝 시각');});}
// 분바늘 고정: 긴바늘은 처음부터 맞는 자리
for(const lv of L.LEVELS)for(let s=1;s<=60;s++)L.makeRound(3,lv,s,{n:10,fix:1}).forEach(q=>ok(q.fix&&q.start.m===q.m&&q.start.h!==q.h,'분바늘 고정'));
// 틀린 까닭 나누기
const dg=(h,m,a,b)=>L.diagnose({type:'read',h:h,m:m},{h:a,m:b});
ok(dg(3,0,3,0)==='','맞음');ok(dg(3,0,3,12)==='min12','12분');ok(dg(3,30,3,6)==='num','숫자 그대로');ok(dg(3,30,6,15)==='swap','바늘 바꿈');
ok(dg(3,30,4,30)==='next','다음 시');ok(dg(3,0,3,30)==='minute','분');ok(dg(3,0,5,0)==='hour','시');ok(dg(3,0,5,30)==='both','둘 다');
for(const k of ['min12','num','swap','next','minute','hour','both'])ok(L.whyLine(k,{type:'read',h:3,m:30}).length>5,'까닭 말 '+k);
console.log('문제 수 '+nq+' · 통과 '+pass+' · 실패 '+fail);
process.exit(fail?1:0);
