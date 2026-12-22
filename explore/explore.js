// Progressive enhancement: every destination remains usable without JavaScript.
const links = [...document.querySelectorAll('[data-lens]')];
const status = document.querySelector('#status');
function sync() {
  const selected = location.hash.slice(1);
  for (const link of links) {
    if (link.dataset.lens === selected) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  const current = links.find(link => link.dataset.lens === selected);
  status.textContent = current ? current.textContent + ' perspective selected.' : '';
}
window.addEventListener('hashchange', sync);
sync();
