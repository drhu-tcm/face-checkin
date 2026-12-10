import {scenarios,features,describeGoal} from "./scenarios.mjs";
import {readPhoto,linkSlider} from "./photos.mjs";
import {requestAI,apiOrigin} from "./api.mjs?v=20261208-1";
const el = id => document.getElementById(id);
const sample = key => "./assets/" + key + ".webp";
const image = (src,alt="") => Object.assign(document.createElement("img"),{src,alt});
const options = (node,entries) => node.replaceChildren(...entries.map(([value,text]) => new Option(text,value)));
export function initExperience({show,report,sourceFacts,saveGoal,saveText}) {
  let personal = "", original = "", goal = "", draft = "";
  let activeRequest, sequence = 0;
  const onlineAI = Boolean(apiOrigin);
  for (const info of document.querySelectorAll(".ai-availability")) info.hidden = onlineAI;
  el("text-consent").disabled = !onlineAI;
  const photoVersion = {portrait:0,first:0,last:0};
  const resetSlider = linkSlider("swipe"), resetFollowSlider = linkSlider("follow-swipe");
  const useOwn = () => document.querySelector('input[name="source"]:checked').value === "personal";
  const keep = () => Array.from(el("keep-features").querySelectorAll("input:checked"),n=>n.value);
  const selectedMode = () => el("sim-mode").value;
  const checkedText = () => el("text-consent").checked;
  function invalidate() {
    sequence++;
    activeRequest?.abort();
    activeRequest = undefined;
  }
  function startCall() {
    invalidate();
    const controller = new AbortController();
    activeRequest = controller;
    return {id:sequence,controller};
  }
  function clearImg(node) {node.removeAttribute("src");node.hidden = true;}
  function syncSimulation() {
    const own = useOwn();
    const usesAI = own && selectedMode() !== "maintain";
    el("personal-source").hidden = !own;
    el("photo-consent-box").hidden = !usesAI || !onlineAI;
    el("render-sim").disabled = own && (!personal || (usesAI && (!onlineAI || !el("photo-consent").checked)));
    el("render-sim").textContent = usesAI && !onlineAI ? "個人 AI 尚未開放" : !own ? "查看範例模擬" : usesAI ? "產生個人模擬" : "查看原照";
  }
  function refreshTargets() {
    const mode = scenarios[selectedMode()];
    options(el("sim-target"), mode.targets.map(t=>[t,t]));
    el("keep-features").hidden = selectedMode() === "maintain";
    syncPreservedFeatures();
  }
  function syncPreservedFeatures() {
    const inputs = el("keep-features").querySelectorAll("input");
    for (const input of inputs) {
      // A single area cannot be both changed and preserved in the same image.
      input.disabled = (input.value === "cheeks" && el("sim-target").value.includes("雙頰")) ||
        (input.value === "eyes" && el("sim-target").value.includes("眼周"));
      if (input.disabled) input.checked = false;
    }
  }
  function syncSettings() {
    invalidate();el("sim-status").textContent="";el("photo-consent").checked=false;
    syncSimulation();
  }
  options(el("sim-mode"),Object.entries(scenarios).map(([k,v])=>[k,v.name]));
  el("sim-mode").value="contour";
  for (const [key,text] of Object.entries(features)) {
    const label=document.createElement("label"),control=document.createElement("input");
    label.className="pill";control.type="checkbox";control.value=key;control.checked=key!=="eyes";
    label.append(control,document.createTextNode(" "+text));el("keep-features").append(label);
  }
  refreshTargets();
  el("sim-mode").onchange=()=>{refreshTargets();syncSettings();};
  el("sim-target").onchange=()=>{
    syncPreservedFeatures();
    syncSettings();
  };
  el("keep-features").onchange=syncSettings;
  for (const node of document.querySelectorAll('input[name="source"]')) node.onchange=syncSettings;
  el("photo-consent").onchange=()=>{invalidate();syncSimulation();};
  el("portrait-file").onchange=async event=>{
    const id=++photoVersion.portrait;
    personal="";clearImg(el("portrait-preview"));syncSettings();
    if (!event.target.files[0]) return;
    try {
      const pixels=await readPhoto(event.target.files[0]);if(id!==photoVersion.portrait)return;
      personal=pixels;el("portrait-preview").src=pixels;el("portrait-preview").hidden=false;
    } catch (e) {if(id===photoVersion.portrait)el("sim-status").textContent=e.message;}
    syncSimulation();
  };
  function sampleLayers(mode,target,kept) {
    const presets={age:"age",contour:"contour",combined:"contour",maintain:"base",care:"glow",light:"base"};
    const base=image(sample(presets[mode]));const layers=[base];
    if(mode==="combined"){
      const upper=image(sample("age"));upper.style.maskImage="linear-gradient(black 43%, transparent 69%)";layers.push(upper);
    }
    if(mode==="light")base.style.filter=target.includes("正面")?"brightness(1.1)":"brightness(.92) contrast(1.08)";
    if(mode==="light"&&target.includes("側光")){
      const shade=document.createElement("div");shade.className="layer";shade.style.background="linear-gradient(110deg, #fff7 0%, transparent 43%, #211a1a44 100%)";layers.push(shade);
    }
    const masks={
      cheeks:"radial-gradient(ellipse 14% 14% at 31% 59%, black 50%, transparent),radial-gradient(ellipse 14% 14% at 69% 59%, black 50%, transparent)",
      eyes:"radial-gradient(ellipse 30% 11% at 50% 45%, black 60%, transparent)",
      smile:"radial-gradient(ellipse 20% 11% at 50% 67%, black 45%, transparent)"
    };
    if (["age","contour","combined","care"].includes(mode)) {
      const region=target.includes("下顎")?"linear-gradient(transparent 43%,black 75%)":target.includes("眼周")&&mode==="age"?"radial-gradient(ellipse 43% 22% at 50% 47%, black 55%, transparent)":null;
      if(region){base.style.maskImage=region;layers.unshift(image(sample("base")));}
      for(const key of kept){const region=image(sample("base"));region.style.maskImage=masks[key];layers.push(region);}
    }
    return layers;
  }
  el("try-sim").onclick=()=>{show("sim");syncSimulation();};
  el("change-sim").onclick=()=>{show("sim");syncSimulation();};
  el("render-sim").onclick=async()=>{
    const mode=selectedMode(), target=el("sim-target").value, kept=keep(), own=useOwn();
    const call=startCall();
    const timer=setTimeout(()=>call.controller.abort(),120000);
    el("render-sim").disabled=true;
    try{
      original=own?personal:sample("base");
      let layers;
      if(!own)layers=sampleLayers(mode,target,kept);
      else if(mode==="maintain")layers=[image(original)];
      else{
        if(!onlineAI||!el("photo-consent").checked||!personal)return;
        el("sim-status").textContent="正在產生模擬，請稍候。";
        const data=await requestAI("/simulate",{photo:original,mode,target,keep:kept,consent:true},call.controller.signal);
        if(typeof data.image!=="string"||!/^data:image\/(png|jpeg|webp);base64,/.test(data.image))throw new Error("未取得可顯示的模擬圖片。");
        layers=[image(data.image)];
      }
      if(call.id!==sequence)return;
      goal=describeGoal(mode,target,kept);
      el("sim-description").textContent=goal;
      el("sim-caption").textContent=mode==="maintain"?"維持原貌":own?"AI 情境模擬":"範例外觀示意";
      el("after-stage").replaceChildren(...layers);el("before-stage").src=original;
      el("sim-status").textContent="";resetSlider();show("compare");
    }catch(e){if(call.id===sequence)el("sim-status").textContent=e.name==="AbortError"?"等待逾時，請稍後再試。":e.message;}
    finally{clearTimeout(timer);if(call.id===sequence)syncSimulation();}
  };
  el("attach-goal").onclick=()=>{saveGoal(goal);report();};
  const openText=()=>{
    invalidate();draft="";el("draft-box").hidden=true;el("ai-status").textContent="";
    el("text-consent").checked=false;el("generate-text").disabled=true;
    el("ai-source").textContent=sourceFacts().map(row=>row.label+"："+row.text).join("\n");
    show("ai");
  };
  el("try-ai").onclick=openText;
  el("text-consent").onchange=()=>{invalidate();draft="";el("draft-text").value="";el("ai-status").textContent="";el("draft-box").hidden=true;el("generate-text").disabled=!checkedText();};
  el("generate-text").onclick=async()=>{
    if(!onlineAI||!checkedText())return;
    const call=startCall(),timer=setTimeout(()=>call.controller.abort(),40000);
    el("generate-text").disabled=true;el("draft-box").hidden=true;draft="";el("ai-status").textContent="正在整理文字…";
    try{
      const data=await requestAI("/summary",{facts:sourceFacts(),consent:true},call.controller.signal);
      if(call.id!==sequence)return;
      if(typeof data.text!=="string"||!data.text.trim())throw new Error("未取得草稿，請使用原始摘要。");
      draft=data.text.trim();el("draft-text").value=draft;el("confirm-draft").disabled=false;el("draft-box").hidden=false;el("ai-status").textContent="";
    }catch(e){if(call.id===sequence)el("ai-status").textContent=e.name==="AbortError"?"等待逾時，仍可使用原始摘要。":e.message;}
    finally{clearTimeout(timer);if(call.id===sequence)el("generate-text").disabled=!checkedText();}
  };
  el("draft-text").oninput = () => {
    draft = el("draft-text").value.trim();
    el("confirm-draft").disabled = !draft;
  };
  el("confirm-draft").onclick=()=>{if(draft&&checkedText()){saveText(draft);invalidate();report(true);}};
  el("original-only").onclick=()=>{invalidate();saveText("");report(true);};
  for(const btn of document.querySelectorAll(".go-report"))btn.onclick=()=>{invalidate();report();};
  let enteredFromHome = false;
  function openFollow(fromHome) {
    enteredFromHome = fromHome;
    el("exit-follow").textContent = fromHome ? "清除照片並返回首頁" : "返回摘要";
    show("follow");
  }
  el("try-follow").onclick = () => openFollow(false);
  el("home-follow").onclick = () => openFollow(true);
  el("exit-follow").onclick = () => {
    if (!enteredFromHome) return report();
    clearFollow();
    show("intro");
    el("home-follow").focus();
  };
  function refreshFollow(){
    const first=el("first-preview"),last=el("last-preview"),a=el("first-date").value,b=el("last-date").value;
    const wrong=a&&b&&a>b;
    el("follow-swipe-box").hidden=first.hidden||last.hidden||!a||!b||wrong;
    if(wrong)el("follow-status").textContent="本次拍攝日期應等於或晚於首次日期。";
    if(el("follow-swipe-box").hidden)return;
    el("follow-old").src=first.src;el("follow-new").src=last.src;
    el("first-caption").textContent="首次實照　"+a;el("last-caption").textContent="本次實照　"+b;resetFollowSlider();
  }
  for(const key of ["first","last"]){
    el(key+"-date").oninput=()=>{el("follow-status").textContent="";refreshFollow();};
    el(key+"-file").onchange=async e=>{
      const id=++photoVersion[key],preview=el(key+"-preview");clearImg(preview);
      el("follow-status").textContent="";refreshFollow();
      if(!e.target.files[0])return;
      try{const result=await readPhoto(e.target.files[0]);if(id!==photoVersion[key])return;preview.src=result;preview.hidden=false;}
      catch(err){if(id===photoVersion[key])el("follow-status").textContent=err.message;}
      refreshFollow();
    };
  }
  function clearFollow(){
    for(const key of ["first","last"]){
      photoVersion[key]++;el(key+"-file").value="";el(key+"-date").value="";clearImg(el(key+"-preview"));
    }
    for(const key of ["follow-old","follow-new"])el(key).removeAttribute("src");
    el("follow-status").textContent="";el("follow-swipe-box").hidden=true;
  }
  el("clear-follow").onclick=clearFollow;
  return function reset(){
    invalidate();clearFollow();photoVersion.portrait++;personal=original=goal=draft="";
    el("portrait-file").value="";clearImg(el("portrait-preview"));el("photo-consent").checked=false;
    el("text-consent").checked=false;el("ai-source").textContent="";el("draft-text").value="";
    el("before-stage").removeAttribute("src");el("after-stage").replaceChildren();
    document.querySelector('input[name="source"][value="sample"]').checked=true;
    el("sim-mode").value="contour";refreshTargets();
    for(const input of el("keep-features").querySelectorAll("input"))input.checked=input.value!=="eyes";
    el("sim-status").textContent="";
  };
}
