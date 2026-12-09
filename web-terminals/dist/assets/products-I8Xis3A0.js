import{S as G,P as p}from"./api-DwHh3TEI.js";import{b as se}from"./browser-CjSdxGTc.js";const g=G.getUser();if(!g||g.role!=="ADMIN"&&g.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Q=document.getElementById("products-admin-name");Q&&g&&(Q.textContent=g.name||g.email);const N=document.getElementById("products-logout-btn");N&&N.addEventListener("click",()=>{G.clearCredentials(),window.location.href="/index.html"});let l=[],P=[],s=null;const ce=document.getElementById("stat-total-products"),le=document.getElementById("stat-total-stock"),ie=document.getElementById("stat-total-categories"),O=document.getElementById("search-input"),y=document.getElementById("category-filter"),ue=document.getElementById("refresh-btn"),B=document.getElementById("products-table-body"),S=document.getElementById("product-modal"),V=document.getElementById("modal-title"),me=document.getElementById("open-upload-modal-btn"),pe=document.getElementById("close-modal-btn"),ge=document.getElementById("cancel-modal-btn"),K=document.getElementById("product-form"),_=document.getElementById("form-is-edit"),i=document.getElementById("form-barcode"),M=document.getElementById("form-name"),W=document.getElementById("form-category"),J=document.getElementById("form-price"),Y=document.getElementById("form-stock"),X=document.getElementById("form-unit"),F=document.getElementById("form-image"),Z=document.getElementById("form-description"),d=document.getElementById("modal-error"),R=document.getElementById("modal-success"),E=document.getElementById("save-btn-text"),be=document.getElementById("generate-barcode-btn"),u=document.getElementById("dropzone-container"),I=document.getElementById("form-file-input"),b=document.getElementById("dropzone-content"),f=document.getElementById("image-preview-box"),v=document.getElementById("preview-thumbnail"),T=document.getElementById("preview-filename"),U=document.getElementById("preview-filesize"),q=document.getElementById("remove-image-btn"),L=document.getElementById("toggle-url-mode-btn"),w=document.getElementById("url-input-container"),C=document.getElementById("qr-modal"),fe=document.getElementById("close-qr-modal-btn"),ve=document.getElementById("qr-product-name"),he=document.getElementById("qr-product-category"),xe=document.getElementById("qr-product-barcode"),z=document.getElementById("qr-canvas"),ye=document.getElementById("download-qr-btn"),Ee=document.getElementById("print-qr-btn");let a=null;const j=document.getElementById("toast"),Le=document.getElementById("toast-message");function we(e){return`PKR ${Number(e||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function m(e,o=!0){Le.textContent=e,j.className=`fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-100 translate-y-0 flex items-center space-x-2 ${o?"bg-slate-900 border border-slate-700":"bg-red-900 border border-red-700"}`,setTimeout(()=>{j.className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none flex items-center space-x-2"},3500)}function ee(e){if(!e)return;if(!e.type.startsWith("image/")){alert("Please select a valid image file (PNG, JPG, or WEBP).");return}if(e.size>5*1024*1024){alert("Image file size must be less than 5MB.");return}const o=new FileReader;o.onload=n=>{s=n.target.result,v.src=s,T.textContent=e.name,U.textContent=`${(e.size/1024).toFixed(1)} KB (Local upload ready)`,b.classList.add("hidden"),f.classList.remove("hidden")},o.readAsDataURL(e)}u.addEventListener("click",e=>{e.target!==q&&!q.contains(e.target)&&I.click()});I.addEventListener("change",e=>{e.target.files&&e.target.files[0]&&ee(e.target.files[0])});u.addEventListener("dragover",e=>{e.preventDefault(),u.classList.add("border-blue-500","bg-blue-50/50")});u.addEventListener("dragleave",()=>{u.classList.remove("border-blue-500","bg-blue-50/50")});u.addEventListener("drop",e=>{e.preventDefault(),u.classList.remove("border-blue-500","bg-blue-50/50"),e.dataTransfer.files&&e.dataTransfer.files[0]&&ee(e.dataTransfer.files[0])});q.addEventListener("click",e=>{e.stopPropagation(),s=null,I.value="",v.src="",f.classList.add("hidden"),b.classList.remove("hidden")});L.addEventListener("click",()=>{w.classList.contains("hidden")?(w.classList.remove("hidden"),L.textContent="Hide URL options"):(w.classList.add("hidden"),L.textContent="Or paste image URL")});document.querySelectorAll(".preset-img-btn").forEach(e=>{e.addEventListener("click",()=>{F.value=e.dataset.url,s=null,v.src=e.dataset.url,T.textContent="Preset Retail Photo",U.textContent="Online CDN URL",b.classList.add("hidden"),f.classList.remove("hidden")})});async function k(){var e,o;B.innerHTML=`
    <tr>
      <td colspan="7" class="py-12 text-center text-slate-400">
        <svg class="w-8 h-8 mx-auto text-blue-600 animate-spin mb-2" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>Querying live Cloud Firestore /products collection...</span>
      </td>
    </tr>
  `;try{const[n,t]=await Promise.all([p.search("","All",200,0),p.getCategories()]);l=((e=n.data)==null?void 0:e.products)||[],P=((o=t.data)==null?void 0:o.categories)||[];const h=y.value;y.innerHTML='<option value="All">All Categories</option>'+P.map(r=>`<option value="${r.category}">${r.category} (${r.count})</option>`).join(""),y.value=h,Be(),A()}catch(n){B.innerHTML=`
      <tr>
        <td colspan="7" class="py-10 text-center text-red-600">
          Failed to load inventory: ${n.message}. Check if backend is running on port 5000.
        </td>
      </tr>
    `}}function Be(){ce.textContent=l.length;const e=l.reduce((o,n)=>o+(parseInt(n.stock_quantity,10)||0),0);le.textContent=e.toLocaleString(),ie.textContent=P.length||9}function A(){const e=O.value.trim().toLowerCase(),o=y.value,n=l.filter(t=>{const h=o==="All"||t.category===o,r=!e||t.name&&t.name.toLowerCase().includes(e)||t.barcode&&t.barcode.includes(e)||t.category&&t.category.toLowerCase().includes(e);return h&&r});if(n.length===0){B.innerHTML=`
      <tr>
        <td colspan="7" class="py-12 text-center text-slate-400">
          <p class="font-semibold text-slate-600">No products match your filter criteria.</p>
          <p class="text-xs text-slate-400 mt-1">Try another search keyword or click "+ Upload New Product".</p>
        </td>
      </tr>
    `;return}B.innerHTML=n.map(t=>`
    <tr class="hover:bg-slate-50/80 transition-colors group">
      <!-- Product Details -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-3">
          <img 
            src="${t.image_url||"https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"}" 
            alt="${t.name}" 
            class="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0 shadow-xs"
            onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'"
          />
          <div>
            <h4 class="font-bold text-slate-900 text-xs">${t.name}</h4>
            <p class="text-slate-400 text-[11px] line-clamp-1 max-w-xs">${t.description||"Verified retail inventory SKU"}</p>
          </div>
        </div>
      </td>

      <!-- Barcode & QR Code Trigger -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-1.5">
          <span class="font-mono text-xs font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
            ${t.barcode}
          </span>
          <button 
            type="button" 
            class="copy-barcode-btn p-1 text-slate-400 hover:text-blue-700 hover:bg-slate-100 rounded transition"
            data-barcode="${t.barcode}"
            title="Copy barcode"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
          </button>
          <button 
            type="button" 
            class="open-qr-btn p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition"
            data-barcode="${t.barcode}"
            title="Generate & View QR Code for this product"
          >
            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
          </button>
        </div>
      </td>

      <!-- Category -->
      <td class="py-3 px-4">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
          ${t.category}
        </span>
      </td>

      <!-- Price -->
      <td class="py-3 px-4 font-mono">
        <span class="font-bold text-slate-900 block text-xs">${we(t.price||t.unit_price)}</span>
        <span class="text-slate-400 text-[10px] block">Incl. 18% GST</span>
      </td>

      <!-- Stock -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold ${(t.stock_quantity||0)<30?"bg-amber-50 text-amber-700 border border-amber-200":"bg-emerald-50 text-emerald-700 border border-emerald-200"}">
          ${t.stock_quantity??100} ${t.unit||"units"}
        </span>
      </td>

      <!-- Status -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${t.is_active!==!1?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-slate-100 text-slate-500 border border-slate-200"}">
          <span class="w-1.5 h-1.5 rounded-full ${t.is_active!==!1?"bg-emerald-500":"bg-slate-400"} mr-1.5"></span>
          ${t.is_active!==!1?"Active":"Inactive"}
        </span>
      </td>

      <!-- Actions -->
      <td class="py-3 px-4 text-right">
        <div class="flex items-center justify-end space-x-1">
          <button 
            type="button" 
            class="edit-prod-btn p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
            data-barcode="${t.barcode}"
            title="Edit Product"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
          </button>
          <button 
            type="button" 
            class="delete-prod-btn p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
            data-barcode="${t.barcode}"
            data-name="${t.name}"
            title="Delete from Catalog"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join(""),Ce()}function Ce(){document.querySelectorAll(".copy-barcode-btn").forEach(e=>{e.addEventListener("click",()=>{const o=e.dataset.barcode;navigator.clipboard.writeText(o),m(`Copied barcode: ${o}`)})}),document.querySelectorAll(".open-qr-btn").forEach(e=>{e.addEventListener("click",()=>{const o=e.dataset.barcode,n=l.find(t=>t.barcode===o);n&&te(n)})}),document.querySelectorAll(".edit-prod-btn").forEach(e=>{e.addEventListener("click",()=>{const o=e.dataset.barcode,n=l.find(t=>t.barcode===o);n&&ke(n)})}),document.querySelectorAll(".delete-prod-btn").forEach(e=>{e.addEventListener("click",async()=>{const o=e.dataset.barcode,n=e.dataset.name;if(confirm(`Are you sure you want to delete "${n}" [${o}] from Cloud Firestore?`))try{await p.delete(o),m(`Deleted "${n}"`),k()}catch(t){alert(`Delete failed: ${t.message}`)}})})}function Ie(){K.reset(),_.value="false",i.disabled=!1,s=null,I.value="",v.src="",f.classList.add("hidden"),b.classList.remove("hidden"),w.classList.add("hidden"),L.textContent="Or paste image URL",V.textContent="Upload New Product to Happy Mart",E.textContent="Save Product to Cloud",d.classList.add("hidden"),R.classList.add("hidden"),S.classList.remove("hidden"),i.focus()}function ke(e){_.value="true",i.value=e.barcode,i.disabled=!0,M.value=e.name||"",W.value=e.category||"",J.value=(e.price||e.unit_price||0).toFixed(2),Y.value=e.stock_quantity??100,X.value=e.unit||"pack",F.value=e.image_url||"",Z.value=e.description||"",s=null,e.image_url?(v.src=e.image_url,T.textContent="Current Product Image",U.textContent="Cloud Image",b.classList.add("hidden"),f.classList.remove("hidden")):(v.src="",f.classList.add("hidden"),b.classList.remove("hidden")),V.textContent=`Edit Product: ${e.name}`,E.textContent="Update Product in Cloud",d.classList.add("hidden"),R.classList.add("hidden"),S.classList.remove("hidden"),M.focus()}function D(){S.classList.add("hidden")}me.addEventListener("click",Ie);pe.addEventListener("click",D);ge.addEventListener("click",D);be.addEventListener("click",()=>{const e=Math.floor(1e8+Math.random()*9e8);i.value=`8964${e}`,m(`Generated barcode: ${i.value}`)});K.addEventListener("submit",async e=>{var H;e.preventDefault(),d.classList.add("hidden"),R.classList.add("hidden");const o=_.value==="true",n=i.value.trim(),t=M.value.trim(),h=W.value.trim(),r=parseFloat(J.value)||0,ne=parseInt(Y.value,10)||0,ae=X.value,re=Z.value.trim();if(!n||!/^\d{8,14}$/.test(n)){d.textContent="Barcode must be between 8 and 14 numeric digits.",d.classList.remove("hidden");return}if(r<=0){d.textContent="Unit price must be greater than zero.",d.classList.remove("hidden");return}E.textContent="Uploading Image...";try{let c=F.value.trim();if(s)try{const x=await p.uploadImage(s);(H=x.data)!=null&&H.image_url&&(c=x.data.image_url)}catch{c=s}c||(c="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"),E.textContent=o?"Updating Firestore...":"Saving to Firestore...";const $={barcode:n,name:t,category:h,unit_price:r,price:r,stock_quantity:ne,unit:ae,image_url:c,description:re,tax_rate:.18,is_active:!0};o?(await p.update(n,$),m(`Product "${t}" updated successfully!`)):(await p.create($),m(`Product "${t}" successfully uploaded to Cloud Firestore!`)),D(),await k();const de=l.find(x=>x.barcode===n)||$;te(de)}catch(c){d.textContent=c.message||"Operation failed. Please try again.",d.classList.remove("hidden")}finally{E.textContent=o?"Update Product in Cloud":"Save Product to Cloud"}});async function te(e){if(!(!e||!e.barcode)){a=e,ve.textContent=e.name||"Product",he.textContent=e.category||"Retail Item",xe.textContent=e.barcode;try{await se.toCanvas(z,e.barcode,{width:200,margin:2,color:{dark:"#1B365D",light:"#FFFFFF"}}),C.classList.remove("hidden")}catch(o){m(`Failed to generate QR code: ${o.message}`,!1)}}}function oe(){C.classList.add("hidden"),a=null}fe.addEventListener("click",oe);C.addEventListener("click",e=>{e.target===C&&oe()});ye.addEventListener("click",()=>{if(!a)return;const e=z.toDataURL("image/png"),o=document.createElement("a");o.download=`QR_${a.barcode}_${(a.name||"product").replace(/\s+/g,"_")}.png`,o.href=e,o.click(),m("QR Code downloaded successfully!")});Ee.addEventListener("click",()=>{if(!a)return;const e=z.toDataURL("image/png"),o=window.open("","_blank");o.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Happy Mart Product QR - ${a.name}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; text-align: center; padding: 24px; margin: 0; }
          .card { border: 2px dashed #cbd5e1; border-radius: 16px; padding: 20px; max-width: 280px; margin: 0 auto; }
          h2 { font-size: 16px; margin: 0 0 4px 0; color: #0f172a; }
          p { font-size: 12px; margin: 0 0 16px 0; color: #64748b; }
          .barcode { font-family: monospace; font-size: 14px; font-weight: bold; color: #1e3a8a; background: #eff6ff; padding: 4px 10px; border-radius: 6px; display: inline-block; margin-top: 12px; }
          .price { font-size: 15px; font-weight: bold; color: #047857; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>${a.name}</h2>
          <p>${a.category||"Retail Product"}</p>
          <img src="${e}" width="180" height="180" />
          <br/>
          <div class="barcode">${a.barcode}</div>
          <div class="price">PKR ${(a.price||a.unit_price||0).toLocaleString()}</div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        <\/script>
      </body>
    </html>
  `),o.document.close()});O.addEventListener("input",A);y.addEventListener("change",A);ue.addEventListener("click",k);k();
