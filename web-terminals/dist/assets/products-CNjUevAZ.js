import{a as te,S as ae,P as h}from"./api-BC00xZtb.js";import{b as ve}from"./browser-CjSdxGTc.js";const i=e=>document.getElementById(e),J=i("tax-editor"),v=i("tax-edit-id"),c=i("product-tax"),R=i("tax-status");let k=[],ne={};function oe(e){return e.name+" ("+Number((e.rate*100).toFixed(2))+"%)"+(e.enabled?"":" — disabled")}function z(e={}){ne=e,c.replaceChildren(new Option("Zero-rated (0%)","")),!e.tax_rate_id&&e.tax_rate&&c.add(new Option("Existing product rate ("+Number((e.tax_rate*100).toFixed(2))+"%)","legacy"));for(const t of k)(t.enabled||t.id===e.tax_rate_id)&&c.add(new Option(oe(t),t.id));e.tax_rate_id&&!k.some(t=>t.id===e.tax_rate_id)&&c.add(new Option("Keep assigned rate",e.tax_rate_id)),c.value=e.tax_rate_id||(e.tax_rate?"legacy":"")}function ye(){return c.value==="legacy"?{}:{tax_rate_id:c.value||null,tax_rate:0}}function re(){const e=k.find(t=>t.id===v.value);i("tax-name").value=(e==null?void 0:e.name)??"",i("tax-percent").value=e?Number((e.rate*100).toFixed(2)):"",i("tax-enabled").checked=(e==null?void 0:e.enabled)??!0}async function Y(e=""){const{data:t}=await te("/tax-rates");k=t.rates,v.replaceChildren(new Option("New rate",""));for(const a of k)v.add(new Option(oe(a),a.id));v.value=e,re();const n=c.value;z(ne),[...c.options].some(a=>a.value===n)&&(c.value=n)}function Ee(e){v.onchange=re,J.onsubmit=async t=>{t.preventDefault();const n=J.querySelector("button");if(!n.disabled){n.disabled=!0;try{const a=v.value,{data:o}=await te(a?"/tax-rates/"+encodeURIComponent(a):"/tax-rates",a?"PUT":"POST",{name:i("tax-name").value.trim(),rate:i("tax-percent").valueAsNumber/100,enabled:i("tax-enabled").checked});await Y(o.rate.id),await e(),R.textContent="Tax rate saved."}catch(a){R.textContent=a.message}finally{n.disabled=!1}}},Y().catch(t=>{R.textContent=t.message})}const y=ae.getUser();if(!y||y.role!=="ADMIN"&&y.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Z=document.getElementById("products-admin-name");Z&&y&&(Z.textContent=y.name||y.email);const X=document.getElementById("products-logout-btn");X&&X.addEventListener("click",()=>{ae.clearCredentials(),window.location.href="/index.html"});let g=[],A=[],l=null;const we=document.getElementById("stat-total-products"),Le=document.getElementById("stat-total-stock"),Be=document.getElementById("stat-total-categories"),de=document.getElementById("search-input"),C=document.getElementById("category-filter"),Ce=document.getElementById("refresh-btn"),M=document.getElementById("products-table-body"),N=document.getElementById("product-modal"),se=document.getElementById("modal-title"),Ie=document.getElementById("open-upload-modal-btn"),ke=document.getElementById("close-modal-btn"),Pe=document.getElementById("cancel-modal-btn"),ce=document.getElementById("product-form"),D=document.getElementById("form-is-edit"),f=document.getElementById("form-barcode"),F=document.getElementById("form-name"),ie=document.getElementById("form-category"),le=document.getElementById("form-price"),ue=document.getElementById("form-stock"),me=document.getElementById("form-unit"),H=document.getElementById("form-image"),pe=document.getElementById("form-description"),m=document.getElementById("modal-error"),Q=document.getElementById("modal-success"),I=document.getElementById("save-btn-text"),$e=document.getElementById("generate-barcode-btn"),b=document.getElementById("dropzone-container"),S=document.getElementById("form-file-input"),E=document.getElementById("dropzone-content"),w=document.getElementById("image-preview-box"),L=document.getElementById("preview-thumbnail"),O=document.getElementById("preview-filename"),j=document.getElementById("preview-filesize"),U=document.getElementById("remove-image-btn"),$=document.getElementById("toggle-url-mode-btn"),_=document.getElementById("url-input-container"),q=document.getElementById("qr-modal"),_e=document.getElementById("close-qr-modal-btn"),Me=document.getElementById("qr-product-name"),qe=document.getElementById("qr-product-category"),Se=document.getElementById("qr-product-barcode"),V=document.getElementById("qr-canvas"),Te=document.getElementById("download-qr-btn"),Re=document.getElementById("print-qr-btn");let s=null;const ee=document.getElementById("toast"),Ae=document.getElementById("toast-message");function Fe(e){return`PKR ${Number(e||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function x(e,t=!0){Ae.textContent=e,ee.className=`fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-100 translate-y-0 flex items-center space-x-2 ${t?"bg-brand border border-slate-700":"bg-red-900 border border-red-700"}`,setTimeout(()=>{ee.className="fixed bottom-6 right-6 z-50 bg-brand text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none flex items-center space-x-2"},3500)}function Ue(e,t=900,n=.82){return new Promise(a=>{const o=new Image;o.onload=()=>{const r=Math.min(1,t/Math.max(o.width,o.height)),d=document.createElement("canvas");d.width=Math.round(o.width*r),d.height=Math.round(o.height*r);const u=d.getContext("2d");u.fillStyle="#fff",u.fillRect(0,0,d.width,d.height),u.drawImage(o,0,0,d.width,d.height),a(d.toDataURL("image/jpeg",n))},o.onerror=()=>a(e),o.src=e})}function ge(e){if(!e)return;if(!e.type.startsWith("image/")){alert("Please select a valid image file (PNG, JPG, or WEBP).");return}if(e.size>5*1024*1024){alert("Image file size must be less than 5MB.");return}const t=new FileReader;t.onload=async n=>{l=await Ue(n.target.result),L.src=l,O.textContent=e.name,j.textContent=`${(l.length*.75/1024).toFixed(1)} KB (Resized, ready to upload)`,E.classList.add("hidden"),w.classList.remove("hidden")},t.readAsDataURL(e)}b.addEventListener("click",e=>{e.target!==U&&!U.contains(e.target)&&S.click()});S.addEventListener("change",e=>{e.target.files&&e.target.files[0]&&ge(e.target.files[0])});b.addEventListener("dragover",e=>{e.preventDefault(),b.classList.add("border-brand","bg-brand-50/50")});b.addEventListener("dragleave",()=>{b.classList.remove("border-brand","bg-brand-50/50")});b.addEventListener("drop",e=>{e.preventDefault(),b.classList.remove("border-brand","bg-brand-50/50"),e.dataTransfer.files&&e.dataTransfer.files[0]&&ge(e.dataTransfer.files[0])});U.addEventListener("click",e=>{e.stopPropagation(),l=null,S.value="",L.src="",w.classList.add("hidden"),E.classList.remove("hidden")});$.addEventListener("click",()=>{_.classList.contains("hidden")?(_.classList.remove("hidden"),$.textContent="Hide URL options"):(_.classList.add("hidden"),$.textContent="Or paste image URL")});document.querySelectorAll(".preset-img-btn").forEach(e=>{e.addEventListener("click",()=>{H.value=e.dataset.url,l=null,L.src=e.dataset.url,O.textContent="Preset Retail Photo",j.textContent="Online CDN URL",E.classList.add("hidden"),w.classList.remove("hidden")})});async function P(){var e,t,n,a;M.innerHTML=`
    <tr>
      <td colspan="7" class="py-12 text-center text-slate-400">
        <svg class="w-8 h-8 mx-auto text-brand animate-spin mb-2" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>Querying live Cloud Firestore /products collection...</span>
      </td>
    </tr>
  `;try{const[o,r]=await Promise.all([h.search("","All",200,0),h.getCategories()]);g=((e=o.data)==null?void 0:e.products)||[],A=((t=r.data)==null?void 0:t.categories)||[];const d=C.value;C.innerHTML='<option value="All">All Categories</option>'+A.map(u=>`<option value="${u.category}">${u.category} (${u.count})</option>`).join(""),C.value=d,ze(),K()}catch(o){M.innerHTML=`
      <tr>
        <td colspan="7" class="py-10 text-center text-red-600">
          ${((a=(n=o.data)==null?void 0:n.error)==null?void 0:a.code)==="DATABASE_QUOTA"?"Database quota reached. Inventory is temporarily unavailable.":"Inventory unavailable. Select Refresh data to retry."}
        </td>
      </tr>
    `}}function ze(){we.textContent=g.length;const e=g.reduce((t,n)=>t+(parseInt(n.stock_quantity,10)||0),0);Le.textContent=e.toLocaleString(),Be.textContent=A.length||9}function K(){const e=de.value.trim().toLowerCase(),t=C.value,n=g.filter(a=>{const o=t==="All"||a.category===t,r=!e||a.name&&a.name.toLowerCase().includes(e)||a.barcode&&a.barcode.includes(e)||a.category&&a.category.toLowerCase().includes(e);return o&&r});if(n.length===0){M.innerHTML=`
      <tr>
        <td colspan="7" class="py-12 text-center text-slate-400">
          <p class="font-semibold text-slate-600">No products match your filter criteria.</p>
          <p class="text-xs text-slate-400 mt-1">Try another search keyword or select "Add product".</p>
        </td>
      </tr>
    `;return}M.innerHTML=n.map(a=>`
    <tr class="hover:bg-slate-50/80 transition-colors group">
      <!-- Product Details -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-3">
          <img 
            src="${a.image_url||"https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"}" 
            alt="${a.name}" 
            class="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0 shadow-xs"
            onerror="this.src='https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80'"
          />
          <div>
            <h4 class="font-bold text-slate-900 text-xs">${a.name}</h4>
            <p class="text-slate-400 text-[11px] line-clamp-1 max-w-xs">${a.description||"Verified retail inventory SKU"}</p>
          </div>
        </div>
      </td>

      <!-- Barcode & QR Code Trigger -->
      <td class="py-3 px-4">
        <div class="flex items-center space-x-1.5">
          <span class="font-mono text-xs font-semibold text-brand bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
            ${a.barcode}
          </span>
          <button 
            type="button" 
            class="copy-barcode-btn p-1 text-slate-400 hover:text-brand hover:bg-slate-100 rounded transition"
            data-barcode="${a.barcode}"
            title="Copy barcode"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
          </button>
          <button 
            type="button" 
            class="open-qr-btn p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition"
            data-barcode="${a.barcode}"
            title="Generate & View QR Code for this product"
          >
            <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"></path></svg>
          </button>
        </div>
      </td>

      <!-- Category -->
      <td class="py-3 px-4">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
          ${a.category}
        </span>
      </td>

      <!-- Price -->
      <td class="py-3 px-4 font-mono">
        <span class="font-bold text-slate-900 block text-xs">${Fe(a.price||a.unit_price)}</span>
        <span class="text-xs text-slate-600">Includes ${Number(((Number(a.tax_rate)||0)*100).toFixed(2))}% tax</span>
      </td>

      <!-- Stock -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold ${(a.stock_quantity||0)<30?"bg-amber-50 text-amber-700 border border-amber-200":"bg-emerald-50 text-emerald-700 border border-emerald-200"}">
          ${a.stock_quantity??100} ${a.unit||"units"}
        </span>
      </td>

      <!-- Status -->
      <td class="py-3 px-4">
        <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${a.is_active!==!1?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-slate-100 text-slate-500 border border-slate-200"}">
          <span class="w-1.5 h-1.5 rounded-full ${a.is_active!==!1?"bg-emerald-500":"bg-slate-400"} mr-1.5"></span>
          ${a.is_active!==!1?"Active":"Inactive"}
        </span>
      </td>

      <!-- Actions -->
      <td class="py-3 px-4 text-right">
        <div class="flex items-center justify-end space-x-1">
          <button 
            type="button" 
            class="edit-prod-btn p-1.5 text-slate-500 hover:text-brand hover:bg-brand-50 rounded-lg transition"
            data-barcode="${a.barcode}"
            title="Edit Product"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
          </button>
          <button 
            type="button" 
            class="delete-prod-btn p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
            data-barcode="${a.barcode}"
            data-name="${a.name}"
            title="Delete from Catalog"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join(""),Ne()}function Ne(){document.querySelectorAll(".copy-barcode-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode;navigator.clipboard.writeText(t),x(`Copied barcode: ${t}`)})}),document.querySelectorAll(".open-qr-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=g.find(a=>a.barcode===t);n&&fe(n)})}),document.querySelectorAll(".edit-prod-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=g.find(a=>a.barcode===t);n&&He(n)})}),document.querySelectorAll(".delete-prod-btn").forEach(e=>{e.addEventListener("click",async()=>{const t=e.dataset.barcode,n=e.dataset.name;if(confirm(`Are you sure you want to delete "${n}" [${t}] from Cloud Firestore?`))try{await h.delete(t),x(`Deleted "${n}"`),P()}catch(a){alert(`Delete failed: ${a.message}`)}})})}function De(){ce.reset(),z(),D.value="false",f.disabled=!1,l=null,S.value="",L.src="",w.classList.add("hidden"),E.classList.remove("hidden"),_.classList.add("hidden"),$.textContent="Or paste image URL",se.textContent="Upload New Product to Happy Mart",I.textContent="Save Product to Cloud",m.classList.add("hidden"),Q.classList.add("hidden"),N.classList.remove("hidden"),f.focus()}function He(e){z(e),D.value="true",f.value=e.barcode,f.disabled=!0,F.value=e.name||"",ie.value=e.category||"",le.value=(e.price||e.unit_price||0).toFixed(2),ue.value=e.stock_quantity??100,me.value=e.unit||"pack",H.value=e.image_url||"",pe.value=e.description||"",l=null,e.image_url?(L.src=e.image_url,O.textContent="Current Product Image",j.textContent="Cloud Image",E.classList.add("hidden"),w.classList.remove("hidden")):(L.src="",w.classList.add("hidden"),E.classList.remove("hidden")),se.textContent=`Edit Product: ${e.name}`,I.textContent="Update Product in Cloud",m.classList.add("hidden"),Q.classList.add("hidden"),N.classList.remove("hidden"),F.focus()}function G(){N.classList.add("hidden")}Ie.addEventListener("click",De);ke.addEventListener("click",G);Pe.addEventListener("click",G);$e.addEventListener("click",()=>{const e=Math.floor(1e8+Math.random()*9e8);f.value=`8964${e}`,x(`Generated barcode: ${f.value}`)});function Qe(e){if(!/^\d{13}$/.test(e))return!1;const t=e.split("").map(Number);return(10-t.slice(0,12).reduce((a,o,r)=>a+o*(r%2===0?1:3),0)%10)%10===t[12]}ce.addEventListener("submit",async e=>{var W;e.preventDefault(),m.classList.add("hidden"),Q.classList.add("hidden");const t=D.value==="true",n=f.value.trim(),a=F.value.trim(),o=ie.value.trim(),r=parseFloat(le.value)||0,d=parseInt(ue.value,10)||0,u=me.value,xe=pe.value.trim();if(!n||(t?!/^\d{13}$/.test(n):!Qe(n))){m.textContent=t?"Barcode must be 13 numeric digits.":"Barcode must be a valid 13-digit EAN-13 code (check digit included).",m.classList.remove("hidden");return}if(r<=0){m.textContent="Unit price must be greater than zero.",m.classList.remove("hidden");return}I.textContent="Uploading Image...";try{let p=H.value.trim();if(l)try{const B=await h.uploadImage(l);(W=B.data)!=null&&W.image_url&&(p=B.data.image_url)}catch{p=l}p||(p="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"),I.textContent=t?"Updating Firestore...":"Saving to Firestore...";const T={barcode:n,name:a,category:o,unit_price:r,price:r,stock_quantity:d,unit:u,image_url:p,description:xe,...ye(),is_active:!0};t?(await h.update(n,T),x(`Product "${a}" updated successfully!`)):(await h.create(T),x(`Product "${a}" successfully uploaded to Cloud Firestore!`)),G(),await P();const he=g.find(B=>B.barcode===n)||T;fe(he)}catch(p){m.textContent=p.message||"Operation failed. Please try again.",m.classList.remove("hidden")}finally{I.textContent=t?"Update Product in Cloud":"Save Product to Cloud"}});async function fe(e){if(!(!e||!e.barcode)){s=e,Me.textContent=e.name||"Product",qe.textContent=e.category||"Retail Item",Se.textContent=e.barcode;try{await ve.toCanvas(V,e.barcode,{width:200,margin:2,color:{dark:getComputedStyle(document.documentElement).getPropertyValue("--brand").trim(),light:"#FFFFFF"}}),q.classList.remove("hidden")}catch(t){x(`Failed to generate QR code: ${t.message}`,!1)}}}function be(){q.classList.add("hidden"),s=null}_e.addEventListener("click",be);q.addEventListener("click",e=>{e.target===q&&be()});Te.addEventListener("click",()=>{if(!s)return;const e=V.toDataURL("image/png"),t=document.createElement("a");t.download=`QR_${s.barcode}_${(s.name||"product").replace(/\s+/g,"_")}.png`,t.href=e,t.click(),x("QR Code downloaded successfully!")});Re.addEventListener("click",()=>{if(!s)return;const e=V.toDataURL("image/png"),t=window.open("","_blank");t.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Happy Mart Product QR - ${s.name}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; text-align: center; padding: 24px; margin: 0; }
          .card { border: 2px dashed #cbd5e1; border-radius: 16px; padding: 20px; max-width: 280px; margin: 0 auto; }
          h2 { font-size: 16px; margin: 0 0 4px 0; color: #0f172a; }
          p { font-size: 12px; margin: 0 0 16px 0; color: #64748b; }
          .barcode { font-family: monospace; font-size: 14px; font-weight: bold; color: ${getComputedStyle(document.documentElement).getPropertyValue("--brand").trim()}; background: #eef3fa; padding: 4px 10px; border-radius: 6px; display: inline-block; margin-top: 12px; }
          .price { font-size: 15px; font-weight: bold; color: #047857; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="card">
          <h2>${s.name}</h2>
          <p>${s.category||"Retail Product"}</p>
          <img src="${e}" width="180" height="180" />
          <br/>
          <div class="barcode">${s.barcode}</div>
          <div class="price">PKR ${(s.price||s.unit_price||0).toLocaleString()}</div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        <\/script>
      </body>
    </html>
  `),t.document.close()});de.addEventListener("input",K);C.addEventListener("change",K);Ce.addEventListener("click",P);Ee(P);P();
