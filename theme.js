// Lets visitors pick how the page looks, and remembers the choice on their device.
//
// index.html loads this file in <head>, before the page is drawn. That way a saved
// theme shows straight away, instead of the default flashing up first.

const DEFAULT_THEME = "midnight-equalizer";

// localStorage is a small store the browser keeps for each website. Some privacy
// settings block it, and then using it throws an error. try/catch works like
// Python's try/except: if that happens, carry on with the default.
function readSavedTheme() {
  try {
    return localStorage.getItem("theme") || DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

// Writes the theme's name onto the <html> tag, as data-theme="...".
// style.css picks the colours that match it.
function useTheme(name) {
  document.documentElement.dataset.theme = name;
}

useTheme(readSavedTheme());

// The menu doesn't exist yet while <head> loads, so wait until the page is built.
document.addEventListener("DOMContentLoaded", () => {
  const themeMenu = document.querySelector("#theme");
  themeMenu.value = document.documentElement.dataset.theme;

  // A saved theme that has since been removed leaves the menu blank.
  if (!themeMenu.value) {
    themeMenu.value = DEFAULT_THEME;
    useTheme(DEFAULT_THEME);
  }

  themeMenu.addEventListener("change", () => {
    useTheme(themeMenu.value);
    try {
      localStorage.setItem("theme", themeMenu.value);
    } catch {
      // Not saved, but the theme still changes for this visit.
    }
  });
});
