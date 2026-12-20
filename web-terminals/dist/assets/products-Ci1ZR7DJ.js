import{a as te,S as ae,P as f}from"./api-BNQ4XUm9.js";import{b as he}from"./browser-CjSdxGTc.js";const s=e=>document.getElementById(e),J=s("tax-editor"),x=s("tax-edit-id"),d=s("product-tax"),A=s("tax-status");let I=[],ne={};function oe(e){return e.name+" ("+Number((e.rate*100).toFixed(2))+"%)"+(e.enabled?"":" — disabled")}function z(e={}){ne=e,d.replaceChildren(new Option("Zero-rated (0%)","")),!e.tax_rate_id&&e.tax_rate&&d.add(new Option("Existing product rate ("+Number((e.tax_rate*100).toFixed(2))+"%)","legacy"));for(const t of I)(t.enabled||t.id===e.tax_rate_id)&&d.add(new Option(oe(t),t.id));e.tax_rate_id&&!I.some(t=>t.id===e.tax_rate_id)&&d.add(new Option("Keep assigned rate",e.tax_rate_id)),d.value=e.tax_rate_id||(e.tax_rate?"legacy":"")}function ye(){return d.value==="legacy"?{}:{tax_rate_id:d.value||null,tax_rate:0}}function re(){const e=I.find(t=>t.id===x.value);s("tax-name").value=(e==null?void 0:e.name)??"",s("tax-percent").value=e?Number((e.rate*100).toFixed(2)):"",s("tax-enabled").checked=(e==null?void 0:e.enabled)??!0}async function Y(e=""){const{data:t}=await te("/tax-rates");I=t.rates,x.replaceChildren(new Option("New rate",""));for(const a of I)x.add(new Option(oe(a),a.id));x.value=e,re();const n=d.value;z(ne),[...d.options].some(a=>a.value===n)&&(d.value=n)}function Ee(e){x.onchange=re,J.onsubmit=async t=>{t.preventDefault();const n=J.querySelector("button");if(!n.disabled){n.disabled=!0;try{const a=x.value,{data:r}=await te(a?"/tax-rates/"+encodeURIComponent(a):"/tax-rates",a?"PUT":"POST",{name:s("tax-name").value.trim(),rate:s("tax-percent").valueAsNumber/100,enabled:s("tax-enabled").checked});await Y(r.rate.id),await e(),A.textContent="Tax rate saved."}catch(a){A.textContent=a.message}finally{n.disabled=!1}}},Y().catch(t=>{A.textContent=t.message})}const v=ae.getUser();if(!v||v.role!=="ADMIN"&&v.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Z=document.getElementById("products-admin-name");Z&&v&&(Z.textContent=v.name||v.email);const X=document.getElementById("products-logout-btn");X&&X.addEventListener("click",()=>{ae.clearCredentials(),window.location.href="/index.html"});let m=[],F=[],l=null;const we=document.getElementById("stat-total-products"),Le=document.getElementById("stat-total-stock"),Be=document.getElementById("stat-total-categories"),de=document.getElementById("search-input"),B=document.getElementById("category-filter"),Ce=document.getElementById("refresh-btn"),_=document.getElementById("products-table-body"),N=document.getElementById("product-modal"),se=document.getElementById("modal-title"),Ie=document.getElementById("open-upload-modal-btn"),ke=document.getElementById("close-modal-btn"),$e=document.getElementById("cancel-modal-btn"),ce=document.getElementById("product-form"),D=document.getElementById("form-is-edit"),p=document.getElementById("form-barcode"),R=document.getElementById("form-name"),ie=document.getElementById("form-category"),le=document.getElementById("form-price"),ue=document.getElementById("form-stock"),me=document.getElementById("form-unit"),H=document.getElementById("form-image"),pe=document.getElementById("form-description"),i=document.getElementById("modal-error"),Q=document.getElementById("modal-success"),C=document.getElementById("save-btn-text"),Pe=document.getElementById("generate-barcode-btn"),g=document.getElementById("dropzone-container"),q=document.getElementById("form-file-input"),h=document.getElementById("dropzone-content"),y=document.getElementById("image-preview-box"),E=document.getElementById("preview-thumbnail"),O=document.getElementById("preview-filename"),V=document.getElementById("preview-filesize"),U=document.getElementById("remove-image-btn"),$=document.getElementById("toggle-url-mode-btn"),P=document.getElementById("url-input-container"),M=document.getElementById("qr-modal"),_e=document.getElementById("close-qr-modal-btn"),Me=document.getElementById("qr-product-name"),qe=document.getElementById("qr-product-category"),Te=document.getElementById("qr-product-barcode"),j=document.getElementById("qr-canvas"),Se=document.getElementById("download-qr-btn"),Ae=document.getElementById("print-qr-btn");let o=null;const ee=document.getElementById("toast"),Fe=document.getElementById("toast-message");function Re(e){return`PKR ${Number(e||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function b(e,t=!0){Fe.textContent=e,ee.className=`fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-100 translate-y-0 flex items-center space-x-2 ${t?"bg-brand border border-slate-700":"bg-red-900 border border-red-700"}`,setTimeout(()=>{ee.className="fixed bottom-6 right-6 z-50 bg-brand text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none flex items-center space-x-2"},3500)}function ge(e){if(!e)return;if(!e.type.startsWith("image/")){alert("Please select a valid image file (PNG, JPG, or WEBP).");return}if(e.size>5*1024*1024){alert("Image file size must be less than 5MB.");return}const t=new FileReader;t.onload=n=>{l=n.target.result,E.src=l,O.textContent=e.name,V.textContent=`${(e.size/1024).toFixed(1)} KB (Local upload ready)`,h.classList.add("hidden"),y.classList.remove("hidden")},t.readAsDataURL(e)}g.addEventListener("click",e=>{e.target!==U&&!U.contains(e.target)&&q.click()});q.addEventListener("change",e=>{e.target.files&&e.target.files[0]&&ge(e.target.files[0])});g.addEventListener("dragover",e=>{e.preventDefault(),g.classList.add("border-brand","bg-brand-50/50")});g.addEventListener("dragleave",()=>{g.classList.remove("border-brand","bg-brand-50/50")});g.addEventListener("drop",e=>{e.preventDefault(),g.classList.remove("border-brand","bg-brand-50/50"),e.dataTransfer.files&&e.dataTransfer.files[0]&&ge(e.dataTransfer.files[0])});U.addEventListener("click",e=>{e.stopPropagation(),l=null,q.value="",E.src="",y.classList.add("hidden"),h.classList.remove("hidden")});$.addEventListener("click",()=>{P.classList.contains("hidden")?(P.classList.remove("hidden"),$.textContent="Hide URL options"):(P.classList.add("hidden"),$.textContent="Or paste image URL")});document.querySelectorAll(".preset-img-btn").forEach(e=>{e.addEventListener("click",()=>{H.value=e.dataset.url,l=null,E.src=e.dataset.url,O.textContent="Preset Retail Photo",V.textContent="Online CDN URL",h.classList.add("hidden"),y.classList.remove("hidden")})});async function k(){var e,t,n,a;_.innerHTML=`
    <tr>
      <td colspan="7" class="py-12 text-center text-slate-400">
        <svg class="w-8 h-8 mx-auto text-brand animate-spin mb-2" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>Querying live Cloud Firestore /products collection...</span>
      </td>
    </tr>
  `;try{const[r,c]=await Promise.all([f.search("","All",200,0),f.getCategories()]);m=((e=r.data)==null?void 0:e.products)||[],F=((t=c.data)==null?void 0:t.categories)||[];const T=B.value;B.innerHTML='<option value="All">All Categories</option>'+F.map(w=>`<option value="${w.category}">${w.category} (${w.count})</option>`).join(""),B.value=T,Ue(),K()}catch(r){_.innerHTML=`
      <tr>
        <td colspan="7" class="py-10 text-center text-red-600">
          ${((a=(n=r.data)==null?void 0:n.error)==null?void 0:a.code)==="DATABASE_QUOTA"?"Database quota reached. Inventory is temporarily unavailable.":"Inventory unavailable. Select Refresh data to retry."}
        </td>
      </tr>
    `}}function Ue(){we.textContent=m.length;const e=m.reduce((t,n)=>t+(parseInt(n.stock_quantity,10)||0),0);Le.textContent=e.toLocaleString(),Be.textContent=F.length||9}function K(){const e=de.value.trim().toLowerCase(),t=B.value,n=m.filter(a=>{const r=t==="All"||a.category===t,c=!e||a.name&&a.name.toLowerCase().includes(e)||a.barcode&&a.barcode.includes(e)||a.category&&a.category.toLowerCase().includes(e);return r&&c});if(n.length===0){_.innerHTML=`
      <tr>
        <td colspan="7" class="py-12 text-center text-slate-400">
          <p class="font-semibold text-slate-600">No products match your filter criteria.</p>
          <p class="text-xs text-slate-400 mt-1">Try another search keyword or select "Add product".</p>
        </td>
      </tr>
    `;return}_.innerHTML=n.map(a=>`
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
        <span class="font-bold text-slate-900 block text-xs">${Re(a.price||a.unit_price)}</span>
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
  `).join(""),ze()}function ze(){document.querySelectorAll(".copy-barcode-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode;navigator.clipboard.writeText(t),b(`Copied barcode: ${t}`)})}),document.querySelectorAll(".open-qr-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=m.find(a=>a.barcode===t);n&&be(n)})}),document.querySelectorAll(".edit-prod-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=m.find(a=>a.barcode===t);n&&De(n)})}),document.querySelectorAll(".delete-prod-btn").forEach(e=>{e.addEventListener("click",async()=>{const t=e.dataset.barcode,n=e.dataset.name;if(confirm(`Are you sure you want to delete "${n}" [${t}] from Cloud Firestore?`))try{await f.delete(t),b(`Deleted "${n}"`),k()}catch(a){alert(`Delete failed: ${a.message}`)}})})}function Ne(){ce.reset(),z(),D.value="false",p.disabled=!1,l=null,q.value="",E.src="",y.classList.add("hidden"),h.classList.remove("hidden"),P.classList.add("hidden"),$.textContent="Or paste image URL",se.textContent="Upload New Product to Happy Mart",C.textContent="Save Product to Cloud",i.classList.add("hidden"),Q.classList.add("hidden"),N.classList.remove("hidden"),p.focus()}function De(e){z(e),D.value="true",p.value=e.barcode,p.disabled=!0,R.value=e.name||"",ie.value=e.category||"",le.value=(e.price||e.unit_price||0).toFixed(2),ue.value=e.stock_quantity??100,me.value=e.unit||"pack",H.value=e.image_url||"",pe.value=e.description||"",l=null,e.image_url?(E.src=e.image_url,O.textContent="Current Product Image",V.textContent="Cloud Image",h.classList.add("hidden"),y.classList.remove("hidden")):(E.src="",y.classList.add("hidden"),h.classList.remove("hidden")),se.textContent=`Edit Product: ${e.name}`,C.textContent="Update Product in Cloud",i.classList.add("hidden"),Q.classList.add("hidden"),N.classList.remove("hidden"),R.focus()}function G(){N.classList.add("hidden")}Ie.addEventListener("click",Ne);ke.addEventListener("click",G);$e.addEventListener("click",G);Pe.addEventListener("click",()=>{const e=Math.floor(1e8+Math.random()*9e8);p.value=`8964${e}`,b(`Generated barcode: ${p.value}`)});function He(e){if(!/^\d{13}$/.test(e))return!1;const t=e.split("").map(Number);return(10-t.slice(0,12).reduce((a,r,c)=>a+r*(c%2===0?1:3),0)%10)%10===t[12]}ce.addEventListener("submit",async e=>{var W;e.preventDefault(),i.classList.add("hidden"),Q.classList.add("hidden");const t=D.value==="true",n=p.value.trim(),a=R.value.trim(),r=ie.value.trim(),c=parseFloat(le.value)||0,T=parseInt(ue.value,10)||0,w=me.value,xe=pe.value.trim();if(!n||(t?!/^\d{13}$/.test(n):!He(n))){i.textContent=t?"Barcode must be 13 numeric digits.":"Barcode must be a valid 13-digit EAN-13 code (check digit included).",i.classList.remove("hidden");return}if(c<=0){i.textContent="Unit price must be greater than zero.",i.classList.remove("hidden");return}C.textContent="Uploading Image...";try{let u=H.value.trim();if(l)try{const L=await f.uploadImage(l);(W=L.data)!=null&&W.image_url&&(u=L.data.image_url)}catch{u=l}u||(u="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"),C.textContent=t?"Updating Firestore...":"Saving to Firestore...";const S={barcode:n,name:a,category:r,unit_price:c,price:c,stock_quantity:T,unit:w,image_url:u,description:xe,...ye(),is_active:!0};t?(await f.update(n,S),b(`Product "${a}" updated successfully!`)):(await f.create(S),b(`Product "${a}" successfully uploaded to Cloud Firestore!`)),G(),await k();const ve=m.find(L=>L.barcode===n)||S;be(ve)}catch(u){i.textContent=u.message||"Operation failed. Please try again.",i.classList.remove("hidden")}finally{C.textContent=t?"Update Product in Cloud":"Save Product to Cloud"}});async function be(e){if(!(!e||!e.barcode)){o=e,Me.textContent=e.name||"Product",qe.textContent=e.category||"Retail Item",Te.textContent=e.barcode;try{await he.toCanvas(j,e.barcode,{width:200,margin:2,color:{dark:getComputedStyle(document.documentElement).getPropertyValue("--brand").trim(),light:"#FFFFFF"}}),M.classList.remove("hidden")}catch(t){b(`Failed to generate QR code: ${t.message}`,!1)}}}function fe(){M.classList.add("hidden"),o=null}_e.addEventListener("click",fe);M.addEventListener("click",e=>{e.target===M&&fe()});Se.addEventListener("click",()=>{if(!o)return;const e=j.toDataURL("image/png"),t=document.createElement("a");t.download=`QR_${o.barcode}_${(o.name||"product").replace(/\s+/g,"_")}.png`,t.href=e,t.click(),b("QR Code downloaded successfully!")});Ae.addEventListener("click",()=>{if(!o)return;const e=j.toDataURL("image/png"),t=window.open("","_blank");t.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Happy Mart Product QR - ${o.name}</title>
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
          <h2>${o.name}</h2>
          <p>${o.category||"Retail Product"}</p>
          <img src="${e}" width="180" height="180" />
          <br/>
          <div class="barcode">${o.barcode}</div>
          <div class="price">PKR ${(o.price||o.unit_price||0).toLocaleString()}</div>
        </div>
        <script>
          window.onload = function() { window.print(); }
        <\/script>
      </body>
    </html>
  `),t.document.close()});de.addEventListener("input",K);B.addEventListener("change",K);Ce.addEventListener("click",k);Ee(k);k();
