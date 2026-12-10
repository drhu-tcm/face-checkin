export const regions = {
  eyes: {name:"眼下", right:[44,47], left:[71,47]},
  cheeks: {name:"臉頰", right:[36,58], left:[79,58]},
  folds: {name:"法令紋", right:[45,65], left:[69,65]},
  outline: {name:"下顎", right:[36,78], left:[80,78]}
};
export const sides = {unspecified:"未指定方向",right:"右側",left:"左側",both:"雙側"};
export function togglePoint(previous, side) {
  if (previous === "both") return side === "left" ? "right" : "left";
  if (previous === side) return null;
  if (previous === "left" || previous === "right") return "both";
  return side;
}
export function mapFace(container, selected, locations, onPick) {
  const items = [];
  for (const [key,region] of Object.entries(regions)) {
    for (const side of ["right","left"]) {
      const marked = selected.includes(key) && [side,"both"].includes(locations[key]);
      if (!onPick && !marked) continue;
      const point = document.createElement(onPick ? "button" : "span");
      point.className = "face-dot" + (marked ? " active" : "");
      const label = sides[side] + region.name;
      point.title = label;
      point.setAttribute("aria-label",label);
      if (onPick) {
        point.type = "button";
        point.setAttribute("aria-pressed", String(marked));
        point.addEventListener("click",() => onPick(key,side));
      } else point.setAttribute("role","img");
      const [x,y] = region[side];
      point.style.left = x + "%";
      point.style.top = y + "%";
      items.push(point);
    }
  }
  container.replaceChildren(...items);
  container.hidden = !onPick && !items.length;
}
