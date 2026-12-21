// Works out what kind of device this is, so the page can show the right tip about
// previews and stay readable on a phone. It's an educated guess, so it only
// changes wording and layout.

const SMALL_SCREEN = 600; // Phones' screens are narrower than this. Most tablets' aren't.

// Returns "android", "iphone", "phone-desktop" (a phone with Desktop site on) or "computer".
function getDevice() {
  // The browser's description of itself, which Desktop site changes to a computer's.
  const description = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(description)) {
    return "iphone";
  }
  if (/Android|Mobile/.test(description)) {
    return "android";
  }
  // Claims to be a computer, but a finger is its main input and its screen is small.
  const usesTouch = window.matchMedia("(pointer: coarse)").matches;
  const isSmall = Math.min(screen.width, screen.height) < SMALL_SCREEN;
  return usesTouch && isSmall ? "phone-desktop" : "computer";
}

// Desktop site lays the page out for a wide monitor, then shrinks it to fit the
// phone. Enlarging it by the same amount brings text and buttons back to normal.
function applyDevice() {
  const page = document.documentElement;
  page.dataset.device = getDevice();
  const enlargeBy = Math.max(1, page.clientWidth / screen.width);
  page.style.setProperty("--enlarge", enlargeBy); // Only used in style.css for "phone-desktop".
}

applyDevice();
window.addEventListener("resize", applyDevice); // Turning the phone changes the widths.
