(function(root){
 'use strict';
 const key='socialQuestWinterV1';
 const today=(now=new Date())=>new Date(now.getTime()+9*3600000).toISOString().slice(0,10);
 const identity=q=>(q.subject==='hist'?'hist':'geo')+':'+q.id;
 const inScope=q=>Number(q.quizNo)>=1&&Number(q.quizNo)<=(q.subject==='hist'?3:4);
 const fresh=()=>({version:1,days:[],weak:{},session:null,notice:null});
 function read(){
  const raw=localStorage.getItem(key),s=raw?JSON.parse(raw):fresh(),validKey=k=>/^(geo|hist):[^:]+$/.test(k);
  if(s.version!==1||!Array.isArray(s.days)||!s.days.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d))||!s.weak||typeof s.weak!=='object'||Array.isArray(s.weak)||!Object.keys(s.weak).every(validKey))throw Error('冬休みの保存記録を読み込めません。元の記録は残しています。');
  const se=s.session;if(se&&(!se.id||!['unit','random','weak'].includes(se.mode)||!Array.isArray(se.queue)||!se.queue.length||!se.queue.every(validKey)||(se.mode!=='random'&&new Set(se.queue).size!==se.queue.length)||!Number.isInteger(se.index)||se.index<0||se.index>se.queue.length||!se.responses||typeof se.responses!=='object'||(se.index===se.queue.length&&!se.completed)))throw Error('途中の学習記録を読み込めません。元の記録は残しています。');
  if(s.notice!==null&&(!Number.isInteger(s.notice)||s.notice<1||s.notice>Math.min(14,new Set(s.days).size)))throw Error('獲得記録を読み込めません。元の記録は残しています。');
  return s;
 }
 async function change(fn){const run=()=>{const s=read(),result=fn(s);localStorage.setItem(key,JSON.stringify(s));return result;};return globalThis.navigator?.locks?navigator.locks.request(key,run):run();}
 function available(config,day=today()){return !!config.enabled&&(!config.startDate||day>=config.startDate)&&(!config.endDate||day<=config.endDate);}
 function sample(questions,rng=Math.random){const a=[...new Map(questions.filter(q=>inScope(q)&&q.category.includes('入試')).map(q=>[identity(q),q])).values()];if(a.length<10)throw Error('範囲内の入試問題が10問ありません。');for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,10);}
 function start(questions,mode){return change(s=>{const queue=[...new Set(questions.filter(inScope).map(identity))];if(!queue.length)throw Error('問題を選択してください。');s.session={id:crypto.randomUUID(),mode,queue,index:0,responses:{},completed:null};return s.session;});}
 function act(id,index,action,day=today()){return change(s=>{
  const se=s.session;if(!se||se.id!==id)throw Error('別のセットに切り替わりました。冬休みクエストから開き直してください。');
  if(se.completed||index!==se.index)return {session:se,changed:false};
  const k=se.queue[index],r=se.responses[k]||(se.responses[k]={seen:false,known:false,firstKnown:false});
  if(action==='reveal')r.seen=true;
  else if(action==='known'){if(r.known)return {session:se,changed:false};r.known=true;r.firstKnown=!r.seen&&!r.missed&&!r.visits;if(r.firstKnown)delete s.weak[k];}
  else if(action==='next'){
   if(!r.known&&!r.seen)throw Error('「知ってる！」または「答えを見る」を押してから進んでください。');
   // Keep this session's misses even after the question is mastered later.
   if(r.seen||!r.firstKnown){s.weak[k]=true;r.missed=true;}
   // Append only unmastered questions. A monotonically increasing index also
   // makes stale clicks from earlier rounds harmless after reload/multi-tab use.
   if(se.mode==='random'&&!r.known){se.queue.push(k);r.visits=(r.visits||0)+1;r.seen=false;}
   se.index++;
   if(se.index===se.queue.length){se.completed=day;if(!s.days.includes(day)){s.days.push(day);if(s.days.length<=14)s.notice=s.days.length;}}
  }else throw Error('不明な操作です。');
  return {session:se,changed:true};
 });}
 const route=(se,prefix='')=>prefix+(se.queue[se.index]?.startsWith('hist:')?'history':'geography')+'/index.html?winter='+encodeURIComponent(se.id);
 const api={key,today,identity,inScope,fresh,read,change,available,sample,start,act,route};
 if(typeof module!=='undefined')module.exports=api;else root.WinterQuest=api;
})(globalThis);
