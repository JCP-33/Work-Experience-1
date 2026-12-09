const indexHTML = window.location.pathname.endsWith("/index.html");

function openModal() {
  if (indexHTML) {
    document.body.classList += " menu--open"
  }
}

function closeModal() {
  if (indexHTML) {
    document.body.classList.remove("menu--open")
  }
}