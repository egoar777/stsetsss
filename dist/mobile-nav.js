const menuToggle = document.querySelector('.mobile-nav-toggle');
const menuNav = menuToggle.closest('nav');
const menuLinks = document.getElementById(menuToggle.getAttribute('aria-controls'));
const menuCart = menuNav.querySelector('.shop-bag');
const mobileMenu = matchMedia('(max-width: 700px)');

function setMenuOpen(open) {
  menuLinks.inert = mobileMenu.matches && !open;
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

function isMenuOpen() {
  return menuToggle.getAttribute('aria-expanded') === 'true';
}

menuToggle.addEventListener('click', () => setMenuOpen(!isMenuOpen()));
function syncMenuLayout() {
  setMenuOpen(false);
  const cartContainer = mobileMenu.matches ? menuLinks : menuNav;
  if (menuCart.parentElement !== cartContainer) cartContainer.append(menuCart);
}

mobileMenu.addEventListener('change', syncMenuLayout);
window.addEventListener('pageshow', () => setMenuOpen(false));

document.addEventListener('click', (event) => {
  if (isMenuOpen() && (!menuNav.contains(event.target) || event.target.closest('a'))) {
    setMenuOpen(false);
  }
});

menuNav.addEventListener('focusout', (event) => {
  if (isMenuOpen() && event.relatedTarget && !menuNav.contains(event.relatedTarget)) {
    setMenuOpen(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isMenuOpen()) {
    event.preventDefault();
    setMenuOpen(false);
    menuToggle.focus();
  }
});

syncMenuLayout();
menuToggle.hidden = false;
