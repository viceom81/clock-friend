// 화면 시험: node test/ui.pw.js [core|act|count|set|phone|all] [출력폴더]   (playwright 가 있어야 해요)
// 에이랩과 같은 격리 창(sandbox, allow-same-origin 없음) 안에서 사람처럼 눌러 끝까지 해 봐요. 사진도 실제로 열어 봐요.
//  core : 7차시 × 쉬움·보통·어려움 × 도움 많이·조금·혼자
//  act  : 활동 전부 × 도움 많이·조금·혼자(힌트로 반짝이는 것을 눌러요)
//  count: 활동 전부 × 도움 셋 × 문제 10개를 한 번씩 그려 봐요(빈 화면·화면 오류·안 열린 사진 확인), 차시도 1개·10개
//  set  : 문제 창 안의 설정(문제 차례·답 모양·답 개수·분바늘 고정)과 힌트 켜고 끄기
//  phone: 폰 크기에서 활동을 한 번씩, 가로 넘침 확인
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const args = process.argv.slice(2), PARTS = ['core', 'act', 'count', 'set', 'phone'];
const part0 = PARTS.includes(args[0]) || args[0] === 'all' ? args[0] : 'all', OUT = args[1] || '/tmp/clock_shots', ONLY = new RegExp(args[2] || '.');
fs.mkdirSync(OUT, { recursive: true });
const END = 'renderHome();\n})();';
let html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
if (html.split(END).length !== 2) throw Error('시험 연결 자리가 바뀌었어요');
html = html.replace(END, () => 'window.__t={S:S,A:A,ACTS:ACTS,L:L,startAct:startAct,goItem:goItem,renderAct:renderAct,renderMap:renderMap,PHO:PHO};' + END);
const HOST = '<!doctype html><html><body style="margin:0"><iframe id="f" src="app.html" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads" style="border:0;width:100vw;height:100vh"></iframe></body></html>';
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0], m = /^\/img\/clock\/([a-z0-9]+\.webp)$/.exec(u);
  if (u === '/' || u === '/app.html') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(u === '/' ? HOST : html); }
  if (m && fs.existsSync(path.join(__dirname, '..', 'img', 'clock', m[1]))) { r.setHeader('content-type', 'image/webp'); return r.end(fs.readFileSync(path.join(__dirname, '..', 'img', 'clock', m[1]))); }
  r.statusCode = u === '/favicon.ico' ? 204 : 404; r.end();
});
let passed = 0; const fails = [], errs = [];
function check(ok, msg) { if (ok) passed++; else { fails.push(msg); console.log('FAIL', msg); } }

// 지금 문제를 맞게 풀어요. 「눌러야 할 단추」를 실제로 눌러요.
const solveCore = ()=>{const S=__t.S,q=S.round[S.qi],b=(a,v)=>document.querySelector('[data-act="'+a+'"]'+(v==null?'':'[data-v="'+v+'"]'));
 if(q.options||q.type==='dir'){const o=[...document.querySelectorAll('.opt')].find(e=>e.dataset.v===q.answer);if(!o)return 'no-opt';o.click();return 'ok';}
 if(q.type==='tapHand'){document.querySelector('[data-hand='+q.which+']').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.querySelector('[data-hand='+q.which+']')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'ok';}
 if(q.type==='pair'){q.pairs.forEach((p,i)=>{document.querySelector('[data-act=pl][data-i="'+i+'"]').click();document.querySelector('[data-act=pr][data-j="'+q.right.indexOf(i)+'"]').click();});return 'ok';}
 if(q.type==='set'){let n=0;while(S.cur.m!==q.m&&n++<70){const d=(q.m-S.cur.m+60)%60;const c=[...document.querySelectorAll('[data-act=adjM]')].map(e=>+e.dataset.v).filter(v=>v>0&&v<=d).sort((x,y)=>y-x)[0];if(!c)return 'no-adjM '+d;b('adjM',c).click();}
   while(S.cur.h!==q.h&&n++<90)document.querySelectorAll('[data-act=adjH]')[document.querySelectorAll('[data-act=adjH]').length-1].click();b('submit').click();return 'ok';}
 if(q.type==='write'){b('wh',q.h).click();if(q.pad==='one'){b('wt',Math.floor(q.m/10)).click();b('wo',q.m%10).click();}else b('wm',q.m).click();b('submit').click();return 'ok';}
 return 'unknown '+q.type;};
// 활동에서 다음에 누를 것 하나를 눌러요.
const stepAct = ()=>{const vis=e=>!e.disabled&&e.getClientRects().length,q=s=>[...document.querySelectorAll('#stg '+s)].filter(vis),A=__t.A;
 if(q('.dialbox [data-k=ok]')[0]){A.hint&&A.hint();return 'dial';}
 if(document.querySelector('#stg .plan')){const p=q('.prow button:not([disabled])')[0];p&&p.click();return 'plan';}
 if(document.querySelector('#stg .beat')){(q('.lit')[0]||q('.beat button')[0]).click();return 'beat';}
 if(A.hint)A.hint();
 const g=q('.hintring:not(.sel):not(.ok)')[0]||q('.glow')[0];
 if(g){g.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'glow';}
 if(q('.sel')[0])return 'sel';
 const c=q('.cho:not(.right):not(.tried)')[0]||q('button:not(.gone)')[0]||q('.bigsky')[0];if(c){c.click();return 'btn';}return 'none';};
const goalTime = () => { const g = document.querySelector('#stg [data-part=ghostLayer]'); if (!g || !g.children.length) return null; const a = [...g.children].map(e => +e.getAttribute('transform').match(/\(([-\d.]+)/)[1]), m = Math.round(a[1] / 6) % 60; return [Math.round((a[0] - m / 2) / 30) % 12 || 12, m]; };
const nowTime = () => { const v = document.querySelector('#stg svg.clock'), f = x => +v.querySelector('[data-part=' + x + ']').getAttribute('transform').match(/\(([-\d.]+)/)[1], m = Math.round(f('mHand') / 6) % 60; return [(Math.round((f('hHand') - m / 2) / 30) + 12) % 12 || 12, m]; };

async function dial(fr) {
  const goal = await fr.evaluate(goalTime);
  for (let n = 0; n < 30; n++) {
    const now = await fr.evaluate(nowTime);
    if (!goal) { if (n > 1) break; await fr.click('#stg .dialbox [data-k=h]'); }
    else if (now[1] !== goal[1]) await fr.click('#stg .dialbox [data-k=m]');
    else if (now[0] !== goal[0]) await fr.click('#stg .dialbox [data-k=h]');
    else break;
  }
  await fr.click('#stg .dialbox [data-k=ok]');
}
// 손으로 끌어야 하는 두 활동(해 옮기기, 해시계)
async function drag(pg, fr, id, h) {
  if (h !== 1 || (id !== 'a31' && id !== 'a32')) return;
  const b = await fr.locator(id === 'a31' ? '#sk' : '#sd').boundingBox(), y = b.y + b.height / 2, m = pg.mouse;
  if (id === 'a32') { await m.move(b.x + 5, y); await m.down(); await m.move(b.x + b.width - 5, y, { steps: 90 }); await m.up(); return; }
  const q = await fr.innerText('#aq'), v = q.includes('아침') ? 7 : q.includes('12시') ? 12 : 18, z = Math.max(b.width / 400, b.height / 200);
  await m.move(b.x + b.width / 2, y); await m.down(); await m.move(b.x + b.width / 2 + (30 + (v - 6.3) / 12.4 * 340 - 200) * z, y, { steps: 4 }); await m.up();
  await fr.click('#go');
}
async function adv(pg, ms) { for (let t = 0; t < ms; t += 250) await pg.clock.runFor(250); }

async function playAct(pg, fr, id, h, tag) {
  await fr.evaluate(([a, h]) => { const S = __t.S; S.level = 'easy'; S.help = h; S.voice = false; __t.startAct(a); }, [id, h]);
  const name = `${tag} ${id} 도움${h}`;
  for (let n = 0; n < 400; n++) {
    const st = await fr.evaluate(() => ({ s: __t.S.screen, d: __t.A.done, i: __t.A.i }));
    if (st.s === 'actend') { passed++; return; }
    if (st.d) { if (st.i === 0) await pg.screenshot({ path: `${OUT}/${tag}_${id}_${h}.png` }); await fr.click('#nextBtn'); continue; }
    if (n === 0) check(!await fr.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2), name + ' 가로 넘침');
    if (await fr.evaluate(stepAct) === 'dial') await dial(fr);
    if (!await fr.evaluate(() => __t.A.done)) await drag(pg, fr, id, h);
    await adv(pg, id === 'a35' || id === 'a39' ? 6000 : 1500);
  }
  check(false, name + ' 끝까지 못 감: ' + await fr.innerText('#aq'));
}
async function core(pg, fr) {
  for (const lv of ['easy', 'normal', 'hard']) for (const h of [2, 1, 0]) for (let u = 1; u <= 7; u++) {
    const name = `${lv} ${u}차시 도움${h}`;
    await fr.evaluate(([l, h, u]) => { const S = __t.S; S.level = l; S.help = h; S.voice = false; __t.goItem('u' + u); }, [lv, h, u]);
    await fr.click('[data-act=start]');
    const n = await fr.evaluate(() => __t.S.round.length); let i = 0;
    for (; i < n; i++) {
      if (i === 0) { // 먼저 틀려 봐요: 벌이 없고 도움말이 나와야 해요
        const w = await fr.evaluate(() => { const q = __t.S.round[0]; if (!q.options) return true; [...document.querySelectorAll('.opt')].find(e => e.dataset.v !== q.answer).click(); return document.querySelector('.mascot-bar').className.includes('hint'); });
        check(w, name + ' 틀렸을 때 도움말'); await pg.screenshot({ path: `${OUT}/pc_${lv}_u${u}_${h}.png` });
      }
      const r = await fr.evaluate(solveCore), ok = r === 'ok' && await fr.evaluate(() => !!__t.S.answered);
      check(ok, `${name} ${i + 1}번 문제 (${r})`); if (!ok) break;
      await adv(pg, 500); await fr.click('#nextBtn'); await adv(pg, 250);
    }
    if (i === n) check(/참 잘했어요/.test(await fr.innerText('#app')), name + ' 끝 화면');
  }
}
// 문제 수 1~10개
async function count(pg, fr, ids) {
  for (const id of ids) for (const h of [2, 1, 0]) {
    const r = await fr.evaluate(async ([id, h]) => {
      const { S, A, ACTS } = __t, bad = [], sig = new Set(); S.level = 'easy'; S.help = h; S.voice = false; S.num = 10; S.numL = { [id]: 10 }; __t.startAct(id);
      if (A.n !== 10 + (ACTS[id].plus || 0)) bad.push('문제 수 ' + A.n);
      for (let i = 0; i < A.n; i++) {
        A.i = i; __t.renderAct(); const g = document.getElementById('stg');
        if (!g.children.length || !document.getElementById('aq').textContent) bad.push(i + 1 + '번 빈 화면');
        if (/undefined|NaN/.test(g.innerHTML + document.getElementById('aq').textContent)) bad.push(i + 1 + '번 빈 값');
        for (const m of g.querySelectorAll('img')) { try { await m.decode(); } catch (e) { bad.push(i + 1 + '번 사진 ' + m.dataset.p); } }
        const v = document.getElementById('stg').getBoundingClientRect(); if ([...g.querySelectorAll('.cho,.pt,.crd,.slot')].some(e => { const b = e.getBoundingClientRect(); return b.width < 30 || b.height < 30 || b.right > innerWidth + 2; })) bad.push(i + 1 + '번 너무 작거나 넘침');
        sig.add(document.getElementById('aq').textContent + [...g.querySelectorAll('img')].map(m => m.dataset.p) + g.innerHTML.length);
      }
      return { bad, kinds: sig.size };
    }, [id, h]);
    check(!r.bad.length, `${id} 도움${h} 문제 10개: ${r.bad}`); if (r.kinds < 3) console.log(`알림 ${id} 도움${h}: 서로 다른 문제 ${r.kinds}가지`);
  }
  for (const n of [1, 10]) for (let u = 1; u <= 7; u++) {
    const got = await fr.evaluate(([n, u]) => { const S = __t.S; S.num = n; S.level = 'easy'; S.help = 1; __t.goItem('u' + u); document.querySelector('[data-act=start]').click(); return S.round.length; }, [n, u]);
    check(got === n, `${u}차시 문제 ${n}개 (${got})`);
  }
  // 단추로 고르기: 10개 → 3개, 빈자리 12개 → 1개
  const btn = await fr.evaluate(() => { const S = __t.S, A = __t.A, c = s => document.querySelector(s).click(), o = []; S.num = 0; S.blank = 0; S.help = 1; __t.startAct('a5'); o.push(A.n);
    for (const v of [10, 3]) { c('[data-act=cnt]'); c('[data-act=cntV][data-v="' + v + '"]'); o.push(A.n); }
    for (const v of [12, 1]) { c('[data-act=blank]'); c('[data-act=blankV][data-v="' + v + '"]'); o.push(document.querySelectorAll('#stg .slot').length); }
    __t.startAct('a35'); o.push(A.n); c('[data-act=cnt]'); c('[data-act=cntV][data-v="2"]'); o.push(A.n); __t.startAct('a4'); o.push(A.n); S.num = 0; S.numL = {}; return o.join(); });
  check(btn === '5,10,3,12,1,1,2,3', '문제 수·빈자리 단추 ' + btn);
}
// 문제 창 안의 설정과 힌트 끄기
async function setup(pg, fr, ids) {
  const open = (k, h, lv) => fr.evaluate(([k, h, lv]) => { const S = __t.S; S.num = 0; S.numL = {}; Object.assign(S.rd, { ord: '', ans: '', cnt: 0, fix: 0, show: '', look: 'many', hand: '', mix: 'step', pn: 0, pm: '', pt: '' }); S.level = lv || 'easy'; S.help = h; S.voice = false; document.getElementById('over')?.remove(); __t.goItem(k); document.querySelector('[data-act=start]').click(); }, [k, h, lv]);
  const rd = async (k, v) => { if (!await fr.$('#over')) await fr.click('[data-act=rd]'); await fr.click(`[data-act=rdV][data-k=${k}][data-v="${v}"]`); await adv(pg, 100); };
  const st = () => fr.evaluate(() => { const S = __t.S, q = S.round[S.qi]; return { hs: S.round.map(x => x.h).join(), n: document.querySelectorAll('.opt').length, digi: document.querySelectorAll('.opt .digi').length, type: q.type, pressed: document.querySelectorAll('#over [aria-pressed=true]').length }; });
  const S12 = '1,2,3,4,5,6,7,8,9,10,11,12';
  for (const k of ['u2s', 'u2o', 'u2h', 'u7o', 'u3o', 'u3h', 'u4o', 'u4h']) {
    await open(k, 1); let s = await st(); check(s.hs === S12, k + ' 처음엔 1시부터 12시까지 ' + s.hs);
    await rd('ord', 'rand'); s = await st(); check(s.hs !== S12 && s.hs.split(',').sort((a, b) => a - b).join() === S12, k + ' 무작위 ' + s.hs);
    await rd('ord', 'mix'); s = await st(); check(s.hs.startsWith('1,2,3,4,5,6,'), k + ' 섞기 ' + s.hs);
    await rd('n', 3); s = await st(); check(s.hs === '1,2,' + s.hs.split(',')[2], k + ' 세 문제 ' + s.hs);
  }
  await open('u2o', 2);
  await rd('ans', 'digi'); let s = await st(); check(s.digi === s.n && s.n > 1, '답이 전자시계');
  for (const c of [2, 3, 4, 6]) { await rd('cnt', c); s = await st(); check(s.n === c && s.digi === c, '답 ' + c + '개 ' + s.n); check(!await fr.evaluate(() => { const p = document.querySelector('#panel').getBoundingClientRect(); return [...document.querySelectorAll('.opt .digi')].some(e => { const b = e.getBoundingClientRect(), o = e.closest('.opt').getBoundingClientRect(); return b.width > o.width || b.right > p.right + 1; }); }), '전자시계 답이 칸 안 ' + c); }
  await rd('ans', 'turn'); s = await st(); check(s.type === 'set', '답 바늘 돌리기'); await rd('ans', 'han'); s = await st(); check(s.type === 'read' && !s.digi, '답 글자');
  // 같은 시각 찾기: 시계 개수·모양·바늘 색
  await open('u7o', 1); const lk = () => fr.evaluate(() => { const e = [...document.querySelectorAll('.opt .lk')]; return { n: e.length, kinds: new Set(e.map(x => x.getAttribute('aria-label'))).size, red: e[0].innerHTML.includes('#FF3B5C') }; });
  for (const c of [2, 3, 4, 6]) { await rd('cnt', c); const r = await lk(); check(r.n === c && r.kinds === c && r.red, '같은 시각 ' + JSON.stringify(r)); }
  await rd('look', 'one'); await rd('hand', 'real'); const r1 = await lk(); check(r1.kinds === 1 && !r1.red, '한 가지 모양·검은 바늘 ' + JSON.stringify(r1));
  // 목록 그림이 한 화면에서 겹치지 않아요
  for (const lv of ['easy', 'normal', 'hard']) for (const t of ['pre', 'p1', 'p2', 'p3', 'more']) check(await fr.evaluate(([lv, t]) => { document.getElementById('over')?.remove(); const S = __t.S; S.level = lv; S.tab = t; S.screen = 'map'; __t.renderMap(); const a = [...document.querySelectorAll('.it')].map(e => (e.querySelector('.pic,.it-c') || e).outerHTML.replace(/ck\d+/g, '')); return new Set(a).size === a.length && a.length > 2; }, [lv, t]), `${lv} ${t} 목록 그림이 서로 달라요`);
  // 도움이 혼자로 바뀌어도 고르기 문제가 바늘 돌리기로 바뀌지 않아요
  await open('u2o', 2); await fr.evaluate(() => { __t.S.help = 0; }); await rd('cnt', 4); s = await st(); check(s.type === 'read' && s.n === 4, '도움이 바뀐 뒤 설정');
  // 분바늘 고정: 긴바늘을 끌어도 안 움직이고, 짧은바늘만으로 풀려요
  await open('u3o', 1); await rd('fix', 1); await fr.click('[data-act=overX]');
  const b = await fr.locator('#setSvg').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  await pg.mouse.move(cx, cy - b.height * .34); await pg.mouse.down(); await pg.mouse.move(cx + b.width * .34, cy, { steps: 12 }); await pg.mouse.up();
  let f = await fr.evaluate(() => ({ m: __t.S.cur.m, bs: document.querySelectorAll('[data-act=adjM],[data-act=selm]').length })); check(f.m === 0 && !f.bs, '분바늘 고정 ' + JSON.stringify(f));
  check(await fr.evaluate(solveCore) === 'ok' && await fr.evaluate(() => __t.S.answered && __t.S.cur.m === 0), '시바늘만으로 풀기');
  // 힌트 켜고 끄기: 모든 차시. 끄면 처음 화면과 같아요
  const look = () => fr.evaluate(() => { const c = document.querySelector('.workspace').cloneNode(true); c.querySelectorAll('.mascot-av,defs').forEach(e => e.remove()); return { x: c.innerHTML.replace(/ck\d+/g, 'ck').replace(/ (class|style)="[^"]*"/g, ''), t: document.getElementById('fb').textContent, v: document.querySelectorAll('.workspace .hintring,.workspace .hintglow,[data-part=hintAura],[data-part=minLayer] *,[data-part=skipLayer] *,[data-part=ghostLayer] *,[data-part=hrLayer] *').length, hr: !!document.querySelector('[data-part=hrLayer] *'), r: [...document.querySelectorAll('[data-part=minLayer] text')].map(e => e.textContent).join(), b: [...document.querySelectorAll('[data-act=hint] span,[data-act=hintH] span,[data-act=hintM] span')].map(e => e.textContent) }; });
  for (const lv of ['easy', 'normal', 'hard']) for (const h of [2, 1, 0]) for (let u = 1; u <= 7; u++) {
    const nm = `${lv} ${u}차시 도움${h} 힌트`; await open('u' + u, h, lv); const a = await look(), ty = (await st()).type;
    for (const w of [1, 2]) {
      // 시 힌트와 분 힌트를 따로 켜고 꺼요. 그 밖의 문제는 단추 하나
      const hm = ['read', 'same', 'readBefore', 'set', 'write'].includes(ty), ks = hm ? ['hintH', 'hintM'] : ['hint'], R5 = '00,05,10,15,20,25,30,35,40,45,50,55';
      for (const k of ks) {
        await fr.click(`[data-act=${k}]`); await adv(pg, 4000); const on = await look(); check(on.b.filter(x => x.includes('끄기')).length === 1 && on.t !== a.t, nm + ' 켜기' + w + k);
        if (hm) check(k === 'hintM' ? on.r === R5 && !on.hr : !on.r && on.hr, nm + ' 따로 보이기 ' + k + on.r);
        await fr.click(`[data-act=${k}]`); await adv(pg, 4000); const off = await look(); check(!off.b.some(x => x.includes('끄기')) && !off.v && off.t === a.t && off.x === a.x, nm + ' 끄기' + w + k + off.v);
      }
      if (hm) { // 둘 다 켰다가 하나만 끄면 다른 하나는 남아요
        for (const k of ks) await fr.click(`[data-act=${k}]`); await fr.click('[data-act=hintM]'); await adv(pg, 1000); let o = await look(); check(o.hr && !o.r, nm + ' 분만 끄기');
        await fr.click('[data-act=hintM]'); await fr.click('[data-act=hintH]'); await adv(pg, 1000); o = await look(); check(!o.hr && o.r === R5, nm + ' 시만 끄기'); await fr.click('[data-act=hintM]'); await adv(pg, 1000); o = await look(); check(!o.v && o.x === a.x, nm + ' 모두 끄기');
      }
    }
  }
  // 짧은바늘만 읽기: 긴바늘도 분 힌트도 없어요
  await open('u2s', 1); check(await fr.evaluate(() => !document.querySelector('[data-act=hintM]') && document.querySelector('#stage [data-part=mHand]').getClientRects().length === 0), '짧은바늘만');
  // 짝 찾기: 맞히면 같은 줄에 나란히, 짝마다 다른 색. 판마다 1시~12시가 모두 나와요
  for (const n of [2, 3, 4]) {
    await open('u5', 1); await rd('pn', n); await fr.click('[data-act=overX]');
    const r = await fr.evaluate(n => { const S = __t.S, q = S.round[0], R = e => e.getBoundingClientRect(), o = []; for (let i = n - 1; i >= 0; i--) { document.querySelector(`[data-act=pl][data-i="${i}"]`).click(); document.querySelector(`[data-act=pr][data-j="${q.right.indexOf(i)}"]`).click(); document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} }); const a = document.querySelector(`[data-act=pl][data-i="${i}"]`), b = document.querySelector(`[data-act=pr][data-j="${q.right.indexOf(i)}"]`); o.push(Math.abs(R(a).top - R(b).top) < 2 && getComputedStyle(a).borderTopColor === getComputedStyle(b).borderTopColor && getComputedStyle(a).borderTopColor); }
      return { ok: o.every(Boolean) && new Set(o).size === n, done: S.answered, hs: new Set(S.round.flatMap(q => q.pairs.map(p => p.h))).size, svg: R(document.querySelector('.pcard svg')).height / R(document.querySelector('.pcard')).height }; }, n);
    check(r.ok && r.done && r.hs === 12 && r.svg > .75, `짝 ${n}쌍 ${JSON.stringify(r)}`);
  }
  // 틀려서 나온 힌트도 꺼져요
  await open('u2o', 1); await fr.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('.opt')].find(e => e.dataset.v !== __t.S.round[0].answer).click(); }); await adv(pg, 3000);
  check((await look()).b.join() === '시 힌트 끄기,분 힌트 끄기', '틀린 뒤 단추'); await fr.click('[data-act=hintH]'); await fr.click('[data-act=hintM]'); check(!(await look()).v, '틀린 뒤 끄기');
  // 활동: 켜면 보이고, 다시 누르면 없어져요
  for (const id of ids) for (const h of [2, 1, 0]) {
    const r = await fr.evaluate(([id, h]) => { const S = __t.S, c = () => document.querySelector('[data-act=actHint]').click(), l = () => document.querySelector('[data-act=actHint] span').textContent, v = () => document.querySelectorAll('#stg .hintring,#stg .glow,#stg .point,#stg .dimmed,#stg [data-part=minLayer] *').length; S.level = 'easy'; S.help = h; __t.startAct(id); c(); const on = l(), n = v(), go = !on.includes('끄기'); if (!go) c(); return { on, n, off: l(), n2: v(), go }; }, [id, h]);
    if (r.go) { check(!r.n, `${id} 도움${h} 힌트 단추`); console.log(`알림 ${id} 도움${h}: 켜고 끌 힌트 그림이 없음`); } else check(r.off === '힌트' && !r.n2, `${id} 도움${h} 힌트 끄기 ${JSON.stringify(r)}`);
  }
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + server.address().port + '/';
  const b = await chromium.launch();
  for (const part of part0 === 'all' ? PARTS : [part0]) {
    const pg = await (await b.newContext({ viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1280, height: 720 } })).newPage();
    pg.on('console', m => m.type() === 'error' && errs.push(m.text())); pg.on('pageerror', e => errs.push('pageerror ' + e.message));
    await pg.clock.install(); await pg.goto(URL0);
    const fr = await (await pg.waitForSelector('#f')).contentFrame(); await fr.waitForSelector('.lv-card');
    const ids = (await fr.evaluate(() => Object.keys(__t.ACTS))).filter(x => ONLY.test(x));
    if (part === 'core') await core(pg, fr);
    else if (part === 'count') await count(pg, fr, ids);
    else if (part === 'set') await setup(pg, fr, ids);
    else for (const id of ids) for (const h of part === 'act' ? [2, 1, 0] : [1]) await playAct(pg, fr, id, h, part === 'act' ? 'pc' : 'phone');
    await pg.close();
  }
  check(!errs.length, '화면 오류 ' + errs.slice(0, 3)); await b.close(); server.close();
  console.log(`${part0}: 통과 ${passed} · 실패 ${fails.length}`); process.exit(fails.length ? 1 : 0);
})();
