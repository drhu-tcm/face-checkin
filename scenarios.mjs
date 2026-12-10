export const scenarios = {
  age:{name:"歲月變化",targets:["眼周細紋稍微明顯","整體歲月感略為增加"]},
  contour:{name:"減重輪廓",targets:["下顎線稍微清楚一點","雙頰看起來稍瘦"]},
  combined:{name:"歲月＋減重",targets:["眼周歲月感與下顎輪廓","細紋與雙頰輪廓"]},
  maintain:{name:"維持現在的樣子",targets:["完整保留現在的外觀"]},
  care:{name:"日常保養感",targets:["柔和光澤，保留皮膚紋理"]},
  light:{name:"光線比較",targets:["柔和側光","較明亮的正面光"]}
};
export const features = {cheeks:"雙頰飽滿度",smile:"原本的笑紋",eyes:"眼周紋理"};
export function describeGoal(mode, target, keep) {
  if (mode === "maintain") return "我喜歡目前的外觀，希望保留現在的樣子。";
  const kept = keep.map(key => features[key]).filter(Boolean);
  return "我想看看「" + target + "」的樣子。" + (kept.length ? "我想保留" + kept.join("、") + "。" : "");
}
