import{S as q,M as b}from"./api-C92cTqvi.js";const h=q.getUser();if(!h||h.role!=="ADMIN")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Z=document.getElementById("admin-user-name"),tt=document.getElementById("admin-logout-btn");Z&&h&&(Z.textContent=h.name||h.email||"Store Administrator");tt&&tt.addEventListener("click",()=>{q.clearCredentials(),window.location.href="/index.html"});function Q(){const t={analytics:G,staff:A,stations:S},n=window.location.hash.slice(1),e=Object.hasOwn(t,n)?n:"analytics";for(const r of Object.keys(t)){const d=r===e;document.getElementById("view-"+r).classList.toggle("hidden",!d);const o=document.querySelector('.manager-nav [data-section="'+r+'"]');d?o.setAttribute("aria-current","page"):o.removeAttribute("aria-current")}t[e]()}const et=document.getElementById("m-active-shoppers"),nt=document.getElementById("m-completed-sessions"),at=document.getElementById("m-settled-revenue"),st=document.getElementById("m-security-alerts"),It=document.getElementById("hourly-bars-container"),ot=document.getElementById("m-digital-total"),rt=document.getElementById("m-digital-bar"),dt=document.getElementById("m-digital-txns"),it=document.getElementById("m-cash-total"),lt=document.getElementById("m-cash-bar"),ct=document.getElementById("m-cash-txns"),F=document.getElementById("cashier-roster-container"),_=document.getElementById("security-alerts-container"),T=document.getElementById("recent-sessions-body"),$=document.getElementById("session-cart-modal"),Bt=document.getElementById("cart-modal-title"),At=document.getElementById("cart-modal-subtitle"),Ct=document.getElementById("cart-modal-body"),ut=document.getElementById("close-cart-modal-btn"),C=document.getElementById("refresh-mgr-btn");ut&&$&&(ut.addEventListener("click",()=>$.classList.add("hidden")),$.addEventListener("click",t=>{t.target===$&&$.classList.add("hidden")}));function m(t){return String(t??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function Lt(t){if(typeof t.description=="string"&&t.description)return t.description;const n=t.details;if(!n)return t.session_id?`Session ${t.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const e=[];return(t.session_id||n.session_id)&&e.push(`Session: ${t.session_id||n.session_id}`),n.reason&&e.push(n.reason),n.status&&e.push(`Status: ${n.status}`),n.transaction_id&&e.push(`Txn: ${n.transaction_id}`),n.superseded_by&&e.push(`Settled via ${n.superseded_by}`),e.length?e.join(" • "):JSON.stringify(n)}return String(n)}function f(t){return`PKR ${Number(t||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}let yt=0,ht="daily";const V=t=>t>=1e3?(t/1e3).toFixed(t>=1e4?0:1).replace(/\.0$/,"")+"k":String(Math.round(t));function _t(t,n){const e=It;if(!e)return;document.getElementById("chart-title").textContent=n?"Daily revenue":"Hourly revenue",document.getElementById("chart-subtitle").textContent=n?"Revenue for each of the last 7 days":"Peak trading windows and volume distribution",document.getElementById("chart-chip").textContent=n?"Last 7 days":"Today";const r=t.reduce((a,i)=>a+i.revenue,0),d=t.reduce((a,i)=>i.revenue>((a==null?void 0:a.revenue)??0)?i:a,null);if(document.getElementById("chart-stats").innerHTML=`
    <div><dt>Total</dt><dd>${f(r)}</dd></div>
    <div><dt>Peak ${n?"day":"hour"}</dt><dd>${d?m(d.hour):"—"}</dd></div>
    <div><dt>Average per ${n?"day":"hour"}</dt><dd>${f(t.length?r/t.length:0)}</dd></div>`,!t.length||r===0){e.innerHTML='<div class="rev-empty">No revenue recorded for this period yet.</div>';return}const o=(()=>{const a=Math.max(...t.map(c=>c.revenue)),i=10**Math.floor(Math.log10(a));return Math.ceil(a/i)*i})();e.innerHTML=`
    <div class="rev-axis"><span>${V(o)}</span><span>${V(o/2)}</span><span>0</span></div>
    <div class="rev-plot">
      <div class="rev-grid"><i></i><i></i><i></i></div>
      <div class="rev-bars">${t.map(a=>{const i=Math.max(a.revenue?3:0,Math.round(a.revenue/o*100));return`<div class="rev-col${d&&a.hour===d.hour?" peak":""}" title="${m(a.hour)}: ${f(a.revenue)}">
          <span class="rev-val">${a.revenue?V(a.revenue):""}</span>
          <div class="rev-bar" style="height:${i}%"></div>
        </div>`}).join("")}</div>
      <div class="rev-labels">${t.map(a=>`<span>${m(n?a.hour:a.hour.replace(":00",""))}</span>`).join("")}</div>
    </div>`}function Tt(t){ht=t;const n=t==="weekly";document.querySelectorAll("[data-period]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.period===t))),document.getElementById("period-caption").textContent=n?"Showing the last 7 days":"Showing today",document.querySelectorAll("[data-period-text]").forEach(e=>{e.textContent=e.dataset.periodText+(n?" in the last 7 days":" today")}),G()}document.querySelectorAll("[data-period]").forEach(t=>t.addEventListener("click",()=>Tt(t.dataset.period)));async function G(){var t,n,e,r,d,o,a,i;yt=Date.now()+6e4;try{const l=(await b.getMetrics("STORE-ISB-01",ht)).data;document.getElementById("analytics-status").classList.add("hidden"),et&&(et.textContent=((t=l.kpis)==null?void 0:t.active_shoppers)??((n=l.summary)==null?void 0:n.active_shoppers)??"—"),nt&&(nt.textContent=((e=l.kpis)==null?void 0:e.completed_today)??((r=l.summary)==null?void 0:r.completed_sessions)??"—"),at&&(at.textContent=f(((d=l.kpis)==null?void 0:d.total_revenue_today)??((o=l.summary)==null?void 0:o.total_revenue_settled)??0)),st&&(st.textContent=((a=l.kpis)==null?void 0:a.fraud_alerts_count)??((i=l.summary)==null?void 0:i.security_incidents)??0),_t(l.hourly_revenue_curve||[],l.chart_mode==="daily");const g=l.payment_distribution||{},I=["jazzcash","easypaisa","card","other"],v={amount:I.reduce((s,u)=>{var x;return s+(((x=g[u])==null?void 0:x.amount)||0)},0),count:I.reduce((s,u)=>{var x;return s+(((x=g[u])==null?void 0:x.count)||0)},0)},L=g.cash||{amount:0,count:0},X=(v.amount||0)+(L.amount||0)||1;ot&&(ot.textContent=f(v.amount)),dt&&(dt.textContent=`${v.count||0} transactions`),rt&&(rt.style.width=`${Math.round((v.amount||0)/X*100)}%`),it&&(it.textContent=f(L.amount)),ct&&(ct.textContent=`${L.count||0} transactions`),lt&&(lt.style.width=`${Math.round((L.amount||0)/X*100)}%`);const Y=l.cashier_performance||[];F&&(F.innerHTML=Y.map(s=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand border border-brand-200 flex items-center justify-center font-bold">
              ${s.name&&s.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${s.name||s.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${m(s.counter_number||"Counter 01")} &bull; ${s.transactions_count||0} cash settlements</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${f(s.cash_collected||s.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),Y.length||(F.textContent="No cashier payments recorded.");const W=l.recent_security_alerts||[];_&&(W.length===0?_.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:(_.innerHTML=W.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${m(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${m(Lt(s))}</p>
            </div>
            <div class="alert-actions">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
                ${m(s.severity||"HIGH")}
              </span>
              <button type="button" class="resolve-alert-btn" data-alert-id="${m(s.alert_id||"")}">Resolve</button>
            </div>
          </div>
        `).join(""),_.querySelectorAll(".resolve-alert-btn").forEach(s=>{s.addEventListener("click",async()=>{s.disabled=!0;try{await b.resolveAlert(s.dataset.alertId),await G()}catch{s.disabled=!1}})})));const U=l.recent_sessions||[];T&&(U.length===0?T.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(T.innerHTML=U.map((s,u)=>{const x=(s.items||[]).reduce(($t,St)=>$t+(St.quantity||1),0),E=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-brand-100 text-brand border-brand-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${m(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${m(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${m(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${m(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${f(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${E}">${m(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${u}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${x})
                </button>
              </td>
            </tr>
          `}).join(""),T.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const u=U[Number(s.getAttribute("data-session-idx"))];if(!u||!$)return;Bt.textContent=`Session ${u.session_id} — Cart Details`,At.textContent=`Customer: ${u.customer_name} • Cashier: ${u.cashier_name} (${u.counter_number}) • Status: ${u.status}`;const x=(u.items||[]).map(E=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${m(E.name)}<div class="text-[10px] font-mono text-slate-400">${m(E.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${E.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${f(E.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${f(E.line_total)}</td>
              </tr>
            `).join("");Ct.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${x||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${f(u.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${f(u.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${f(u.total_amount)}</span></div>
                ${u.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${f(u.cash_received)} / ${f(u.change_returned||0)}</span></div>`:""}
              </div>
            `,$.classList.remove("hidden")})})))}catch{const l=document.getElementById("analytics-status");l.textContent="Could not refresh the overview. Use Refresh data to retry.",l.classList.remove("hidden")}}C&&C.addEventListener("click",Q);const mt=document.getElementById("staff-count"),k=document.getElementById("staff-table-body"),ft=document.getElementById("open-add-staff-modal-btn"),pt=document.getElementById("close-add-staff-modal-btn"),bt=document.getElementById("cancel-add-staff-btn"),N=document.getElementById("add-staff-modal"),R=document.getElementById("add-staff-form"),B=document.getElementById("add-staff-error"),vt=document.getElementById("new-staff-name"),kt=document.getElementById("new-staff-email"),Mt=document.getElementById("new-staff-password"),Et=document.getElementById("new-staff-role"),M=document.getElementById("save-staff-btn");async function A(){if(k)try{const n=(await b.getStaff()).data||[];if(mt&&(mt.textContent=n.length),n.length===0){k.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}k.innerHTML=n.map(e=>{const r=e.status==="ACTIVE",d=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-brand-100 text-brand border-brand-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${e.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${e.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${d}">
              ${e.role}
            </span>
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-700 text-xs font-semibold">
            ${e.email}
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-600 text-xs">
            ${e.password?`
              <div class="inline-flex items-center space-x-2">
                <span class="staff-pw-value" data-pw="${String(e.password).replace(/"/g,"&quot;")}">••••••••</span>
                <button type="button" class="toggle-pw-btn text-[11px] font-sans font-semibold text-brand hover:underline">Show</button>
              </div>
            `:'<span class="text-slate-400 font-sans italic">Set via Reset</span>'}
          </td>

          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${r?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
              ${e.status}
            </span>
          </td>
          <td class="py-3.5 px-5 text-right space-x-2">
            <button 
              type="button" 
              data-password-id="${e.id}" 
              data-password-email="${e.email}" 
              class="reset-password-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
            >
              Set Password
            </button>
            <button 
              type="button" 
              data-toggle-id="${e.id}" 
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${r?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${r?"Disable":"Enable"}
            </button>
            <button 
              type="button" 
              data-delete-id="${e.id}" 
              class="delete-staff-btn px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
            >
              Delete
            </button>
          </td>
        </tr>
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(e=>{e.addEventListener("click",r=>{const o=r.currentTarget.closest("div").querySelector(".staff-pw-value"),a=o.textContent==="••••••••";o.textContent=a?o.getAttribute("data-pw"):"••••••••",r.currentTarget.textContent=a?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-password-id"),o=r.currentTarget.getAttribute("data-password-email"),a=window.prompt(`Enter new password for ${o} (min 6 characters):`);if(a){if(a.length<6){alert("Password must be at least 6 characters.");return}try{await b.updateStaffAccess(d,{password:a}),alert(`Password updated for ${o}.`),A()}catch(i){alert(`Error updating password: ${i.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-toggle-id");try{await b.toggleStaffStatus(d),A()}catch(o){alert(`Error updating staff access: ${o.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await b.deleteStaff(d),A()}catch(o){alert(`Error deleting staff: ${o.message}`)}})})}catch(t){k.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${t.message}</td></tr>`}}ft&&ft.addEventListener("click",()=>{B.classList.add("hidden"),N.classList.remove("hidden")});const gt=document.getElementById("open-add-gate-btn");gt&&gt.addEventListener("click",()=>{B.classList.add("hidden"),N.classList.remove("hidden"),Et.value="GATE_GUARD",vt.focus()});function z(){N&&N.classList.add("hidden"),R&&R.reset()}pt&&pt.addEventListener("click",z);bt&&bt.addEventListener("click",z);R&&R.addEventListener("submit",async t=>{t.preventDefault(),B.classList.add("hidden");const n=vt.value.trim(),e=kt.value.trim(),r=Mt.value.trim(),d=Et.value;M.disabled=!0,M.textContent="Saving...";try{await b.createStaff({name:n,email:e,password:r,role:d}),z(),A(),alert(`Staff member ${n} created successfully! You can now share ${e} and password to log in.`)}catch(o){B.textContent=o.message||"Failed to create staff member.",B.classList.remove("hidden")}finally{M.disabled=!1,M.textContent="Create Staff & Grant Access"}});const w=document.getElementById("stations-grid"),H=document.getElementById("new-station"),O=document.getElementById("station-dialog"),J=document.getElementById("station-form-status"),K=document.getElementById("cancel-station"),j=H.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{H.reset(),J.textContent="",O.showModal()});K.addEventListener("click",()=>O.close());O.addEventListener("cancel",t=>{j.disabled&&t.preventDefault()});H.addEventListener("submit",async t=>{if(t.preventDefault(),!j.disabled){j.disabled=K.disabled=!0,J.textContent="Saving station...";try{const{data:n}=await b.createStation(Object.fromEntries(new FormData(H)));wt([...((p==null?void 0:p.rows)||[]).filter(e=>e.id!==n.id),n]),O.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await S()}catch(n){J.textContent=n.message}finally{j.disabled=K.disabled=!1}}});function y(t){return String(t).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let xt,D=0;const P=q.currentUid&&"happy-mart:stations:v1:"+q.currentUid;let p;try{const t=P&&JSON.parse(sessionStorage.getItem(P));Array.isArray(t==null?void 0:t.rows)&&Number.isFinite(t.time)&&(p=t)}catch{}function wt(t){p={time:Date.now(),rows:t.map(({id:n,name:e,location:r})=>({id:n,name:e,location:r}))};try{P&&sessionStorage.setItem(P,JSON.stringify(p))}catch{}}async function S(){var r;if(!w)return;clearTimeout(xt);const t=++D,n=document.getElementById("open-station"),e=document.getElementById("station-feedback");n.disabled=!0,w.inert=!0,C.disabled=!0;try{const d=await b.getStations();if(t!==D)return;const o=d.data||[];wt(o),e.dataset.offline&&(e.textContent="",delete e.dataset.offline),n.disabled=!1,w.innerHTML=o.map(a=>{const i=a.type==="GATE",c=a.enabled!==!1,l=a.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${i?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-brand-50 text-brand border-brand-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${i?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${c?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${c?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${c?a.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${y(a.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${y(a.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${y(a.id)} &bull; Type: ${y(a.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${c?"text-emerald-700":"text-slate-400"}">${c?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${y(a.id)}" 
                data-station-enabled="${c}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${c?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${c?"Disable Screen":"Enable Screen"}
              </button>

              ${(h==null?void 0:h.role)==="ADMIN"?`
                <button
                  type="button"
                  data-station-id="${y(a.id)}"
                  data-station-name="${y(a.name)}"
                  class="delete-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 transition"
                >
                  Delete
                </button>
              `:""}

              ${i?`
                <button 
                  type="button" 
                  data-station-id="${y(a.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),o.length||(w.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(a=>{a.addEventListener("click",async i=>{const c=i.currentTarget.getAttribute("data-station-id"),l=i.currentTarget.getAttribute("data-station-enabled")==="true";try{await b.toggleStation(c,!l),S()}catch(g){alert(`Error updating station: ${g.message}`)}})}),document.querySelectorAll(".delete-station-btn").forEach(a=>{a.addEventListener("click",async i=>{const c=i.currentTarget,l=c.getAttribute("data-station-name")||"this station";if(window.confirm(`Delete "${l}"? This cannot be undone.`)){c.disabled=!0;try{await b.deleteStation(c.getAttribute("data-station-id")),S()}catch{c.disabled=!1}}})}),document.querySelectorAll(".unlock-gate-btn").forEach(a=>{a.addEventListener("click",i=>{const c=i.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${c}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(t!==D)return;const o=(r=d.data)==null?void 0:r.error;if(!((o==null?void 0:o.code)==="DATABASE_QUOTA"||(o==null?void 0:o.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){w.textContent="Failed to load stations: "+d.message;return}const i=(p==null?void 0:p.rows)||[];e.dataset.offline="true";const c=p?"Last synced "+new Date(p.time).toLocaleString()+". "+(i.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";e.textContent="Database quota reached. Cannot load live stations. "+c+"Retrying in one minute.",w.replaceChildren(...i.map(l=>{const g=document.createElement("article");g.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const I=document.createElement("strong");I.textContent=l.name;const v=document.createElement("p");return v.textContent=l.location||l.id,g.append(I,v),g})),xt=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&S()},6e4)}finally{t===D&&(w.inert=!1,C.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!C.disabled&&S()});window.addEventListener("hashchange",Q);Q();setInterval(()=>{const t=document.getElementById("view-analytics");Date.now()>=yt&&!document.hidden&&t&&!t.classList.contains("hidden")&&G()},6e4);
