// Passes on what the visitor clicked to the form: a wedding date, a viewing or housing.
{
  const query = new URLSearchParams(location.search);
  const date = query.get('datum');
  let text = '';
  let answers = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    const [y, m, d] = date.split('-').map(Number);
    const day = new Date(y, m - 1, d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });
    text = `Er förfrågan gäller ${day}.`;
    answers = `&datum=${date}&arende=${encodeURIComponent('Bröllop eller fest')}`;
  } else if (query.get('arende') === 'visning') {
    text = 'Ni vill boka en visning. Skriv gärna i meddelandet vilka dagar som passar er.';
    answers = `&arende=${encodeURIComponent('Bröllop eller fest')}`;
  } else if (query.get('arende') === 'boende') {
    text = 'Du vill anmäla intresse för ett boende.';
    answers = '&arende=Boende';
  } else if (query.get('arende') === 'stuga') {
    text = 'Du har en fråga om stugorna på Öland.';
    answers = '&arende=Boende';
  }
  if (text) {
    const note = document.getElementById('valt-datum');
    note.textContent = text;
    note.hidden = false;
  }
  const form = document.getElementById('tally');
  if (form && answers) form.src += answers;

  // Tally's own script fits the form's height to its content. Without it the form keeps the height in style.css
  if (form) {
    const script = document.createElement('script');
    script.src = 'https://tally.so/widgets/embed.js';
    script.onload = () => window.Tally?.loadEmbeds();
    document.head.append(script);
  }
}
