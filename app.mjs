import {questions, emptyAnswers, choose, summarize, areaGroups} from "./model.mjs?v=20261217-1";

import {initAlign} from "./align.mjs?v=20261218-5";
import {regions,sides,mapFace,togglePoint} from "./face.mjs?v=20261211-1";
import {topics,formatVisitSummary,makeSummaryFile} from "./visit.mjs";
import {apiOrigin} from "./api.mjs?v=20261208-1";
import {initExperience} from "./experience.mjs?v=20261208-1";

const byId = id => document.getElementById(id);
let answers = emptyAnswers();
let step = 0;
let facePick = false;
let completedOn = "";
let locations = {};
let goal = "", approved = "";
const note = () => byId("own-words").value.trim();
const aiAvailable = Boolean(apiOrigin.trim());
byId("consultation-note").textContent = "";
byId("try-ai").hidden = !aiAvailable;
const marked = () => Object.keys(locations);
function faceLabels() {
  const marks = marked().map(k => (locations[k] && locations[k] !== "unspecified" ? sides[locations[k]] : "") + regions[k].name);
  return questions[1].options.filter(([id]) => answers[1].includes(id)).map(([id,t]) =>
    marks.length ? t + "（在意部位：" + marks.join("、") + "）" : t);
}
function sourceFacts() {
  const items=summarize(answers).map(row=>({key:row.key,label:row.label,text:row.key==="face"?faceLabels().join("、"):row.values.join("、")}));
  if(note())items.push({key:"note",label:"我想補充",text:note()});
  return items;
}
for (const topic of topics) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.value = topic;
  label.append(input, document.createTextNode(topic));
  byId("topic-options").append(label);
}
function visitQuestions() {
  const selected = [...byId("topic-options").querySelectorAll("input:checked")].map(node => node.value);
  const extra = byId("visit-note").value.trim();
  return extra ? [...selected, extra] : selected;
}
let exportUrl;
function syncVisit() {
  const questions = visitQuestions();
  byId("visit-questions").replaceChildren(...questions.map(q => {
    const item = document.createElement("li");
    item.textContent = q;
    return item;
  }));
  byId("visit-display").hidden = !questions.length;
  byId("download-status").textContent = "";
  if (exportUrl) URL.revokeObjectURL(exportUrl);
  exportUrl = undefined;
  const file = completedOn && makeSummaryFile(formatVisitSummary({date:completedOn,facts:sourceFacts(),goal,approved,questions}),completedOn);
  for (const link of document.querySelectorAll(".export-summary")) {
    if (file) {link.href = file.url; link.download = file.name;}
    else link.removeAttribute("href");
  }
  if (file) exportUrl = file.url;
  syncLine();
}
const lineId = "%40343gqqwi";
function lineText(simGoal) {
  const lines = ["胡醫師您好，我填了臉部變化自評："];
  for (const f of sourceFacts()) if (f.text) lines.push("・" + f.label + "：" + f.text);
  const g = simGoal || goal;
  if (g) lines.push("・想了解的外觀情境：" + g);
  const qs = visitQuestions();
  if (qs.length) lines.push("・想問醫師：" + qs.join("；"));
  lines.push(qs.some(q => q.includes("美顏針")) ? "麻煩醫師了，謝謝！" : "想了解美顏針是否適合我，謝謝！");
  let text = lines.join("\n");
  if (text.length > 480) text = text.slice(0, 478) + "…";
  return "https://line.me/R/oaMessage/" + lineId + "/?" + encodeURIComponent(text);
}
function syncLine() { byId("line-summary").href = lineText(); }
byId("line-sim").addEventListener("click", () => {
  byId("line-sim").href = lineText(byId("sim-description").textContent.trim());
});
byId("visit-editor").addEventListener("input", syncVisit);
for (const link of document.querySelectorAll(".export-summary")) {
  link.onclick = () => {
    byId("download-status").textContent = "已建立文字檔供下載，請在裝置的下載項目中查看。";
  };
}
byId("remove-goal").onclick = () => {goal = "";report();};
const resetExperience = initExperience({show,report,sourceFacts,saveGoal:s=>{goal=s;},saveText:s=>{approved=s;}});
function syncFace() {
  const isFace=step===1&&facePick;
  byId("face-detail").hidden=!isFace;
  if(!isFace)return;
  const updateMap=()=>mapFace(byId("pick-map"),marked(),locations,(key,side)=>{
    const next=togglePoint(locations[key]==="unspecified"?undefined:locations[key],side);
    if(next)locations[key]=next;else delete locations[key];
    if(next&&!areaGroups[answers[1][0]]){
      const group=Object.keys(areaGroups).find(g=>areaGroups[g].includes(key));
      if(group)answers[1]=[group];
    }
    approved="";syncChoices();
  });
  updateMap();
  const nodes=marked().map(key=>{
    const label=document.createElement("label"),select=document.createElement("select");
    label.append(regions[key].name+"的位置");
    for(const [value,text] of Object.entries(sides))select.add(new Option(text,value));
    select.value=locations[key]||"unspecified";select.onchange=()=>{locations[key]=select.value;approved="";updateMap();};
    label.append(select);return label;
  });
  byId("side-fields").replaceChildren(...nodes);
}
byId("own-words").addEventListener("input",()=>{approved="";});

const quickStates = {
  age:{name:"疲憊沒精神",desc:"睡不好、壓力大的時候，眼周與法令紋看起來更明顯，氣色也比較暗。"},
  contour:{name:"瘦下來的輪廓",desc:"體重下降後，下顎線比較清楚，雙頰看起來稍瘦。"},
  glow:{name:"透亮有光澤",desc:"氣色透亮、膚況有光澤的樣子。"}
};
let quickKey = "age";
function setQuick(k) {
  quickKey = k;
  const swap = k === "age";
  const state = {src:"assets/" + k + ".webp", name:quickStates[k].name};
  const now = {src:"assets/base.webp", name:"現在"};
  const [L, R] = swap ? [state, now] : [now, state];
  byId("ba-left").src = L.src; byId("ba-left").alt = "範例臉：" + L.name; byId("cap-left").textContent = L.name;
  byId("ba-after").src = R.src; byId("ba-after").alt = "範例臉：" + R.name; byId("ba-cap").textContent = R.name;
  byId("cap-left").className = swap ? "cap-state" : "cap-now";
  byId("ba-cap").className = swap ? "cap-now" : "cap-state";
  byId("ba-left").parentElement.classList.toggle("is-state", swap);
  byId("ba-after").parentElement.classList.toggle("is-state", !swap);
  byId("ba-desc").textContent = quickStates[k].desc;
  for (const b of document.querySelectorAll(".ba-tabs button")) b.setAttribute("aria-pressed", String(b.dataset.k === k));
}
for (const b of document.querySelectorAll(".ba-tabs button")) b.addEventListener("click", () => setQuick(b.dataset.k));
byId("try-sim").onclick = () => { setQuick(quickKey); show("quick"); };
byId("quick-back").addEventListener("click", () => report());
byId("line-quick").addEventListener("click", () => {
  byId("line-quick").href = lineText("我看了「" + quickStates[quickKey].name + "」的範例，想聊聊");
});

function show(id) {
  for (const name of ["intro","quiz","result","quick","sim","compare","ai","follow"]) byId(name).hidden = name !== id;
  window.scrollTo(0, 0);
  if (!["intro","quiz","result"].includes(id)) byId(id).querySelector("h1")?.focus({preventScroll:true});
}

function focusTitle(id) {
  byId(id).focus({preventScroll: true});
}

function showQuestion(index, pick = false) {
  step = index;
  facePick = pick && index === 1;
  show("quiz");
  const q = questions[index];
  byId("question-title").textContent = facePick ? "標記你在意的部位" : q.title;
  byId("hint").textContent = facePick ? "點臉圖上的點可以取消或加回部位，也可以用下方選單設定左、右側。" : q.hint;
  byId("choices").hidden = facePick;
  byId("step").textContent = "第 " + (index + 1) + " 題，共 " + questions.length + " 題";
  Array.from(byId("track").children).forEach((bar, i) => bar.classList.toggle("filled", i <= index));
  byId("back").hidden = index === 0 && !facePick;
  byId("next").textContent = index === questions.length - 1 ? "查看本次摘要" : "下一題";
  const options = q.options.map(([id, label], n) => {
    const option = document.createElement("label");
    option.className = "choice";
    const letter = document.createElement("b");
    letter.className = "letter";
    letter.textContent = "ABCDEFGH"[n];
    letter.setAttribute("aria-hidden", "true");
    const control = document.createElement("input");
    control.type = q.multiple ? "checkbox" : "radio";
    control.name = q.key;
    control.value = id;
    const text = document.createElement("span");
    text.textContent = label;
    option.append(control, letter, text);
    return option;
  });
  byId("choices").replaceChildren(...options);
  syncChoices();
  focusTitle("question-title");
}

function syncChoices() {
  for (const input of byId("choices").querySelectorAll("input")) {
    input.checked = answers[step].includes(input.value);
  }
  byId("next").disabled = answers[step].length === 0;
  syncFace();
}

function report(doctor = false) {
  show("result");
  const rows = summarize(answers);
  const face = {values:faceLabels()};
  mapFace(byId("report-map"),marked(),locations);
  byId("report-words").textContent=note() ? "我的補充　"+note() : "";
  byId("report-words").hidden=!note();
  byId("goal-text").textContent=goal;
  byId("goal-box").hidden=!goal;
  byId("approved-text").textContent=approved;
  byId("approved-box").hidden=!approved;
  byId("face-values").replaceChildren(...face.values.map(label => {
    const item = document.createElement("li");
    item.textContent = label;
    return item;
  }));
  const context = rows.filter(row => row.key !== "face").map(row => {
    const group = document.createElement("div");
    const title = document.createElement("dt");
    title.textContent = row.label;
    const value = document.createElement("dd");
    value.textContent = row.values.join("、");
    group.append(title, value);
    return group;
  });
  byId("context").replaceChildren(...context);
  byId("date").textContent = completedOn;
  byId("report-kicker").textContent = doctor ? "供醫師閱覽" : "本次自評";
  byId("result-title").textContent = doctor ? "患者自述摘要" : "我的門診摘要";
  byId("report-help").hidden = doctor;
  byId("result").classList.toggle("doctor", doctor);
  byId("result-actions").hidden = doctor;
  byId("restart").hidden = doctor;
  byId("return-visit").hidden = doctor;
  byId("visit-editor").hidden = doctor;
  byId("consultation-note").hidden = doctor;
  byId("remove-goal").hidden = doctor;
  syncVisit();
  byId("doctor-actions").hidden = !doctor;
  byId("pain-tips").hidden = answers[2][0] !== "pain";
  byId("cost-note").hidden = answers[2][0] !== "cost";
  focusTitle("result-title");
}

byId("choices").addEventListener("change", event => {
  approved="";
  if(step===1){
    locations={};
    for(const key of areaGroups[event.target.value]||[])locations[key]="both";
  }
  answers[step] = choose(questions[step], answers[step], event.target.value);
  syncChoices();
});
byId("start").addEventListener("click", () => showQuestion(0));
byId("back").addEventListener("click", () => {
  if (facePick) return showQuestion(1);
  if (step === 2 && areaGroups[answers[1][0]]) return showQuestion(1, true);
  if (step > 0) showQuestion(step - 1);
});
byId("next").addEventListener("click", () => {
  if (!answers[step].length) return;
  if (step === 1 && !facePick && areaGroups[answers[1][0]]) return showQuestion(1, true);
  if (step < questions.length - 1) return showQuestion(step + 1);
  completedOn = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
  report();
});
byId("present").addEventListener("click", () => report(true));
byId("exit-doctor").addEventListener("click", () => report());
byId("edit").addEventListener("click", () => showQuestion(0));
byId("print").addEventListener("click", () => window.print());
function clearSession(restart) {
  if (!window.confirm("清除本次填答、回診問題與照片？這些資料無法復原。")) return;
  answers = emptyAnswers();
  completedOn = "";locations={};goal="";approved="";
  byId("own-words").value="";resetExperience();
  for(const input of byId("topic-options").querySelectorAll("input")) input.checked=false;
  byId("visit-note").value="";byId("visit-editor").open=false;syncVisit();
  for(const id of ["report-words","goal-text","approved-text","face-values","context","report-map","date"])byId(id).replaceChildren();
  if (restart) showQuestion(0);
  else {show("intro");byId("start").focus({preventScroll:true});}
}
byId("restart").addEventListener("click", () => clearSession(true));
byId("finish").addEventListener("click", () => clearSession(false));

initAlign();
