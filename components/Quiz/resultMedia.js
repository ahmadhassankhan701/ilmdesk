"use client";

// The PDF renderer reads PNG and JPEG only, and it cannot follow a cross-site image
// that the host does not allow. Drawing the image on a canvas first turns any photo
// the browser can show (WebP included) into a JPEG data URL, or gives up cleanly.
export function imageAsDataUrl(url, { timeout = 6000, type = "image/jpeg", background = "#ffffff", edge = 480 } = {}) {
  return new Promise((resolve) => {
    if (!url || typeof window === "undefined") {
      resolve("");
      return;
    }
    const image = new window.Image();
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };
    const timer = window.setTimeout(() => done(""), timeout);
    if (!url.startsWith("/") && !url.startsWith(window.location.origin) && !url.startsWith("data:")) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => {
      try {
        const scale = Math.min(1, edge / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
        canvas.height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));
        const context = canvas.getContext("2d");
        if (type === "image/jpeg") {
          context.fillStyle = background;
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL(type, 0.9));
      } catch {
        done("");
      }
    };
    image.onerror = () => done("");
    image.src = url;
  });
}

export function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "IL";
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}
