// Re-encode on the device. The API receives pixels only when the user explicitly requests a personal simulation.
export async function readPhoto(file) {
  if (!file || file.size > 14 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) {
    throw new Error("請選取 14 MB 以內的 JPG、PNG 或 WebP 照片。");
  }
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    if (!picture.naturalWidth || !picture.naturalHeight) throw new Error();
    const factor = Math.min(1, 960 / Math.max(picture.naturalWidth, picture.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(picture.naturalHeight * factor));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(picture,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",0.86);
  } catch {
    throw new Error("無法讀取這張照片，請改選清楚的 JPG、PNG 或 WebP。");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function linkSlider(id) {
  const slider = document.getElementById(id);
  const update = () => {
    slider.parentElement.style.setProperty("--cut",slider.value + "%");
    slider.setAttribute("aria-valuetext","左側原圖 " + slider.value + "%");
  };
  slider.addEventListener("input",update);
  return () => {slider.value="50";update();};
}
