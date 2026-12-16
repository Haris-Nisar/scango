import{a as X,S as ee,P as f}from"./api-DTbOXfNN.js";import{b as he}from"./browser-CjSdxGTc.js";const s=e=>document.getElementById(e),G=s("tax-editor"),x=s("tax-edit-id"),d=s("product-tax"),F=s("tax-status");let C=[],te={};function ae(e){return e.name+" ("+Number((e.rate*100).toFixed(2))+"%)"+(e.enabled?"":" — disabled")}function A(e={}){te=e,d.replaceChildren(new Option("Zero-rated (0%)","")),!e.tax_rate_id&&e.tax_rate&&d.add(new Option("Existing product rate ("+Number((e.tax_rate*100).toFixed(2))+"%)","legacy"));for(const t of C)(t.enabled||t.id===e.tax_rate_id)&&d.add(new Option(ae(t),t.id));e.tax_rate_id&&!C.some(t=>t.id===e.tax_rate_id)&&d.add(new Option("Keep assigned rate",e.tax_rate_id)),d.value=e.tax_rate_id||(e.tax_rate?"legacy":"")}function ye(){return d.value==="legacy"?{}:{tax_rate_id:d.value||null,tax_rate:0}}function ne(){const e=C.find(t=>t.id===x.value);s("tax-name").value=(e==null?void 0:e.name)??"",s("tax-percent").value=e?Number((e.rate*100).toFixed(2)):"",s("tax-enabled").checked=(e==null?void 0:e.enabled)??!0}async function W(e=""){const{data:t}=await X("/tax-rates");C=t.rates,x.replaceChildren(new Option("New rate",""));for(const a of C)x.add(new Option(ae(a),a.id));x.value=e,ne();const n=d.value;A(te),[...d.options].some(a=>a.value===n)&&(d.value=n)}function Ee(e){x.onchange=ne,G.onsubmit=async t=>{t.preventDefault();const n=G.querySelector("button");if(!n.disabled){n.disabled=!0;try{const a=x.value,{data:c}=await X(a?"/tax-rates/"+encodeURIComponent(a):"/tax-rates",a?"PUT":"POST",{name:s("tax-name").value.trim(),rate:s("tax-percent").valueAsNumber/100,enabled:s("tax-enabled").checked});await W(c.rate.id),await e(),F.textContent="Tax rate saved."}catch(a){F.textContent=a.message}finally{n.disabled=!1}}},W().catch(t=>{F.textContent=t.message})}const v=ee.getUser();if(!v||v.role!=="ADMIN"&&v.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const J=document.getElementById("products-admin-name");J&&v&&(J.textContent=v.name||v.email);const Y=document.getElementById("products-logout-btn");Y&&Y.addEventListener("click",()=>{ee.clearCredentials(),window.location.href="/index.html"});let m=[],T=[],l=null;const we=document.getElementById("stat-total-products"),Le=document.getElementById("stat-total-stock"),Be=document.getElementById("stat-total-categories"),oe=document.getElementById("search-input"),L=document.getElementById("category-filter"),Ce=document.getElementById("refresh-btn"),P=document.getElementById("products-table-body"),U=document.getElementById("product-modal"),re=document.getElementById("modal-title"),Ie=document.getElementById("open-upload-modal-btn"),ke=document.getElementById("close-modal-btn"),$e=document.getElementById("cancel-modal-btn"),de=document.getElementById("product-form"),z=document.getElementById("form-is-edit"),p=document.getElementById("form-barcode"),S=document.getElementById("form-name"),se=document.getElementById("form-category"),ce=document.getElementById("form-price"),ie=document.getElementById("form-stock"),le=document.getElementById("form-unit"),N=document.getElementById("form-image"),ue=document.getElementById("form-description"),i=document.getElementById("modal-error"),D=document.getElementById("modal-success"),B=document.getElementById("save-btn-text"),Pe=document.getElementById("generate-barcode-btn"),g=document.getElementById("dropzone-container"),M=document.getElementById("form-file-input"),h=document.getElementById("dropzone-content"),y=document.getElementById("image-preview-box"),E=document.getElementById("preview-thumbnail"),H=document.getElementById("preview-filename"),Q=document.getElementById("preview-filesize"),R=document.getElementById("remove-image-btn"),k=document.getElementById("toggle-url-mode-btn"),$=document.getElementById("url-input-container"),_=document.getElementById("qr-modal"),_e=document.getElementById("close-qr-modal-btn"),Me=document.getElementById("qr-product-name"),qe=document.getElementById("qr-product-category"),Fe=document.getElementById("qr-product-barcode"),O=document.getElementById("qr-canvas"),Te=document.getElementById("download-qr-btn"),Se=document.getElementById("print-qr-btn");let o=null;const Z=document.getElementById("toast"),Re=document.getElementById("toast-message");function Ae(e){return`PKR ${Number(e||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}function b(e,t=!0){Re.textContent=e,Z.className=`fixed bottom-6 right-6 z-50 text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-100 translate-y-0 flex items-center space-x-2 ${t?"bg-brand border border-slate-700":"bg-red-900 border border-red-700"}`,setTimeout(()=>{Z.className="fixed bottom-6 right-6 z-50 bg-brand text-white px-5 py-3 rounded-xl text-xs font-semibold shadow-2xl transition-all duration-300 opacity-0 translate-y-4 pointer-events-none flex items-center space-x-2"},3500)}function me(e){if(!e)return;if(!e.type.startsWith("image/")){alert("Please select a valid image file (PNG, JPG, or WEBP).");return}if(e.size>5*1024*1024){alert("Image file size must be less than 5MB.");return}const t=new FileReader;t.onload=n=>{l=n.target.result,E.src=l,H.textContent=e.name,Q.textContent=`${(e.size/1024).toFixed(1)} KB (Local upload ready)`,h.classList.add("hidden"),y.classList.remove("hidden")},t.readAsDataURL(e)}g.addEventListener("click",e=>{e.target!==R&&!R.contains(e.target)&&M.click()});M.addEventListener("change",e=>{e.target.files&&e.target.files[0]&&me(e.target.files[0])});g.addEventListener("dragover",e=>{e.preventDefault(),g.classList.add("border-brand","bg-brand-50/50")});g.addEventListener("dragleave",()=>{g.classList.remove("border-brand","bg-brand-50/50")});g.addEventListener("drop",e=>{e.preventDefault(),g.classList.remove("border-brand","bg-brand-50/50"),e.dataTransfer.files&&e.dataTransfer.files[0]&&me(e.dataTransfer.files[0])});R.addEventListener("click",e=>{e.stopPropagation(),l=null,M.value="",E.src="",y.classList.add("hidden"),h.classList.remove("hidden")});k.addEventListener("click",()=>{$.classList.contains("hidden")?($.classList.remove("hidden"),k.textContent="Hide URL options"):($.classList.add("hidden"),k.textContent="Or paste image URL")});document.querySelectorAll(".preset-img-btn").forEach(e=>{e.addEventListener("click",()=>{N.value=e.dataset.url,l=null,E.src=e.dataset.url,H.textContent="Preset Retail Photo",Q.textContent="Online CDN URL",h.classList.add("hidden"),y.classList.remove("hidden")})});async function I(){var e,t;P.innerHTML=`
    <tr>
      <td colspan="7" class="py-12 text-center text-slate-400">
        <svg class="w-8 h-8 mx-auto text-brand animate-spin mb-2" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
        <span>Querying live Cloud Firestore /products collection...</span>
      </td>
    </tr>
  `;try{const[n,a]=await Promise.all([f.search("","All",200,0),f.getCategories()]);m=((e=n.data)==null?void 0:e.products)||[],T=((t=a.data)==null?void 0:t.categories)||[];const c=L.value;L.innerHTML='<option value="All">All Categories</option>'+T.map(r=>`<option value="${r.category}">${r.category} (${r.count})</option>`).join(""),L.value=c,Ue(),V()}catch(n){P.innerHTML=`
      <tr>
        <td colspan="7" class="py-10 text-center text-red-600">
          Failed to load inventory: ${n.message}. Check if backend is running on port 5000.
        </td>
      </tr>
    `}}function Ue(){we.textContent=m.length;const e=m.reduce((t,n)=>t+(parseInt(n.stock_quantity,10)||0),0);Le.textContent=e.toLocaleString(),Be.textContent=T.length||9}function V(){const e=oe.value.trim().toLowerCase(),t=L.value,n=m.filter(a=>{const c=t==="All"||a.category===t,r=!e||a.name&&a.name.toLowerCase().includes(e)||a.barcode&&a.barcode.includes(e)||a.category&&a.category.toLowerCase().includes(e);return c&&r});if(n.length===0){P.innerHTML=`
      <tr>
        <td colspan="7" class="py-12 text-center text-slate-400">
          <p class="font-semibold text-slate-600">No products match your filter criteria.</p>
          <p class="text-xs text-slate-400 mt-1">Try another search keyword or select "Add product".</p>
        </td>
      </tr>
    `;return}P.innerHTML=n.map(a=>`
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
        <span class="font-bold text-slate-900 block text-xs">${Ae(a.price||a.unit_price)}</span>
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
  `).join(""),ze()}function ze(){document.querySelectorAll(".copy-barcode-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode;navigator.clipboard.writeText(t),b(`Copied barcode: ${t}`)})}),document.querySelectorAll(".open-qr-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=m.find(a=>a.barcode===t);n&&pe(n)})}),document.querySelectorAll(".edit-prod-btn").forEach(e=>{e.addEventListener("click",()=>{const t=e.dataset.barcode,n=m.find(a=>a.barcode===t);n&&De(n)})}),document.querySelectorAll(".delete-prod-btn").forEach(e=>{e.addEventListener("click",async()=>{const t=e.dataset.barcode,n=e.dataset.name;if(confirm(`Are you sure you want to delete "${n}" [${t}] from Cloud Firestore?`))try{await f.delete(t),b(`Deleted "${n}"`),I()}catch(a){alert(`Delete failed: ${a.message}`)}})})}function Ne(){de.reset(),A(),z.value="false",p.disabled=!1,l=null,M.value="",E.src="",y.classList.add("hidden"),h.classList.remove("hidden"),$.classList.add("hidden"),k.textContent="Or paste image URL",re.textContent="Upload New Product to Happy Mart",B.textContent="Save Product to Cloud",i.classList.add("hidden"),D.classList.add("hidden"),U.classList.remove("hidden"),p.focus()}function De(e){A(e),z.value="true",p.value=e.barcode,p.disabled=!0,S.value=e.name||"",se.value=e.category||"",ce.value=(e.price||e.unit_price||0).toFixed(2),ie.value=e.stock_quantity??100,le.value=e.unit||"pack",N.value=e.image_url||"",ue.value=e.description||"",l=null,e.image_url?(E.src=e.image_url,H.textContent="Current Product Image",Q.textContent="Cloud Image",h.classList.add("hidden"),y.classList.remove("hidden")):(E.src="",y.classList.add("hidden"),h.classList.remove("hidden")),re.textContent=`Edit Product: ${e.name}`,B.textContent="Update Product in Cloud",i.classList.add("hidden"),D.classList.add("hidden"),U.classList.remove("hidden"),S.focus()}function j(){U.classList.add("hidden")}Ie.addEventListener("click",Ne);ke.addEventListener("click",j);$e.addEventListener("click",j);Pe.addEventListener("click",()=>{const e=Math.floor(1e8+Math.random()*9e8);p.value=`8964${e}`,b(`Generated barcode: ${p.value}`)});function He(e){if(!/^\d{13}$/.test(e))return!1;const t=e.split("").map(Number);return(10-t.slice(0,12).reduce((a,c,r)=>a+c*(r%2===0?1:3),0)%10)%10===t[12]}de.addEventListener("submit",async e=>{var K;e.preventDefault(),i.classList.add("hidden"),D.classList.add("hidden");const t=z.value==="true",n=p.value.trim(),a=S.value.trim(),c=se.value.trim(),r=parseFloat(ce.value)||0,be=parseInt(ie.value,10)||0,fe=le.value,xe=ue.value.trim();if(!n||(t?!/^\d{13}$/.test(n):!He(n))){i.textContent=t?"Barcode must be 13 numeric digits.":"Barcode must be a valid 13-digit EAN-13 code (check digit included).",i.classList.remove("hidden");return}if(r<=0){i.textContent="Unit price must be greater than zero.",i.classList.remove("hidden");return}B.textContent="Uploading Image...";try{let u=N.value.trim();if(l)try{const w=await f.uploadImage(l);(K=w.data)!=null&&K.image_url&&(u=w.data.image_url)}catch{u=l}u||(u="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80"),B.textContent=t?"Updating Firestore...":"Saving to Firestore...";const q={barcode:n,name:a,category:c,unit_price:r,price:r,stock_quantity:be,unit:fe,image_url:u,description:xe,...ye(),is_active:!0};t?(await f.update(n,q),b(`Product "${a}" updated successfully!`)):(await f.create(q),b(`Product "${a}" successfully uploaded to Cloud Firestore!`)),j(),await I();const ve=m.find(w=>w.barcode===n)||q;pe(ve)}catch(u){i.textContent=u.message||"Operation failed. Please try again.",i.classList.remove("hidden")}finally{B.textContent=t?"Update Product in Cloud":"Save Product to Cloud"}});async function pe(e){if(!(!e||!e.barcode)){o=e,Me.textContent=e.name||"Product",qe.textContent=e.category||"Retail Item",Fe.textContent=e.barcode;try{await he.toCanvas(O,e.barcode,{width:200,margin:2,color:{dark:getComputedStyle(document.documentElement).getPropertyValue("--brand").trim(),light:"#FFFFFF"}}),_.classList.remove("hidden")}catch(t){b(`Failed to generate QR code: ${t.message}`,!1)}}}function ge(){_.classList.add("hidden"),o=null}_e.addEventListener("click",ge);_.addEventListener("click",e=>{e.target===_&&ge()});Te.addEventListener("click",()=>{if(!o)return;const e=O.toDataURL("image/png"),t=document.createElement("a");t.download=`QR_${o.barcode}_${(o.name||"product").replace(/\s+/g,"_")}.png`,t.href=e,t.click(),b("QR Code downloaded successfully!")});Se.addEventListener("click",()=>{if(!o)return;const e=O.toDataURL("image/png"),t=window.open("","_blank");t.document.write(`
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
  `),t.document.close()});oe.addEventListener("input",V);L.addEventListener("change",V);Ce.addEventListener("click",I);Ee(I);I();
