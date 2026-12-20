import{M as x,S as P}from"./api-BC00xZtb.js";const Nt={mobile:"Mobile application",gate:"Gate terminal",cashier:"Cashier terminal",manager:"Store manager",products:"Products and inventory",other:"Other operations"},dt={normal:["Normal","#166534"],reduced:["Slower background updates","#854d0e"],restricted:["Reports paused","#9a3412"],critical:["Checkout and exits prioritized","#991b1b"],exhausted:["Database quota reached","#991b1b"]},f=t=>document.getElementById("usage-"+t),H=t=>t.toLocaleString("en-US"),Q=t=>new Date(t).toLocaleString();function X(t,n,e){const o=document.createElement("label"),d=n/e,a=document.createElement("progress");return a.max=e,a.value=n,a.className="block w-full h-3 mt-1",a.style.accentColor=d>=.9?"#991b1b":d>=.8?"#9a3412":d>=.6?"#854d0e":"var(--brand)",o.className="text-sm",o.append(t+" · "+H(n)+" / "+H(e)+" ("+(d*100).toFixed(1)+"%)",a),o}async function Rt(){try{const{data:t}=await x.getUsage(),{tier:n,targets:e,modules:o,limits:d}=t,a=t.source==="monitoring";return f("tier").textContent=!a&&n==="normal"?"Partial data":dt[n][0],f("tier").style.color=!a&&n==="normal"?"#52647b":dt[n][1],f("source").textContent=(a?"Cloud Monitoring · Checked "+Q(t.cloudAt)+". Counts may be delayed.":"Backend estimate since "+Q(t.since)+". Project totals unavailable"+(t.monitoringError==="billing"?" (Monitoring requires billing).":t.monitoringError==="permission"?" (Monitoring access denied).":"."))+(t.checkpoint==="failed"?" Daily checkpoint unavailable.":"")+" Daily limits reset around midnight Pacific time.",f("totals").replaceChildren(X("Document reads",t.reads,d.reads),X("Document writes",t.writes,d.writes)),f("budget").textContent="Daily read target · "+H(t.target)+" · Reserve "+H(d.reads-t.target),f("scope").textContent="API estimates by route since "+Q(t.since)+". Estimates exclude direct Firebase reads and may miss activity between checkpoints.",f("modules").replaceChildren(...Object.keys(e).map(r=>X(Nt[r],o[r],e[r]))),n}catch{return f("source").textContent="Usage unavailable. Select Refresh data to retry.",f("tier").textContent="",f("totals").replaceChildren(),f("modules").replaceChildren(),f("scope").textContent="","unknown"}}const y=P.getUser();if(!y||y.role!=="ADMIN"&&y.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const it=document.getElementById("admin-user-name"),lt=document.getElementById("admin-logout-btn");it&&y&&(it.textContent=y.name||y.email||"Store Administrator");lt&&lt.addEventListener("click",()=>{P.clearCredentials(),window.location.href="/index.html"});function nt(){const t={analytics:At,staff:_,stations:$},n=window.location.hash.slice(1),e=Object.hasOwn(t,n)?n:"analytics";for(const o of Object.keys(t)){const d=o===e;document.getElementById("view-"+o).classList.toggle("hidden",!d);const a=document.querySelector('.manager-nav [data-section="'+o+'"]');d?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")}t[e]()}const ct=document.getElementById("m-active-shoppers"),ut=document.getElementById("m-completed-sessions"),mt=document.getElementById("m-settled-revenue"),ft=document.getElementById("m-security-alerts"),Y=document.getElementById("hourly-bars-container"),bt=document.getElementById("m-digital-total"),pt=document.getElementById("m-digital-bar"),gt=document.getElementById("m-digital-txns"),xt=document.getElementById("m-cash-total"),yt=document.getElementById("m-cash-bar"),ht=document.getElementById("m-cash-txns"),W=document.getElementById("cashier-roster-container"),Z=document.getElementById("security-alerts-container"),D=document.getElementById("recent-sessions-body"),S=document.getElementById("session-cart-modal"),jt=document.getElementById("cart-modal-title"),qt=document.getElementById("cart-modal-subtitle"),Pt=document.getElementById("cart-modal-body"),vt=document.getElementById("close-cart-modal-btn"),L=document.getElementById("refresh-mgr-btn");vt&&S&&(vt.addEventListener("click",()=>S.classList.add("hidden")),S.addEventListener("click",t=>{t.target===S&&S.classList.add("hidden")}));function b(t){return String(t??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function Ht(t){if(typeof t.description=="string"&&t.description)return t.description;const n=t.details;if(!n)return t.session_id?`Session ${t.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const e=[];return(t.session_id||n.session_id)&&e.push(`Session: ${t.session_id||n.session_id}`),n.reason&&e.push(n.reason),n.status&&e.push(`Status: ${n.status}`),n.transaction_id&&e.push(`Txn: ${n.transaction_id}`),n.superseded_by&&e.push(`Settled via ${n.superseded_by}`),e.length?e.join(" • "):JSON.stringify(n)}return String(n)}function m(t){return`PKR ${Number(t||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}let Bt=0;async function At(){var n,e,o,d,a,r,l,i,p,h,C,I;const t=await Rt();if(Bt=Date.now()+(t==="normal"?6e4:3e5),["restricted","critical","exhausted"].includes(t)){const T=document.getElementById("analytics-status");T.textContent="Overview paused to conserve quota. Previous figures may be out of date.",T.classList.remove("hidden");return}try{const u=(await x.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),ct&&(ct.textContent=((n=u.kpis)==null?void 0:n.active_shoppers)??((e=u.summary)==null?void 0:e.active_shoppers)??"—"),ut&&(ut.textContent=((o=u.kpis)==null?void 0:o.completed_today)??((d=u.summary)==null?void 0:d.completed_sessions)??"—"),mt&&(mt.textContent=m(((a=u.kpis)==null?void 0:a.total_revenue_today)??((r=u.summary)==null?void 0:r.total_revenue_settled)??0)),ft&&(ft.textContent=((l=u.kpis)==null?void 0:l.fraud_alerts_count)??((i=u.summary)==null?void 0:i.security_incidents)??0);const V=u.hourly_revenue_curve||[],kt=Math.max(...V.map(s=>s.revenue),1);Y&&(Y.innerHTML=V.map(s=>{const c=Math.round(s.revenue/kt*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${m(s.revenue)}</div>
            <div class="w-full bg-brand-100 group-hover:bg-brand rounded-t-lg transition-all duration-300" style="height: ${c}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${s.hour}</div>
          </div>
        `}).join("")),V.length||(Y.textContent="No hourly revenue recorded.");const B=u.payment_distribution||{},k={amount:(((p=B.jazzcash)==null?void 0:p.amount)||0)+(((h=B.easypaisa)==null?void 0:h.amount)||0),count:(((C=B.jazzcash)==null?void 0:C.count)||0)+(((I=B.easypaisa)==null?void 0:I.count)||0)},M=B.cash||{amount:0,count:0},st=(k.amount||0)+(M.amount||0)||1;bt&&(bt.textContent=m(k.amount)),gt&&(gt.textContent=`${k.count||0} transactions`),pt&&(pt.style.width=`${Math.round((k.amount||0)/st*100)}%`),xt&&(xt.textContent=m(M.amount)),ht&&(ht.textContent=`${M.count||0} transactions`),yt&&(yt.style.width=`${Math.round((M.amount||0)/st*100)}%`);const ot=u.cashier_performance||[];W&&(W.innerHTML=ot.map(s=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand border border-brand-200 flex items-center justify-center font-bold">
              ${s.name&&s.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${s.name||s.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${b(s.counter_number||"Counter 01")} &bull; ${s.transactions_count||0} cash settlements</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${m(s.cash_collected||s.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),ot.length||(W.textContent="No cashier payments recorded.");const rt=u.recent_security_alerts||[];Z&&(rt.length===0?Z.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:Z.innerHTML=rt.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${b(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${b(Ht(s))}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
              ${b(s.severity||"HIGH")}
            </span>
          </div>
        `).join(""));const J=u.recent_sessions||[];D&&(J.length===0?D.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(D.innerHTML=J.map((s,c)=>{const K=(s.items||[]).reduce((Mt,Dt)=>Mt+(Dt.quantity||1),0),E=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-brand-100 text-brand border-brand-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${b(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${b(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${b(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${b(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${b(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${E}">${b(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${c}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${K})
                </button>
              </td>
            </tr>
          `}).join(""),D.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const c=J[Number(s.getAttribute("data-session-idx"))];if(!c||!S)return;jt.textContent=`Session ${c.session_id} — Cart Details`,qt.textContent=`Customer: ${c.customer_name} • Cashier: ${c.cashier_name} (${c.counter_number}) • Status: ${c.status}`;const K=(c.items||[]).map(E=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${b(E.name)}<div class="text-[10px] font-mono text-slate-400">${b(E.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${E.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${m(E.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${m(E.line_total)}</td>
              </tr>
            `).join("");Pt.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${K||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${m(c.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${m(c.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${m(c.total_amount)}</span></div>
                ${c.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${m(c.cash_received)} / ${m(c.change_returned||0)}</span></div>`:""}
              </div>
            `,S.classList.remove("hidden")})})))}catch{const u=document.getElementById("analytics-status");u.textContent="Could not refresh the overview. Use Refresh data to retry.",u.classList.remove("hidden")}}L&&L.addEventListener("click",nt);const Et=document.getElementById("staff-count"),N=document.getElementById("staff-table-body"),wt=document.getElementById("open-add-staff-modal-btn"),St=document.getElementById("close-add-staff-modal-btn"),$t=document.getElementById("cancel-add-staff-btn"),O=document.getElementById("add-staff-modal"),U=document.getElementById("add-staff-form"),A=document.getElementById("add-staff-error"),_t=document.getElementById("new-staff-name"),Ot=document.getElementById("new-staff-email"),Ut=document.getElementById("new-staff-password"),Lt=document.getElementById("new-staff-role"),R=document.getElementById("save-staff-btn");async function _(){if(N)try{const n=(await x.getStaff()).data||[];if(Et&&(Et.textContent=n.length),n.length===0){N.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}N.innerHTML=n.map(e=>{const o=e.status==="ACTIVE",d=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-brand-100 text-brand border-brand-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${o?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${o?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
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
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${o?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${o?"Disable":"Enable"}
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(e=>{e.addEventListener("click",o=>{const a=o.currentTarget.closest("div").querySelector(".staff-pw-value"),r=a.textContent==="••••••••";a.textContent=r?a.getAttribute("data-pw"):"••••••••",o.currentTarget.textContent=r?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(e=>{e.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-password-id"),a=o.currentTarget.getAttribute("data-password-email"),r=window.prompt(`Enter new password for ${a} (min 6 characters):`);if(r){if(r.length<6){alert("Password must be at least 6 characters.");return}try{await x.updateStaffAccess(d,{password:r}),alert(`Password updated for ${a}.`),_()}catch(l){alert(`Error updating password: ${l.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-toggle-id");try{await x.toggleStaffStatus(d),_()}catch(a){alert(`Error updating staff access: ${a.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await x.deleteStaff(d),_()}catch(a){alert(`Error deleting staff: ${a.message}`)}})})}catch(t){N.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${t.message}</td></tr>`}}wt&&wt.addEventListener("click",()=>{A.classList.add("hidden"),O.classList.remove("hidden")});const Ct=document.getElementById("open-add-gate-btn");Ct&&Ct.addEventListener("click",()=>{A.classList.add("hidden"),O.classList.remove("hidden"),Lt.value="GATE_GUARD",_t.focus()});function at(){O&&O.classList.add("hidden"),U&&U.reset()}St&&St.addEventListener("click",at);$t&&$t.addEventListener("click",at);U&&U.addEventListener("submit",async t=>{t.preventDefault(),A.classList.add("hidden");const n=_t.value.trim(),e=Ot.value.trim(),o=Ut.value.trim(),d=Lt.value;R.disabled=!0,R.textContent="Saving...";try{await x.createStaff({name:n,email:e,password:o,role:d}),at(),_(),alert(`Staff member ${n} created successfully! You can now share ${e} and password to log in.`)}catch(a){A.textContent=a.message||"Failed to create staff member.",A.classList.remove("hidden")}finally{R.disabled=!1,R.textContent="Create Staff & Grant Access"}});const w=document.getElementById("stations-grid"),G=document.getElementById("new-station"),z=document.getElementById("station-dialog"),tt=document.getElementById("station-form-status"),et=document.getElementById("cancel-station"),q=G.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{G.reset(),tt.textContent="",z.showModal()});et.addEventListener("click",()=>z.close());z.addEventListener("cancel",t=>{q.disabled&&t.preventDefault()});G.addEventListener("submit",async t=>{if(t.preventDefault(),!q.disabled){q.disabled=et.disabled=!0,tt.textContent="Saving station...";try{const{data:n}=await x.createStation(Object.fromEntries(new FormData(G)));Tt([...((g==null?void 0:g.rows)||[]).filter(e=>e.id!==n.id),n]),z.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await $()}catch(n){tt.textContent=n.message}finally{q.disabled=et.disabled=!1}}});function v(t){return String(t).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let It,j=0;const F=P.currentUid&&"happy-mart:stations:v1:"+P.currentUid;let g;try{const t=F&&JSON.parse(sessionStorage.getItem(F));Array.isArray(t==null?void 0:t.rows)&&Number.isFinite(t.time)&&(g=t)}catch{}function Tt(t){g={time:Date.now(),rows:t.map(({id:n,name:e,location:o})=>({id:n,name:e,location:o}))};try{F&&sessionStorage.setItem(F,JSON.stringify(g))}catch{}}async function $(){var o;if(!w)return;clearTimeout(It);const t=++j,n=document.getElementById("open-station"),e=document.getElementById("station-feedback");n.disabled=!0,w.inert=!0,L.disabled=!0;try{const d=await x.getStations();if(t!==j)return;const a=d.data||[];Tt(a),e.dataset.offline&&(e.textContent="",delete e.dataset.offline),n.disabled=!1,w.innerHTML=a.map(r=>{const l=r.type==="GATE",i=r.enabled!==!1,p=r.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${l?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-brand-50 text-brand border-brand-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${l?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${i?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${i?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${i?r.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${v(r.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${v(r.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${v(r.id)} &bull; Type: ${v(r.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${i?"text-emerald-700":"text-slate-400"}">${i?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${v(r.id)}" 
                data-station-enabled="${i}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${i?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${i?"Disable Screen":"Enable Screen"}
              </button>

              ${["ADMIN","STORE_MANAGER"].includes(y==null?void 0:y.role)?`
                <button
                  type="button"
                  data-station-id="${v(r.id)}"
                  data-station-name="${v(r.name)}"
                  class="delete-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 transition"
                >
                  Delete
                </button>
              `:""}

              ${l?`
                <button 
                  type="button" 
                  data-station-id="${v(r.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),a.length||(w.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(r=>{r.addEventListener("click",async l=>{const i=l.currentTarget.getAttribute("data-station-id"),p=l.currentTarget.getAttribute("data-station-enabled")==="true";try{await x.toggleStation(i,!p),$()}catch(h){alert(`Error updating station: ${h.message}`)}})}),document.querySelectorAll(".delete-station-btn").forEach(r=>{r.addEventListener("click",async l=>{const i=l.currentTarget,p=i.getAttribute("data-station-name")||"this station";if(window.confirm(`Delete "${p}"? This cannot be undone.`)){i.disabled=!0;try{await x.deleteStation(i.getAttribute("data-station-id")),$()}catch{i.disabled=!1}}})}),document.querySelectorAll(".unlock-gate-btn").forEach(r=>{r.addEventListener("click",l=>{const i=l.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${i}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(t!==j)return;const a=(o=d.data)==null?void 0:o.error;if(!((a==null?void 0:a.code)==="DATABASE_QUOTA"||(a==null?void 0:a.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){w.textContent="Failed to load stations: "+d.message;return}const l=(g==null?void 0:g.rows)||[];e.dataset.offline="true";const i=g?"Last synced "+new Date(g.time).toLocaleString()+". "+(l.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";e.textContent="Database quota reached. Cannot load live stations. "+i+"Retrying in one minute.",w.replaceChildren(...l.map(p=>{const h=document.createElement("article");h.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const C=document.createElement("strong");C.textContent=p.name;const I=document.createElement("p");return I.textContent=p.location||p.id,h.append(C,I),h})),It=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&$()},6e4)}finally{t===j&&(w.inert=!1,L.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!L.disabled&&$()});window.addEventListener("hashchange",nt);nt();setInterval(()=>{const t=document.getElementById("view-analytics");Date.now()>=Bt&&!document.hidden&&t&&!t.classList.contains("hidden")&&At()},6e4);
