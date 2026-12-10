import { apiRequest } from './api.js';

const byId = id => document.getElementById(id);
const editor = byId('tax-editor');
const picker = byId('tax-edit-id');
const productTax = byId('product-tax');
const status = byId('tax-status');
let rates = [];
let editingProduct = {};

function describe(rate) {
  return rate.name + ' (' + Number((rate.rate * 100).toFixed(2)) + '%)' +
    (rate.enabled ? '' : ' — disabled');
}

export function selectProductTax(product = {}) {
  editingProduct = product;
  productTax.replaceChildren(new Option('Zero-rated (0%)', ''));
  if (!product.tax_rate_id && product.tax_rate) {
    productTax.add(new Option('Existing product rate (' + Number((product.tax_rate * 100).toFixed(2)) + '%)', 'legacy'));
  }
  for (const rate of rates) {
    if (rate.enabled || rate.id === product.tax_rate_id) productTax.add(new Option(describe(rate), rate.id));
  }
  if (product.tax_rate_id && !rates.some(rate => rate.id === product.tax_rate_id)) {
    productTax.add(new Option('Keep assigned rate', product.tax_rate_id));
  }
  productTax.value = product.tax_rate_id || (product.tax_rate ? 'legacy' : '');
}

export function productTaxFields() {
  if (productTax.value === 'legacy') return {};
  return { tax_rate_id: productTax.value || null, tax_rate: 0 };
}

function populateEditor() {
  const rate = rates.find(entry => entry.id === picker.value);
  byId('tax-name').value = rate?.name ?? '';
  byId('tax-percent').value = rate ? Number((rate.rate * 100).toFixed(2)) : '';
  byId('tax-enabled').checked = rate?.enabled ?? true;
}

async function refresh(selectedId = '') {
  const { data } = await apiRequest('/tax-rates');
  rates = data.rates;
  picker.replaceChildren(new Option('New rate', ''));
  for (const rate of rates) picker.add(new Option(describe(rate), rate.id));
  picker.value = selectedId;
  populateEditor();
  const selected = productTax.value;
  selectProductTax(editingProduct);
  if ([...productTax.options].some(option => option.value === selected)) productTax.value = selected;
}

export function initTaxEditor(onChange) {
  picker.onchange = populateEditor;
  editor.onsubmit = async event => {
    event.preventDefault();
    const save = editor.querySelector('button');
    if (save.disabled) return;
    save.disabled = true;
    try {
      const id = picker.value;
      const { data } = await apiRequest(id ? '/tax-rates/' + encodeURIComponent(id) : '/tax-rates',
        id ? 'PUT' : 'POST', { name: byId('tax-name').value.trim(),
          rate: byId('tax-percent').valueAsNumber / 100, enabled: byId('tax-enabled').checked });
      await refresh(data.rate.id);
      await onChange();
      status.textContent = 'Tax rate saved.';
    } catch (error) { status.textContent = error.message; }
    finally { save.disabled = false; }
  };
  refresh().catch(error => { status.textContent = error.message; });
}
