// The one modal panel shared by the workspace screens.
const $ = s => document.querySelector(s);
export const dialog = $('dialog');
export const content = $('#content');
export const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
export const field = (label,value='',placeholder='') => '<label>' + label + '<input name="name" maxlength="64" required placeholder="' + placeholder + '" value="' + escape(value) + '"></label>';
export const primary = text => '<button class="primary">' + text + '</button>';

// `size` is 'wide' for screens with cards or two columns.
export function panel(title, html, submit, size = '') {
  dialog.dataset.size = size;
  $('#panel-title').textContent = title;
  $('#error').textContent = '';
  content.innerHTML = submit ? '<form autocomplete="off">' + html + '</form>' : html;
  if (submit) $('form').onsubmit = event => {
    event.preventDefault();
    try { submit(new FormData(event.target), event.submitter?.value); }
    catch (error) { $('#error').textContent = error.message; }
  };
  if (!dialog.open) dialog.showModal();
  content.scrollTop = 0;
  content.querySelector('input:not([disabled]),select,textarea,button')?.focus();
}
$('.close').onclick = () => dialog.close();
dialog.addEventListener('close', () => content.replaceChildren());
