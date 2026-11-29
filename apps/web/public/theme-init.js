try {
  if (window.localStorage.getItem("knowbase-theme") === "dark") {
    document.documentElement.classList.add("dark");
  }
} catch (error) {
  // Continue with the light theme when storage is unavailable.
}
