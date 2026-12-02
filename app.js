(() => {
  const $ = (id) => document.getElementById(id);
  const instruments = [
    {id:"piano",name:"Piano",icon:"🎹",type:"keys",color:"#9b7bff"},
    {id:"trumpet",name:"Trumpet",icon:"🎺",type:"brass",color:"#e5a64d"},
    {id:"guitar",name:"Electric guitar",icon:"🎸",type:"guitar",color:"#55bd91"},
    {id:"acoustic",name:"Acoustic guitar",icon:"🪕",type:"pluck",color:"#d58a5a"},
    {id:"bass",name:"Bass",icon:"🎸",type:"bass",color:"#58a8d5"},
    {id:"drums",name:"Drums",icon:"🥁",type:"drums",color:"#e2768c"},
    {id:"violin",name:"Violin",icon:"🎻",type:"strings",color:"#c58bdd"},
    {id:"flute",name:"Flute",icon:"🪈",type:"wind",color:"#65c5c9"},
    {id:"sax",name:"Saxophone",icon:"🎷",type:"brass",color:"#d4bd68"}
  ];
  const pitchNames = ["C5","B4","A#4","A4","G#4","G4","F#4","F4","E4","D#4","D4","C#4"];
  const midiNotes = [72,71,70,69,68,67,66,65,64,63,62,61];
  const state = {
    tracks: instruments.slice(0,6).map((instrument) => ({...instrument,muted:false,notes:[],steps:[],clips:[]})),
    selected:"piano",mode:"notes",playing:false,loop:true,tempo:110,master:.75,project:"Untitled project",
    audio:null,masterNode:null,playTimer:null,startedAt:0,playhead:0,toastTimer:null
  };
  const track = (id=state.selected) => state.tracks.find(t=>t.id===id);
  const toast = (message) => { $("toast").textContent=message; $("toast").classList.add("show"); clearTimeout(state.toastTimer); state.toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200); };
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function renderInstrumentList(){
    $("instrumentList").innerHTML=state.tracks.map(t=>`<div class="instrument-item ${t.id===state.selected?"active":""}" data-track="${t.id}" role="button" tabindex="0"><span class="instrument-icon">${t.icon}</span><span class="instrument-name">${escapeHtml(t.name)}</span><button class="mute-button ${t.muted?"muted":""}" data-mute="${t.id}" title="${t.muted?"Unmute":"Mute"}">${t.muted?"M":"◖"}</button></div>`).join("");
    $("activeTrackCount").textContent=state.tracks.filter(t=>!t.muted).length;
    $("patternCount").textContent=state.tracks.reduce((n,t)=>n+(t.notes.length||t.steps.length?1:0),0);
  }
  function renderRuler(){ $("ruler").innerHTML=Array.from({length:16},(_,i)=>`<span>${i+1}</span>`).join(""); }
  function renderArrangement(){
    $("arrangementTracks").innerHTML=state.tracks.map(t=>{
      const clips=Array.from({length:16},(_,i)=>`<button class="timeline-cell" data-add-clip="${t.id}" data-at="${i}" aria-label="Add ${escapeHtml(t.name)} pattern at bar ${i+1}"></button>`).join("");
      const clip=t.clips.map(c=>`<button class="clip" data-edit-clip="${t.id}" data-clip="${c.id}" style="--clip-color:${t.color};left:calc(${c.start}/16 * 100% + 3px);width:calc(${Math.min(4,16-c.start)}/16 * 100% - 6px)" title="Double-click to edit pattern">${t.icon} ${escapeHtml(t.name)} · Pattern</button>`).join("");
      return `<div class="track-row"><div class="track-meta" data-select-track="${t.id}"><span class="instrument-icon">${t.icon}</span><div><strong>${escapeHtml(t.name)}</strong><small>${t.muted?"Muted":"Pattern track"}</small></div></div><div class="track-timeline">${clip}</div></div>`;
    }).join("");
    document.querySelectorAll(".track-row").forEach((row,i)=>{row.querySelector(".track-timeline").insertAdjacentHTML("afterbegin",Array.from({length:16},(_,j)=>`<button class="timeline-cell" data-add-clip="${state.tracks[i].id}" data-at="${j}" aria-label="Add pattern at bar ${j+1}"></button>`).join(""));});
    $("songLength").textContent="16 bars";
  }
  function renderEditor(){
    const t=track(); if(!t)return;
    $("editorTitle").textContent=t.name; $("editorSubtitle").textContent="This pattern belongs to "+t.name+". It plays together with your other instrument tracks.";
    $("selectedInstrumentChip").textContent=t.icon+" "+t.name;
    $("editorMode").value=state.mode;
    $("pianoRollWrap").classList.toggle("hidden",state.mode!=="notes");
    $("stepEditor").classList.toggle("hidden",state.mode!=="blocks");
    $("pitchLabels").innerHTML=pitchNames.map(n=>`<span>${n}</span>`).join("");
    $("noteGrid").innerHTML=Array.from({length:12},(_,r)=>Array.from({length:16},(_,s)=>{const on=t.notes.some(n=>n.row===r&&n.step===s);return `<button class="note-cell ${on?"on":""}" data-note-row="${r}" data-note-step="${s}" aria-label="Toggle ${pitchNames[r]} step ${s+1}"></button>`;}).join("")).join("");
    const labels=["Kick","Snare","Closed hat","Open hat","Clap","Low tom","High tom","Percussion"];
    $("stepLabels").innerHTML=labels.map(n=>`<span>${n}</span>`).join("");
    $("stepGrid").innerHTML=Array.from({length:8},(_,r)=>Array.from({length:16},(_,s)=>{const on=t.steps.some(n=>n.row===r&&n.step===s);return `<button class="step-cell ${on?"on":""}" data-step-row="${r}" data-step-col="${s}" aria-label="Toggle ${labels[r]} step ${s+1}"></button>`;}).join("")).join("");
  }
  function setView(view){
    document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===(view==="editor"?"editorView":"arrangementView")));
    document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  }
  function selectTrack(id){if(!track(id))return;state.selected=id;renderInstrumentList();renderEditor();setView("editor");}
  function ensureAudio(){
    if(!state.audio){const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx){toast("Web Audio is not supported in this browser.");return false;}state.audio=new Ctx();state.masterNode=state.audio.createGain();state.masterNode.gain.value=state.master;state.masterNode.connect(state.audio.destination);}
    if(state.audio.state==="suspended")state.audio.resume();return true;
  }
  function tone(frequency,when,duration,type,volume){
    if(!ensureAudio())return;
    const ctx=state.audio,gain=ctx.createGain(),osc=ctx.createOscillator();osc.type=type;osc.frequency.setValueAtTime(frequency,when);
    gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),when+.015);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(gain);gain.connect(state.masterNode);osc.start(when);osc.stop(when+duration+.03);
  }
  function drum(row,when){
    const ctx=state.audio,gain=ctx.createGain(),osc=ctx.createOscillator();
    if(row===0){osc.type="sine";osc.frequency.setValueAtTime(130,when);osc.frequency.exponentialRampToValueAtTime(42,when+.13);gain.gain.setValueAtTime(.55,when);gain.gain.exponentialRampToValueAtTime(.001,when+.18);osc.connect(gain);gain.connect(state.masterNode);osc.start(when);osc.stop(when+.2);}
    else {const buffer=ctx.createBuffer(1,ctx.sampleRate*.16,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const noise=ctx.createBufferSource();noise.buffer=buffer;const filter=ctx.createBiquadFilter();filter.type=row===2||row===3?"highpass":"lowpass";filter.frequency.value=row===2||row===3?8500:1800;gain.gain.setValueAtTime(row===2||row===3?.23:.32,when);gain.gain.exponentialRampToValueAtTime(.001,when+.13);noise.connect(filter);filter.connect(gain);gain.connect(state.masterNode);noise.start(when);noise.stop(when+.16);}
  }
  function playNote(t,row,when,stepDuration){
    if(t.type==="drums"){const found=t.steps.find(n=>n.row===row&&n.step===state.playhead%16);if(found)drum(row,when);return;}
    const note=midiNotes[row]||60,frequency=440*Math.pow(2,(note-69)/12);
    const shape=t.type==="brass"?"sawtooth":t.type==="guitar"||t.type==="pluck"?"triangle":t.type==="bass"?"triangle":t.type==="strings"?"sawtooth":t.type==="wind"?"sine":"triangle";
    const vol=t.type==="brass"?.12:t.type==="strings"?.1:t.type==="bass"?.2:.14;
    tone(frequency,when,stepDuration*.83,shape,vol);
  }
  function scheduleStep(globalStep,when){
    state.tracks.forEach(t=>{
      if(t.muted)return;
      const clip=t.clips.find(c=>globalStep>=c.start*4&&globalStep<c.start*4+16);
      if(!clip)return;
      const patternStep=globalStep-clip.start*4;
      if(t.type==="drums"){t.steps.filter(n=>n.step===patternStep).forEach(n=>drum(n.row,when));return;}
      t.notes.filter(n=>n.step===patternStep).forEach(n=>{
        const midi=midiNotes[n.row]||60,freq=440*Math.pow(2,(midi-69)/12);
        const type=t.type==="brass"?"sawtooth":t.type==="guitar"||t.type==="pluck"||t.type==="bass"?"triangle":t.type==="strings"?"sawtooth":"sine";
        tone(freq,when,.42,type,t.type==="brass"?.1:t.type==="bass"?.17:.12);
      });
    });
  }
  function stopPlayback(){state.playing=false;clearInterval(state.playTimer);state.playTimer=null;if(state.audio){state.audio.close();state.audio=null;state.masterNode=null;}$("playButton").textContent="▶";$("playState").textContent="READY";$("timeDisplay").textContent="00:00";}
  function startPlayback(){
    if(state.playing){stopPlayback();return;}if(!ensureAudio())return;
    state.playing=true;state.playhead=0;state.startedAt=Date.now();$("playButton").textContent="Ⅱ";$("playState").textContent="PLAYING";
    const tick=()=>{if(!state.playing)return;const stepMs=60000/state.tempo;const elapsed=Date.now()-state.startedAt;const step=Math.floor(elapsed/stepMs);if(step!==state.playhead){state.playhead=step;if(step>=64){if(state.loop){state.startedAt=Date.now();state.playhead=0;}else{stopPlayback();return;}}scheduleStep(state.playhead%64,state.audio.currentTime+.015);}const seconds=Math.floor(elapsed/1000);$("timeDisplay").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");};
    scheduleStep(0,state.audio.currentTime+.02);state.playTimer=setInterval(tick,20);
  }
  function toggleNote(row,step){const t=track();const i=t.notes.findIndex(n=>n.row===row&&n.step===step);if(i>=0)t.notes.splice(i,1);else t.notes.push({row,step});renderEditor();}
  function toggleStep(row,step){const t=track();const i=t.steps.findIndex(n=>n.row===row&&n.step===step);if(i>=0)t.steps.splice(i,1);else t.steps.push({row,step});renderEditor();}
  function saveProject(){const data={version:1,project:state.project,tempo:state.tempo,mode:state.mode,tracks:state.tracks};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(state.project.toLowerCase().replace(/[^a-z0-9]+/g,"-")||"kalan-sounds-project")+".json";a.click();URL.revokeObjectURL(url);toast("Project file downloaded.");}
  function loadProject(data){if(!data||!Array.isArray(data.tracks))throw new Error("Invalid project");state.project=data.project||"Untitled project";state.tempo=data.tempo||110;state.mode=data.mode||"notes";state.tracks=data.tracks;state.selected=state.tracks[0]?.id||"piano";$("tempo").value=state.tempo;$("projectTitle").textContent=state.project;renderInstrumentList();renderArrangement();renderEditor();}
  function exportWav(){toast("WAV export is coming in a future version. Save your editable project for now.");}
  function addInstrument(){const available=instruments.find(i=>!state.tracks.some(t=>t.id===i.id));if(!available){toast("All available instruments are already in your studio.");return;}state.tracks.push({...available,muted:false,notes:[],steps:[],clips:[]});selectTrack(available.id);renderArrangement();toast(available.name+" added.");}
  document.addEventListener("click",e=>{
    const mute=e.target.closest("[data-mute]");if(mute){e.stopPropagation();const t=track(mute.dataset.mute);t.muted=!t.muted;renderInstrumentList();renderArrangement();return;}
    const item=e.target.closest("[data-track]");if(item){selectTrack(item.dataset.track);return;}
    const note=e.target.closest("[data-note-row]");if(note){toggleNote(Number(note.dataset.noteRow),Number(note.dataset.noteStep));return;}
    const step=e.target.closest("[data-step-row]");if(step){toggleStep(Number(step.dataset.stepRow),Number(step.dataset.stepCol));return;}
    const add=e.target.closest("[data-add-clip]");if(add){const t=track(add.dataset.addClip),start=Number(add.dataset.at);if(!t.clips.some(c=>c.start===start))t.clips.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),start});renderArrangement();toast(t.name+" pattern added to arrangement.");return;}
    const edit=e.target.closest("[data-edit-clip]");if(edit){selectTrack(edit.dataset.editClip);return;}
    const select=e.target.closest("[data-select-track]");if(select){selectTrack(select.dataset.selectTrack);return;}
    const nav=e.target.closest("[data-view]");if(nav){setView(nav.dataset.view);if(nav.dataset.view==="editor")renderEditor();}
  });
  $("playButton").addEventListener("click",startPlayback);$("stopButton").addEventListener("click",stopPlayback);
  $("loopButton").addEventListener("click",()=>{state.loop=!state.loop;$("loopButton").style.color=state.loop?"var(--cyan)":"#9299ad";toast(state.loop?"Loop enabled":"Loop disabled");});
  $("tempo").addEventListener("change",e=>{state.tempo=Math.max(50,Math.min(220,Number(e.target.value)||110));e.target.value=state.tempo;});
  $("masterVolume").addEventListener("input",e=>{state.master=Number(e.target.value)/100;if(state.masterNode)state.masterNode.gain.value=state.master;});
  $("editorMode").addEventListener("change",e=>{state.mode=e.target.value;renderEditor();});
  $("clearPattern").addEventListener("click",()=>{const t=track();t.notes=[];t.steps=[];renderEditor();toast(t.name+" pattern cleared.");});
  $("previewPattern").addEventListener("click",()=>{if(!state.playing)startPlayback();else stopPlayback();});
  $("addTrack").addEventListener("click",addInstrument);
  $("addPattern").addEventListener("click",()=>{const t=track();t.clips.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),start:0});renderArrangement();toast(t.name+" pattern added.");});
  $("saveProject").addEventListener("click",saveProject);$("exportProject").addEventListener("click",exportWav);
  $("renameProject").addEventListener("click",()=>{const name=prompt("Name your project:",state.project);if(name&&name.trim()){state.project=name.trim();$("projectTitle").textContent=state.project;}});
  $("projectTitle").addEventListener("click",()=>{$("renameProject").click();});
  $("projectTitle").style.cursor="pointer";
  renderInstrumentList();renderRuler();renderArrangement();renderEditor();
  window.addEventListener("beforeunload",()=>{if(state.audio)state.audio.close();});
})();