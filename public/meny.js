// Closes the menu on small screens with Escape, or with a tap beside it. Without this script the button still works.
{
  const menu = document.querySelector('.menu-small');
  document.addEventListener('click', (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
}
