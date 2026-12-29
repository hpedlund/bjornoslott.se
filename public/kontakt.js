// Passes on what the visitor clicked to the form: a wedding date, a viewing or housing.
{
  // ?arende=... gives [text shown above the form, option in the form's first question, extra detail for whoever answers]
  const SUBJECTS = {
    __proto__: null,
    fest: ['', 'Bröllop eller fest'],
    visning: ['Ni vill boka en visning. Skriv gärna i meddelandet vilka dagar som passar er.', 'Bröllop eller fest', 'Vill boka visning'],
    lusthuset: ['Ni har en fråga om bröllopsnatten i Lusthuset.', 'Bröllop eller fest', 'Lusthuset'],
    stallplats: ['Du vill anmäla intresse för en stallplats.', 'Stallplats'],
    boende: ['Du vill anmäla intresse för ett boende.', 'Boende', 'Permanent boende'],
    stuga: ['Du har en fråga om stugorna på Öland.', 'Boende', 'Stugorna på Öland'],
  };
  const query = new URLSearchParams(location.search);
  const date = query.get('datum');
  let text = '';
  let answers = '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    const [y, m, d] = date.split('-').map(Number);
    const day = new Date(y, m - 1, d).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });
    text = `Er förfrågan gäller ${day}.`;
    answers = `&datum=${date}&arende=${encodeURIComponent('Bröllop eller fest')}`;
  } else {
    const [note, choice, detail] = SUBJECTS[query.get('arende')] || [];
    if (note) text = note;
    if (choice) answers = `&arende=${encodeURIComponent(choice)}`;
    if (detail) answers += `&detalj=${encodeURIComponent(detail)}`;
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
