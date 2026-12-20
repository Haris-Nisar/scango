import { ProductsApi, StaffAuth, StaffRoles } from './api.js';
import QRCode from 'qrcode';
import { initTaxEditor, productTaxFields, selectProductTax } from './productTaxes.js';

// Authenticate context as Manager / Admin
const currentAdminUser = StaffAuth.getUser();
if (!currentAdminUser || (currentAdminUser.role !== 'ADMIN' && currentAdminUser.role !== 'STORE_MANAGER')) {
  window.location.replace('/index.html');
  throw new Error('Staff sign-in required');
}

const productsAdminName = document.getElementById('products-admin-name');
if (productsAdminName && currentAdminUser) {
  productsAdminName.textContent = currentAdminUser.name || currentAdminUser.email;
}

const productsLogoutBtn = document.getElementById('products-logout-btn');
if (productsLogoutBtn) {
  productsLogoutBtn.addEventListener('click', () => {
    StaffAuth.clearCredentials();
    window.location.href = '/index.html';
  });
}

let allProducts = [];
let allCategories = [];
let currentImageBase64 = null;

// DOM References
const statTotalProducts = document.getElementById('stat-total-products');
const statTotalStock = document.getElementById('stat-total-stock');
const statTotalCategories = document.getElementById('stat-total-categories');

const searchInput = document.getElementById('search-input');
const categoryFilter = document.getElementById('category-filter');
const refreshBtn = document.getElementById('refresh-btn');
const tableBody = document.getElementById('products-table-body');

const productModal = document.getElementById('product-modal');
const modalTitle = document.getElementById('modal-title');
const openUploadModalBtn = document.getElementById('open-upload-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const productForm = document.getElementById('product-form');
const formIsEdit = document.getElementById('form-is-edit');
const formBarcode = document.getElementById('form-barcode');
const formName = document.getElementById('form-name');
const formCategory = document.getElementById('form-category');
const formPrice = document.getElementById('form-price');
const formStock = document.getElementById('form-stock');
const formUnit = document.getElementById('form-unit');
const formImage = document.getElementById('form-image');
const formDescription = document.getElementById('form-description');
const modalError = document.getElementById('modal-error');
const modalSuccess = document.getElementById('modal-success');
const saveBtnText = document.getElementById('save-btn-text');
const generateBarcodeBtn = document.getElementById('generate-barcode-btn');

// Image Upload DOM References
const dropzoneContainer = document.getElementById('dropzone-container');
const formFileInput = document.getElementById('form-file-input');
const dropzoneContent = document.getElementById('dropzone-content');
const imagePreviewBox = document.getElementById('image-preview-box');
const previewThumbnail = document.getElementById('preview-thumbnail');
const previewFilename = document.getElementById('preview-filename');
const previewFilesize = document.getElementById('preview-filesize');
const removeImageBtn = document.getElementById('remove-image-btn');
const toggleUrlModeBtn = document.getElementById('toggle-url-mode-btn');
const urlInputContainer = document.getElementById('url-input-container');

// QR Code Modal DOM References
const qrModal = document.getElementById('qr-modal');
const closeQrModalBtn = document.getElementById('close-qr-modal-btn');
const qrProductName = document.getElementById('qr-product-name');
const qrProductCategory = document.getElementById('qr-product-category');
const qrProductBarcode = document.getElementById('qr-product-barcode');
const qrCanvas = document.getElementById('qr-canvas');
const downloadQrBtn = document.getElementById('download-qr-btn');
const printQrBtn = document.getElementById('print-qr-btn');

let activeQrProduct = null;

const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

function formatPkr(val) {
  return `PKR ${Number(val || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function showToast(message, isSuccess = true) {
  toastMessage.textContent = message;
  toast.className = `fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-100 translate-y-0 flex items-center space-x-2 ${
    isSuccess ? 'bg-brand border border-slate-700' : 'bg-red-900 border border-red-700'
  }`;
  setTimeout(() => {
    toast.className = 'fixed bottom-6 right-6 z-50 bg-brand text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none flex items-center space-x-2';
  }, 3500);
}

// ==========================================
// Image Upload & Drag-and-Drop Handling
// ==========================================
// Shrink to max 900px JPEG so uploads stay small and load fast on phones.
function downscaleImage(dataUrl, maxSide = 900, quality = 0.82) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function processSelectedFile(file) {
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image file (PNG, JPG, or WEBP).');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert('Image file size must be less than 5MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    currentImageBase64 = await downscaleImage(e.target.result);
    previewThumbnail.src = currentImageBase64;
    previewFilename.textContent = file.name;
    previewFilesize.textContent = `${(currentImageBase64.length * 0.75 / 1024).toFixed(1)} KB (Resized, ready to upload)`;

    dropzoneContent.classList.add('hidden');
    imagePreviewBox.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

// Click to open file picker
dropzoneContainer.addEventListener('click', (e) => {
  if (e.target !== removeImageBtn && !removeImageBtn.contains(e.target)) {
    formFileInput.click();
  }
});

formFileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    processSelectedFile(e.target.files[0]);
  }
});

// Drag and Drop
dropzoneContainer.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzoneContainer.classList.add('border-brand', 'bg-brand-50/50');
});

dropzoneContainer.addEventListener('dragleave', () => {
  dropzoneContainer.classList.remove('border-brand', 'bg-brand-50/50');
});

dropzoneContainer.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzoneContainer.classList.remove('border-brand', 'bg-brand-50/50');
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    processSelectedFile(e.dataTransfer.files[0]);
  }
});

// Remove / Change Image
removeImageBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  currentImageBase64 = null;
  formFileInput.value = '';
  previewThumbnail.src = '';
  imagePreviewBox.classList.add('hidden');
  dropzoneContent.classList.remove('hidden');
});

// Toggle URL Mode
toggleUrlModeBtn.addEventListener('click', () => {
  const isHidden = urlInputContainer.classList.contains('hidden');
  if (isHidden) {
    urlInputContainer.classList.remove('hidden');
    toggleUrlModeBtn.textContent = 'Hide URL options';
  } else {
    urlInputContainer.classList.add('hidden');
    toggleUrlModeBtn.textContent = 'Or paste image URL';
  }
});

// Preset Image Button Handlers
document.querySelectorAll('.preset-img-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    formImage.value = btn.dataset.url;
    currentImageBase64 = null;
    previewThumbnail.src = btn.dataset.url;
    previewFilename.textContent = 'Preset Retail Photo';
    previewFilesize.textContent = 'Online CDN URL';
    dropzoneContent.classList.add('hidden');
    imagePreviewBox.classList.remove('hidden');
  });
});

// ==========================================
// 1. Load Products & Categories from Firestore
// ==========================================
async function loadInventory() {
  tableBody.innerHTML = `
    <tr>
      <td colspan="7" class="py-12 text-center text-slate-400">
        <svg class="w-8 h-8 mx-auto text-brand animate-spin mb-2" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>Querying live Cloud Firestore /products collection...</span>
      </td>
    </tr>
  `;

  try {
    const [prodRes, catRes] = await Promise.all([
      ProductsApi.search('', 'All', 200, 0),
      ProductsApi.getCategories()
    ]);

    allProducts = prodRes.data?.products || [];
    allCategories = catRes.data?.categories || [];

    // Populate Category Dropdown
    const currentCat = categoryFilter.value;
    categoryFilter.innerHTML = '<option value="All">All Categories</option>' +
      allCategories.map(c => `<option value="${c.category}">${c.category} (${c.count})</option>`).join('');
    categoryFilter.value = currentCat;

    updateStats();
    renderTable();

  } catch (err) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 text-center text-red-600">
          ${err.data?.error?.code === 'DATABASE_QUOTA' ? 'Database quota reached. Inventory is temporarily unavailable.' : 'Inventory unavailable. Select Refresh data to retry.'}
        </td>
      </tr>
    `;
  }
}

// 2. Update Metric Stats
function updateStats() {
  statTotalProducts.textContent = allProducts.length;
  const totalStock = allProducts.reduce((acc, p) => acc + (parseInt(p.stock_quantity, 10) || 0), 0);
  statTotalStock.textContent = totalStock.toLocaleString();
  statTotalCategories.textContent = allCategories.length || 9;
}

// 3. Render Inventory Table with Client Filtering
function renderTable() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCat = categoryFilter.value;

  const filtered = allProducts.filter(p => {
    const matchesCat = selectedCat === 'All' || p.category === selectedCat;
    const matchesQuery = !query || 
      (p.name && p.name.toLowerCase().includes(query)) ||
      (p.barcode && p.barcode.includes(query)) ||
      (p.category && p.category.toLowerCase().includes(query));
    return matchesCat && matchesQuery;
  });

  if (filtered.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="py-12 text-center text-slate-400">
          <p class="font-semibold text-slate-600">No products match your filter criteria.</p>
          <p class="text-xs text-slate-400 mt-1">Try another search keyword or select "Add product".</p>
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = filtered.map(item => `
    <tr class="hover:bg-slate-50/80 transition-colors group">
      <!-- Product Details -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-3">
          <img 
            src="${item.image_url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'}" 
            alt="${item.name}" 
            class="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0 shadow-xs"
            onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'"
          />
          <div>
            <h4 class="font-bold text-slate-900 text-xs">${item.name}</h4>
            <p class="text-slate-400 text-[11px] line-clamp-1 max-w-xs">${item.description || 'Verified retail inventory SKU'}</p>
          </div>
        </div>
      </td>

      <!-- Barcode & QR Code Trigger -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-1.5">
          <span class="font-mono text-xs font-semibold text-brand bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
            ${item.barcode}
          </span>
          <button 
            type="button" 
            class="copy-barcode-btn p-1 text-slate-400 hover:text-brand hover:bg-slate-100 rounded transition"
            data-barcode="${item.barcode}"
            title="Copy barcode"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
          </button>
          <button 
            type="button" 
            class="open-qr-btn p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition"
            data-barcode="${item.barcode}"
            title="Generate & View QR Code for this product"
          >
            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
          </button>
        </div>
      </td>

      <!-- Category -->
      <td class="py-3 px-4">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
          ${item.category}
        </span>
      </td>

      <!-- Price -->
      <td class="py-3 px-4 font-mono">
        <span class="font-bold text-slate-900 block text-xs">${formatPkr(item.price || item.unit_price)}</span>
        <span class="text-xs text-slate-600">Includes ${Number(((Number(item.tax_rate) || 0) * 100).toFixed(2))}% tax</span>
      </td>

      <!-- Stock -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
          (item.stock_quantity || 0) < 30 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }">
          ${item.stock_quantity ?? 100} ${item.unit || 'units'}
        </span>
      </td>

      <!-- Status -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
          item.is_active !== false ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
        }">
          <span class="w-1.5 h-1.5 rounded-full ${item.is_active !== false ? 'bg-emerald-500' : 'bg-slate-400'} mr-1.5"></span>
          ${item.is_active !== false ? 'Active' : 'Inactive'}
        </span>
      </td>

      <!-- Actions -->
      <td class="py-3 px-4 text-right">
        <div class="flex items-center justify-end space-x-1">
          <button 
            type="button" 
            class="edit-prod-btn p-1.5 text-slate-500 hover:text-brand hover:bg-brand-50 rounded-lg transition"
            data-barcode="${item.barcode}"
            title="Edit Product"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
          </button>
          <button 
            type="button" 
            class="delete-prod-btn p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
            data-barcode="${item.barcode}"
            data-name="${item.name}"
            title="Delete from Catalog"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');

  attachTableActions();
}

function attachTableActions() {
  // 1. Copy Barcode
  document.querySelectorAll('.copy-barcode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const barcode = btn.dataset.barcode;
      navigator.clipboard.writeText(barcode);
      showToast(`Copied barcode: ${barcode}`);
    });
  });

  // 1.5. Open QR Code Modal
  document.querySelectorAll('.open-qr-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const barcode = btn.dataset.barcode;
      const product = allProducts.find(p => p.barcode === barcode);
      if (product) {
        showProductQr(product);
      }
    });
  });

  // 2. Edit Product
  document.querySelectorAll('.edit-prod-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const barcode = btn.dataset.barcode;
      const product = allProducts.find(p => p.barcode === barcode);
      if (product) {
        openEditModal(product);
      }
    });
  });

  // 3. Delete Product
  document.querySelectorAll('.delete-prod-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const barcode = btn.dataset.barcode;
      const name = btn.dataset.name;
      if (confirm(`Are you sure you want to delete "${name}" [${barcode}] from Cloud Firestore?`)) {
        try {
          await ProductsApi.delete(barcode);
          showToast(`Deleted "${name}"`);
          loadInventory();
        } catch (err) {
          alert(`Delete failed: ${err.message}`);
        }
      }
    });
  });
}

// 4. Modal Open & Close Handlers
function openUploadModal() {
  productForm.reset();
  selectProductTax();
  formIsEdit.value = 'false';
  formBarcode.disabled = false;
  currentImageBase64 = null;
  formFileInput.value = '';
  previewThumbnail.src = '';
  imagePreviewBox.classList.add('hidden');
  dropzoneContent.classList.remove('hidden');
  urlInputContainer.classList.add('hidden');
  toggleUrlModeBtn.textContent = 'Or paste image URL';

  modalTitle.textContent = 'Upload New Product to Happy Mart';
  saveBtnText.textContent = 'Save Product to Cloud';
  modalError.classList.add('hidden');
  modalSuccess.classList.add('hidden');
  productModal.classList.remove('hidden');
  formBarcode.focus();
}

function openEditModal(product) {
  selectProductTax(product);
  formIsEdit.value = 'true';
  formBarcode.value = product.barcode;
  formBarcode.disabled = true; // Barcode cannot change during edit
  formName.value = product.name || '';
  formCategory.value = product.category || '';
  formPrice.value = (product.price || product.unit_price || 0).toFixed(2);
  formStock.value = product.stock_quantity ?? 100;
  formUnit.value = product.unit || 'pack';
  formImage.value = product.image_url || '';
  formDescription.value = product.description || '';

  // Setup preview if image exists
  currentImageBase64 = null;
  if (product.image_url) {
    previewThumbnail.src = product.image_url;
    previewFilename.textContent = 'Current Product Image';
    previewFilesize.textContent = 'Cloud Image';
    dropzoneContent.classList.add('hidden');
    imagePreviewBox.classList.remove('hidden');
  } else {
    previewThumbnail.src = '';
    imagePreviewBox.classList.add('hidden');
    dropzoneContent.classList.remove('hidden');
  }

  modalTitle.textContent = `Edit Product: ${product.name}`;
  saveBtnText.textContent = 'Update Product in Cloud';
  modalError.classList.add('hidden');
  modalSuccess.classList.add('hidden');
  productModal.classList.remove('hidden');
  formName.focus();
}

function closeModal() {
  productModal.classList.add('hidden');
}

openUploadModalBtn.addEventListener('click', openUploadModal);
closeModalBtn.addEventListener('click', closeModal);
cancelModalBtn.addEventListener('click', closeModal);

// Auto Generate Random EAN-13 Retail Barcode
generateBarcodeBtn.addEventListener('click', () => {
  const randomSuffix = Math.floor(100000000 + Math.random() * 900000000);
  formBarcode.value = `8964${randomSuffix}`;
  showToast(`Generated barcode: ${formBarcode.value}`);
});

// 5. Form Submission (Uploads Image first, then saves product)
function isValidEan13(code) {
  if (!/^\d{13}$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const sum = digits.slice(0, 12).reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === digits[12];
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');
  modalSuccess.classList.add('hidden');

  const isEdit = formIsEdit.value === 'true';
  const barcode = formBarcode.value.trim();
  const name = formName.value.trim();
  const category = formCategory.value.trim();
  const price = parseFloat(formPrice.value) || 0;
  const stock = parseInt(formStock.value, 10) || 0;
  const unit = formUnit.value;
  const description = formDescription.value.trim();

  // New products need a valid EAN-13 (13 digits + check digit). Editing keeps the
  // existing 13-digit code, since the seeded catalogue predates checksum validation.
  if (!barcode || (isEdit ? !/^\d{13}$/.test(barcode) : !isValidEan13(barcode))) {
    modalError.textContent = isEdit
      ? 'Barcode must be 13 numeric digits.'
      : 'Barcode must be a valid 13-digit EAN-13 code (check digit included).';
    modalError.classList.remove('hidden');
    return;
  }

  if (price <= 0) {
    modalError.textContent = 'Unit price must be greater than zero.';
    modalError.classList.remove('hidden');
    return;
  }

  saveBtnText.textContent = 'Uploading Image...';

  try {
    let finalImageUrl = formImage.value.trim();

    // If manager picked a file from device, upload it to backend server
    if (currentImageBase64) {
      try {
        const uploadRes = await ProductsApi.uploadImage(currentImageBase64);
        if (uploadRes.data?.image_url) {
          finalImageUrl = uploadRes.data.image_url;
        }
      } catch (uploadErr) {
        // Fallback to storing data URL directly if upload endpoint failed
        finalImageUrl = currentImageBase64;
      }
    }

    if (!finalImageUrl) {
      finalImageUrl = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';
    }

    saveBtnText.textContent = isEdit ? 'Updating Firestore...' : 'Saving to Firestore...';

    const payload = {
      barcode,
      name,
      category,
      unit_price: price,
      price: price,
      stock_quantity: stock,
      unit,
      image_url: finalImageUrl,
      description,
      ...productTaxFields(),
      is_active: true
    };

    if (isEdit) {
      await ProductsApi.update(barcode, payload);
      showToast(`Product "${name}" updated successfully!`);
    } else {
      await ProductsApi.create(payload);
      showToast(`Product "${name}" successfully uploaded to Cloud Firestore!`);
    }

    closeModal();
    await loadInventory();

    // Automatically prompt QR code generation for the newly uploaded product
    const createdProduct = allProducts.find(p => p.barcode === barcode) || payload;
    showProductQr(createdProduct);

  } catch (err) {
    modalError.textContent = err.message || 'Operation failed. Please try again.';
    modalError.classList.remove('hidden');
  } finally {
    saveBtnText.textContent = isEdit ? 'Update Product in Cloud' : 'Save Product to Cloud';
  }
});

// ==========================================
// QR Code Generator Functions
// ==========================================
async function showProductQr(product) {
  if (!product || !product.barcode) return;
  activeQrProduct = product;

  qrProductName.textContent = product.name || 'Product';
  qrProductCategory.textContent = product.category || 'Retail Item';
  qrProductBarcode.textContent = product.barcode;

  try {
    await QRCode.toCanvas(qrCanvas, product.barcode, {
      width: 200,
      margin: 2,
      color: {
        dark: getComputedStyle(document.documentElement).getPropertyValue('--brand').trim(),
        light: '#FFFFFF'
      }
    });
    qrModal.classList.remove('hidden');
  } catch (err) {
    showToast(`Failed to generate QR code: ${err.message}`, false);
  }
}

function closeQrModal() {
  qrModal.classList.add('hidden');
  activeQrProduct = null;
}

closeQrModalBtn.addEventListener('click', closeQrModal);
qrModal.addEventListener('click', (e) => {
  if (e.target === qrModal) closeQrModal();
});

downloadQrBtn.addEventListener('click', () => {
  if (!activeQrProduct) return;
  const imageUri = qrCanvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `QR_${activeQrProduct.barcode}_${(activeQrProduct.name || 'product').replace(/\s+/g, '_')}.png`;
  link.href = imageUri;
  link.click();
  showToast('QR Code downloaded successfully!');
});

printQrBtn.addEventListener('click', () => {
  if (!activeQrProduct) return;
  const imageUri = qrCanvas.toDataURL('image/png');
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Happy Mart Product QR - ${activeQrProduct.name}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; text-align: center; padding: 24px; margin: 0; }
          .card { border: 2px dashed #cbd5e1; border-radius: 16px; padding: 20px; max-width: 280px; margin: 0 auto; }
          h2 { font-size: 16px; margin: 0 0 4px 0; color: #0f172a; }
          p { font-size: 12px; margin: 0 0 16px 0; color: #64748b; }
          .barcode { font-family: monospace; font-size: 14px; font-weight: bold; color: ${getComputedStyle(document.documentElement).getPropertyValue('--brand').trim()}; background: #eef3fa; padding: 4px 10px; border-radius: 6px; display: inline-block; margin-top: 12px; }
          .price { font-size: 15px; font-weight: bold; color: #047857; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>${activeQrProduct.name}</h2>
          <p>${activeQrProduct.category || 'Retail Product'}</p>
          <img src="${imageUri}" width="180" height="180" />
          <br/>
          <div class="barcode">${activeQrProduct.barcode}</div>
          <div class="price">PKR ${(activeQrProduct.price || activeQrProduct.unit_price || 0).toLocaleString()}</div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
});

// Search and Filter Listeners
searchInput.addEventListener('input', renderTable);
categoryFilter.addEventListener('change', renderTable);
refreshBtn.addEventListener('click', loadInventory);

// Initial Load
initTaxEditor(loadInventory);
loadInventory();
