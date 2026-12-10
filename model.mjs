export const questions = [
  {
    key: "weight", label: "最近一個月的體重變化", title: "最近一個月，你的體重變化是多少？",
    hint: "單選。請和一個月前的體重比較。",
    options: [
      ["steady", "持平或增加"], ["under3", "有減少，但未滿 3 公斤"],
      ["under5", "減少 3 公斤至未滿 5 公斤"], ["atleast5", "減少 5 公斤以上"],
      ["unsure", "不確定或沒有量體重"]
    ]
  },
  {
    key: "face", label: "我觀察到的臉部變化", title: "最近照鏡子或看照片時，你注意到哪些臉部變化？",
    hint: "可複選。只勾選自己實際觀察到的項目。",
    multiple: true, exclusive: ["none", "unsure"],
    options: [
      ["none", "沒有明顯變化"], ["complexion", "氣色看起來較暗沉"],
      ["cheeks", "臉頰看起來比以前凹"], ["eyes", "眼下凹陷或淚溝較明顯"],
      ["folds", "法令紋比以前明顯"], ["outline", "臉部輪廓看起來較鬆"],
      ["other", "有其他變化，想當面說明"], ["unsure", "不確定或還沒留意"]
    ]
  },
  {
    key: "method", label: "目前的體重管理方式", title: "你目前用哪些方式管理體重？",
    hint: "可複選。選出符合近況的方式。",
    multiple: true, exclusive: ["none", "skip"],
    options: [
      ["diet", "調整飲食內容或份量"], ["activity", "增加運動或日常活動"],
      ["meals", "斷食或減少餐次"], ["medication", "使用減重藥物或針劑"],
      ["other", "其他方式"], ["none", "目前沒有特別管理"], ["skip", "暫不回答"]
    ]
  },
  {
    key: "habits", label: "最近的生活習慣", title: "最近一個月，哪些情況符合你的生活？",
    hint: "可複選。可勾選不同面向的近況。",
    multiple: true, exclusive: ["none", "skip"],
    options: [
      ["regular", "睡眠大致規律"], ["poorSleep", "常熬夜或睡不好"],
      ["stress", "感到壓力較大"], ["water", "喝水比平常少"],
      ["skincare", "有固定的臉部保養習慣"], ["none", "以上皆不符合"], ["skip", "暫不回答"]
    ]
  }
];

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
