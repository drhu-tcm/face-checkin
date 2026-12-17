export const questions = [
  {
    key: "weight", label: "目前的減重進度", title: "你目前的減重進度到哪個階段了？",
    hint: "單選。",
    options: [
      ["start", "剛起步，準備開始飲食控制或運動"], ["lost3to5", "已經瘦了 3～5 公斤，身邊開始有人發現"],
      ["lost5plus", "狂瘦 5 公斤以上，非常有成就感！"], ["plateau", "體重卡關中，但覺得臉比身體先瘦下來"]
    ]
  },
  {
    key: "face", label: "最在意的臉部變化", title: "最近照鏡子或自拍時，最讓你在意的臉部變化是？",
    hint: "單選。選 C 或 D 後，可在下方臉圖點選或取消在意的部位。",
    options: [
      ["ok", "還好，氣色不錯、沒什麼明顯變化"], ["dull", "膚色暗沉、看起來比較疲憊沒光澤"],
      ["lines", "法令紋、淚溝變明顯，好像老了好幾歲"], ["sag", "臉頰凹陷、輪廓下垂，被問「最近很累嗎？」"]
    ]
  },
  {
    key: "concern", label: "臉部保養最在意的事", title: "如果想為臉部做點保養，你最在意的是？",
    hint: "單選。",
    options: [
      ["pain", "怕痛，對針有點緊張"], ["downtime", "怕紅腫或瘀青，影響上班或見人"],
      ["natural", "想要自然，不要一看就知道有做"], ["cost", "想先了解療程與費用"]
    ]
  },
  {
    key: "habits", label: "保養與作息習慣", title: "平常的保養與作息習慣是？",
    hint: "單選。",
    options: [
      ["good", "規律保養、睡眠充足、水也喝得夠"], ["lateNight", "有在保養，但常熬夜、水喝得不多"],
      ["dry", "保養很隨性，皮膚常覺得乾、緊繃"], ["busy", "幾乎沒時間保養，壓力大又睡不好"]
    ]
  }
];

export const areaGroups = {lines:["eyes","folds"], sag:["cheeks","outline"]};

export function emptyAnswers() {
  return questions.map(() => []);
}

export function choose(question, current, id) {
  if (!question.options.some(([key]) => key === id)) return current;
  if (!question.multiple) return [id];
  if (current.includes(id)) return current.filter(key => key !== id);
  const exclusive = question.exclusive ?? [];
  if (exclusive.includes(id)) return [id];
  return [...current.filter(key => !exclusive.includes(key)), id];
}

export function summarize(answers) {
  return questions.map((question, index) => ({
    key: question.key,
    label: question.label,
    values: question.options.filter(([id]) => answers[index].includes(id)).map(([, label]) => label)
  }));
}
