// Opens the gallery's photos across the whole screen. Without this script the links open the photo itself.
{
  const links = [...document.querySelectorAll('.photos a')];
  const button = (text, action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', action);
    return b;
  };
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Förstorad bild');
  const image = document.createElement('img');
  const bar = document.createElement('div');
  let current = 0;
  const show = (i) => {
    current = (i + links.length) % links.length;
    image.removeAttribute('src'); // so that the previous photo isn't left while the next one loads
    image.alt = links[current].querySelector('img').alt;
    image.src = links[current].href;
  };
  bar.append(button('Föregående', () => show(current - 1)), button('Nästa', () => show(current + 1)), button('Stäng', () => viewer.close()));
  viewer.append(image, bar);
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  viewer.addEventListener('close', () => links[current].focus());
  document.body.append(viewer);
  links.forEach((link, i) => link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
}
