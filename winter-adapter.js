/* Only active through the winter entrance. Reuses the original selection,
   corrected question/answer text, explanation, image zoom and medal function. */
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search),requested=params.get('winter');if(!requested)return;
 const W=WinterQuest,subject=DATA[0]?.subject==='hist'?'hist':'geo';
 let se=null,busy=false,shownIndex=-1;
 const home=()=>{location.href='../winter.html';};
 // The original renderer fits on question changes; also refit on rotation/resize.
 window.addEventListener('resize',scheduleTextFit);
 function fail(e){weakError(e);}
 async function guarded(fn){if(busy)return;busy=true;try{if(!W.available(WINTER_CONFIG))throw Error('現在は開催期間外です。冬休みクエストに戻ってください。');await fn();}catch(e){fail(e);}finally{busy=false;}}
 const banner=document.createElement('p'),link=document.createElement('a');link.href='../winter.html';link.textContent='‹ 冬休みクエストに戻る';banner.append(link);document.querySelector('.app').prepend(banner);
 if(!W.available(WINTER_CONFIG)){showReviewMessage('冬休みクエストは現在準備中、または開催期間外です。');$('back').onclick=home;return;}
 document.querySelectorAll('.profile-board').forEach(e=>e.hidden=true);
 if($('weakStudy'))$('weakStudy').hidden=true;
 HIERARCHY.splice(0,HIERARCHY.length,...HIERARCHY.filter(q=>q.quizNo<=(subject==='hist'?3:4)));
 renderSelectionTree();
 const quiz=params.get('quiz');if(quiz){const check=document.querySelector(`.quiz-check[data-quiz="${Number(quiz)}"]`);if(check){check.checked=true;check.dispatchEvent(new Event('change',{bubbles:true}));check.closest('details').open=true;}}
 function display(){
  if(se.completed){home();return;}
  const key=se.queue[se.index];if(!key.startsWith(subject+':')){location.replace(W.route(se,'../'));return;}
  current=DATA.find(q=>W.identity(q)===key&&W.inScope(q));if(!current)throw Error('範囲内の問題を読み込めません。');
  shownIndex=se.index;
  $('selectScreen').classList.add('hidden');$('studyScreen').classList.remove('hidden');resetResponsePanels();
  $('answer').classList.add('text-answer');$('answer').innerHTML=`<div class="fit-text" id="answerTextFit">${esc(current.answer||'答えが登録されていません。')}</div>`;
  const r=se.responses[key];$('known').disabled=!!r?.known;$('known').classList.toggle('known-done',!!r?.known);$('known').textContent=r?.known?'知ってる！登録済み':'知ってる！';
  $('next').disabled=false;$('next').textContent=se.index===se.queue.length-1&&(se.mode!=='random'||r?.known)?'学習を完了する':'次の問題へ';$('back').textContent='冬休みクエストに戻る';$('back').classList.remove('back-complete');
  const total=new Set(se.queue).size,done=se.mode==='random'?[...new Set(se.queue)].filter(k=>se.responses[k]?.known).length:se.index;
  $('progressText').textContent=`冬休みクエスト　${done} / ${total}問 完了`;$('bar').style.width=100*done/total+'%';prepareExplanationButton();renderQuestionArea();
 }
 $('start').onclick=()=>guarded(async()=>{
  const old=W.read().session;if(old&&!old.completed&&!confirm('途中のセットを終了して、新しいセットを始めますか？'))return;
  let qs=selectedQuestions().filter(W.inScope);if(document.querySelector('input[name="mode"]:checked')?.value==='random')qs=shuffle(qs.slice());
  se=await W.start(qs,'unit');history.replaceState(null,'',`?winter=${encodeURIComponent(se.id)}`);display();
 });
 function syncNormal(known){
  // Refresh before writing, so other open subject pages are not overwritten.
  Object.assign(state,JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'));
  if(!known)state.tries=Number(state.tries||0)+1;
  save();QuestProgress.record();QuestReviews.observe(current,DATA);
 }
 function medals(){
  if(se.mode!=='unit'||!se.queue.every(k=>se.responses[k]?.known))return;
  pool=se.queue.map(k=>DATA.find(q=>W.identity(q)===k));
  if(pool.some(q=>!q))return;
  // A random/weak subset must never award a whole category medal.
  if(![...new Set(pool.map(groupKey))].every(k=>GROUPS.get(k).every(q=>se.queue.includes(W.identity(q)))))return;
  awardSelectedMedals();save();pool=[];
 }
 $('known').onclick=()=>guarded(async()=>{const result=await W.act(se.id,shownIndex,'known');se=result.session;if(result.changed)syncNormal(true);display();});
 $('showAnswer').onclick=()=>guarded(async()=>{if($('answer').classList.contains('hidden')){se=(await W.act(se.id,shownIndex,'reveal')).session;}showAnswer();});
 $('showExplanation').onclick=()=>guarded(async()=>{if(currentExplanationSrc)se=(await W.act(se.id,shownIndex,'reveal')).session;showExplanation();});
 $('next').onclick=()=>guarded(async()=>{
  const r=se.responses[se.queue[shownIndex]];if(!r?.known&&!r?.seen){se=(await W.act(se.id,shownIndex,'reveal')).session;showAnswer();return;}
  const result=await W.act(se.id,shownIndex,'next');se=result.session;
  if(result.changed){syncNormal(false);if(se.completed)medals();}
  display();
 });
 $('back').onclick=home;
 try{if(requested!=='select'){se=W.read().session;if(!se||se.id!==requested)throw Error('対象のセットがありません。冬休みクエストから開き直してください。');display();}}catch(e){showReviewMessage(e.message);$('back').onclick=home;fail(e);}
})();
