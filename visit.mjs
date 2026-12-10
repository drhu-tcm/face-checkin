export const topics = [
  "我注意到的臉部變化，回診時可以怎麼追蹤？",
  "減重期間，我可以留意哪些生活習慣？",
  "我想了解日常保養或美顏針是否適合自己。"
];

export function formatVisitSummary({date, facts, goal, approved, questions}) {
  const lines = ["瑞恩中醫診所｜患者自述摘要", date, ""];
  for (const item of facts) lines.push(item.label + "：" + item.text);
  if (goal) lines.push("", "我想討論的外觀情境", goal);
  if (questions.length) lines.push("", "這次想問醫師", ...questions.map(q => "• " + q));
  if (approved) lines.push("", "我確認的 AI 整理", approved);
  lines.push("", "本摘要為患者自述，供門診討論。");
  return lines.join("\n");
}

export function makeSummaryFile(text, date) {
  const blob = new Blob(["\uFEFF", text], {type:"text/plain;charset=utf-8"});
  const stamp = date.replace(/[^\d]+/g, "-").replace(/-$/, "");
  return {url:URL.createObjectURL(blob),name:"瑞恩中醫-門診摘要-" + stamp + ".txt"};
}
