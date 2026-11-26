/* Both subjects keep their existing data files; no copied question bank. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),W=WinterQuest;
 if(localStorage.getItem('socialQuestUnifiedAuthenticatedV1')!=='true'){location.replace('index.html?return=winter.html');return;}
 let questions=[];
 const fail=e=>{$('winter-error').textContent=e.message;};
 async function data(subject){const response=await fetch((subject==='geo'?'geography':'history')+'/data.js');if(!response.ok)throw Error('問題データを取得できません。再読み込みしてください。');const text=await response.text(),match=text.match(/^\s*window\.SOCIAL_QUEST_DATA\s*=\s*(\[[\s\S]*\]);?\s*$/);if(!match)throw Error('問題データの形式を確認してください。');return JSON.parse(match[1]).map(q=>({...q,subject})).filter(W.inScope);}
 function showCard(day,celebrate=false){$('dialog-title').textContent=celebrate?(day===14?'14日クリア！ 全いっしーを獲得！':`${day}日目クリア！ 新しいいっしーを獲得！`):`${day}日目のいっしー`;$('card-image').src=`winter-images/day-${String(day).padStart(2,'0')}.png`;$('card-image').alt=`${day}日目のいっしー`;$('dialog-message').textContent=celebrate?'最後まで学習できたね。今日もよく頑張りました！':'';$('card-dialog').classList.toggle('celebrate',celebrate);$('card-dialog').showModal();}
 async function closeCard(){try{await W.change(s=>{s.notice=null;});$('card-dialog').close();}catch(e){fail(e);}}
 $('close-card').onclick=closeCard;$('card-dialog').addEventListener('cancel',e=>{e.preventDefault();closeCard();});
 function render(){
  const s=W.read(),n=Math.min(14,new Set(s.days).size),open=W.available(WINTER_CONFIG);
  $('days').textContent=`${n} / 14日`;$('today').textContent=(s.days.includes(W.today())?'今日のクエスト達成済み！':'今日はまだ未達成。好きなセットに挑戦しよう！')+(n===14?' 🎉 14日クリア！ これからも学習できます。':'');
  $('availability').textContent=open?'':!WINTER_CONFIG.enabled?'公開準備中です。開始日・終了日は決まり次第お知らせします。':'現在は開催期間外です。';
  $('learning').hidden=!open;$('cards').replaceChildren();
  for(let day=1;day<=14;day++){const card=document.createElement(day<=n?'button':'div');card.className='card';if(day<=n){card.type='button';card.setAttribute('aria-label',`${day}日目のいっしーを拡大`);const img=document.createElement('img');img.src=`winter-images/day-${String(day).padStart(2,'0')}.png`;img.alt=`${day}日目`;img.loading='lazy';card.append(img);card.onclick=()=>showCard(day);}else{card.textContent='🔒';card.setAttribute('aria-label',`${day}日目・未解放`);}$('cards').append(card);}
  const weak=questions.filter(q=>s.weak[W.identity(q)]);$('weak-count').textContent=`（${weak.length}問）`;$('weak').disabled=!weak.length;
  $('resume').hidden=!s.session||!!s.session.completed;$('resume').onclick=()=>location.href=W.route(W.read().session);
  if(s.notice&&!$('card-dialog').open)showCard(s.notice,true);
 }
 async function start(mode){try{if(!W.available(WINTER_CONFIG))throw Error('現在は開催期間外です。');const s=W.read();if(s.session&&!s.session.completed&&!confirm('途中のセットを終了して、新しいセットを始めますか？'))return;const qs=mode==='random'?W.sample(questions):questions.filter(q=>s.weak[W.identity(q)]);const se=await W.start(qs,mode);location.href=W.route(se);}catch(e){fail(e);}}
 $('random').onclick=()=>start('random');$('weak').onclick=()=>start('weak');
 Promise.all([data('geo'),data('hist')]).then(lists=>{questions=lists.flat();const names={geo:['世界の姿','日本の姿','人々の生活と環境','アジア州'],hist:['時期や年代の表し方・世界の古代文明と宗教の起こり','日本列島の誕生と大陸との交流','古代国家の営みと東アジア世界']};for(const subject of ['geo','hist'])names[subject].forEach((name,i)=>{const a=document.createElement('a');a.textContent=`小テスト${i+1}　${name}`;a.href=`${subject==='geo'?'geography':'history'}/index.html?winter=select&quiz=${i+1}`;$(subject).append(a);});render();}).catch(fail);
 window.addEventListener('pageshow',()=>{if(questions.length)try{render();}catch(e){fail(e);}});
 window.addEventListener('storage',()=>{if(questions.length)try{render();}catch(e){fail(e);}});
})();
