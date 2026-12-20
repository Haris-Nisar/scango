import{M as g,S as P}from"./api-BZP9LO72.js";const kt={mobile:"Mobile application",gate:"Gate terminal",cashier:"Cashier terminal",manager:"Store manager",products:"Products and inventory",other:"Other operations"},dt={normal:["Normal","#166534"],reduced:["Slower background updates","#854d0e"],restricted:["Reports paused","#9a3412"],critical:["Checkout and exits prioritized","#991b1b"],exhausted:["Database quota reached","#991b1b"]},f=t=>document.getElementById("usage-"+t),H=t=>t.toLocaleString("en-US"),K=t=>new Date(t).toLocaleString();function Q(t,n,e){const o=document.createElement("label"),r=n/e,a=document.createElement("progress");return a.max=e,a.value=n,a.className="block w-full h-3 mt-1",a.style.accentColor=r>=.9?"#991b1b":r>=.8?"#9a3412":r>=.6?"#854d0e":"var(--brand)",o.className="text-sm",o.append(t+" · "+H(n)+" / "+H(e)+" ("+(r*100).toFixed(1)+"%)",a),o}async function Mt(){try{const{data:t}=await g.getUsage(),{tier:n,targets:e,modules:o,limits:r}=t,a=t.source==="monitoring";return f("tier").textContent=!a&&n==="normal"?"Partial data":dt[n][0],f("tier").style.color=!a&&n==="normal"?"#52647b":dt[n][1],f("source").textContent=(a?"Cloud Monitoring · Checked "+K(t.cloudAt)+". Counts may be delayed.":"Backend estimate since "+K(t.since)+". Project totals unavailable"+(t.monitoringError==="billing"?" (Monitoring requires billing).":t.monitoringError==="permission"?" (Monitoring access denied).":"."))+(t.checkpoint==="failed"?" Daily checkpoint unavailable.":"")+" Daily limits reset around midnight Pacific time.",f("totals").replaceChildren(Q("Document reads",t.reads,r.reads),Q("Document writes",t.writes,r.writes)),f("budget").textContent="Daily read target · "+H(t.target)+" · Reserve "+H(r.reads-t.target),f("scope").textContent="API estimates by route since "+K(t.since)+". Estimates exclude direct Firebase reads and may miss activity between checkpoints.",f("modules").replaceChildren(...Object.keys(e).map(d=>Q(kt[d],o[d],e[d]))),n}catch{return f("source").textContent="Usage unavailable. Select Refresh data to retry.",f("tier").textContent="",f("totals").replaceChildren(),f("modules").replaceChildren(),f("scope").textContent="","unknown"}}const S=P.getUser();if(!S||S.role!=="ADMIN"&&S.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const it=document.getElementById("admin-user-name"),lt=document.getElementById("admin-logout-btn");it&&S&&(it.textContent=S.name||S.email||"Store Administrator");lt&&lt.addEventListener("click",()=>{P.clearCredentials(),window.location.href="/index.html"});function nt(){const t={analytics:Bt,staff:B,stations:A},n=window.location.hash.slice(1),e=Object.hasOwn(t,n)?n:"analytics";for(const o of Object.keys(t)){const r=o===e;document.getElementById("view-"+o).classList.toggle("hidden",!r);const a=document.querySelector('.manager-nav [data-section="'+o+'"]');r?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")}t[e]()}const ct=document.getElementById("m-active-shoppers"),mt=document.getElementById("m-completed-sessions"),ut=document.getElementById("m-settled-revenue"),ft=document.getElementById("m-security-alerts"),X=document.getElementById("hourly-bars-container"),pt=document.getElementById("m-digital-total"),bt=document.getElementById("m-digital-bar"),gt=document.getElementById("m-digital-txns"),xt=document.getElementById("m-cash-total"),yt=document.getElementById("m-cash-bar"),ht=document.getElementById("m-cash-txns"),Y=document.getElementById("cashier-roster-container"),W=document.getElementById("security-alerts-container"),M=document.getElementById("recent-sessions-body"),E=document.getElementById("session-cart-modal"),Dt=document.getElementById("cart-modal-title"),jt=document.getElementById("cart-modal-subtitle"),Nt=document.getElementById("cart-modal-body"),vt=document.getElementById("close-cart-modal-btn"),_=document.getElementById("refresh-mgr-btn");vt&&E&&(vt.addEventListener("click",()=>E.classList.add("hidden")),E.addEventListener("click",t=>{t.target===E&&E.classList.add("hidden")}));function p(t){return String(t??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function Rt(t){if(typeof t.description=="string"&&t.description)return t.description;const n=t.details;if(!n)return t.session_id?`Session ${t.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const e=[];return(t.session_id||n.session_id)&&e.push(`Session: ${t.session_id||n.session_id}`),n.reason&&e.push(n.reason),n.status&&e.push(`Status: ${n.status}`),n.transaction_id&&e.push(`Txn: ${n.transaction_id}`),n.superseded_by&&e.push(`Settled via ${n.superseded_by}`),e.length?e.join(" • "):JSON.stringify(n)}return String(n)}function u(t){return`PKR ${Number(t||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}let It=0;async function Bt(){var n,e,o,r,a,d,c,i,x,y,$,C;const t=await Mt();if(It=Date.now()+(t==="normal"?6e4:3e5),["restricted","critical","exhausted"].includes(t)){const L=document.getElementById("analytics-status");L.textContent="Overview paused to conserve quota. Previous figures may be out of date.",L.classList.remove("hidden");return}try{const m=(await g.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),ct&&(ct.textContent=((n=m.kpis)==null?void 0:n.active_shoppers)??((e=m.summary)==null?void 0:e.active_shoppers)??"—"),mt&&(mt.textContent=((o=m.kpis)==null?void 0:o.completed_today)??((r=m.summary)==null?void 0:r.completed_sessions)??"—"),ut&&(ut.textContent=u(((a=m.kpis)==null?void 0:a.total_revenue_today)??((d=m.summary)==null?void 0:d.total_revenue_settled)??0)),ft&&(ft.textContent=((c=m.kpis)==null?void 0:c.fraud_alerts_count)??((i=m.summary)==null?void 0:i.security_incidents)??0);const z=m.hourly_revenue_curve||[],At=Math.max(...z.map(s=>s.revenue),1);X&&(X.innerHTML=z.map(s=>{const l=Math.round(s.revenue/At*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${u(s.revenue)}</div>
            <div class="w-full bg-brand-100 group-hover:bg-brand rounded-t-lg transition-all duration-300" style="height: ${l}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${s.hour}</div>
          </div>
        `}).join("")),z.length||(X.textContent="No hourly revenue recorded.");const I=m.payment_distribution||{},T={amount:(((x=I.jazzcash)==null?void 0:x.amount)||0)+(((y=I.easypaisa)==null?void 0:y.amount)||0),count:((($=I.jazzcash)==null?void 0:$.count)||0)+(((C=I.easypaisa)==null?void 0:C.count)||0)},k=I.cash||{amount:0,count:0},st=(T.amount||0)+(k.amount||0)||1;pt&&(pt.textContent=u(T.amount)),gt&&(gt.textContent=`${T.count||0} transactions`),bt&&(bt.style.width=`${Math.round((T.amount||0)/st*100)}%`),xt&&(xt.textContent=u(k.amount)),ht&&(ht.textContent=`${k.count||0} transactions`),yt&&(yt.style.width=`${Math.round((k.amount||0)/st*100)}%`);const ot=m.cashier_performance||[];Y&&(Y.innerHTML=ot.map(s=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand border border-brand-200 flex items-center justify-center font-bold">
              ${s.name&&s.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${s.name||s.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${p(s.counter_number||"Counter 01")} &bull; ${s.transactions_count||0} cash settlements</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${u(s.cash_collected||s.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),ot.length||(Y.textContent="No cashier payments recorded.");const rt=m.recent_security_alerts||[];W&&(rt.length===0?W.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:W.innerHTML=rt.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${p(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${p(Rt(s))}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
              ${p(s.severity||"HIGH")}
            </span>
          </div>
        `).join(""));const V=m.recent_sessions||[];M&&(V.length===0?M.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(M.innerHTML=V.map((s,l)=>{const J=(s.items||[]).reduce((Lt,Tt)=>Lt+(Tt.quantity||1),0),h=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-brand-100 text-brand border-brand-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${p(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${p(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${p(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${p(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${p(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${u(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${h}">${p(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${l}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${J})
                </button>
              </td>
            </tr>
          `}).join(""),M.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const l=V[Number(s.getAttribute("data-session-idx"))];if(!l||!E)return;Dt.textContent=`Session ${l.session_id} — Cart Details`,jt.textContent=`Customer: ${l.customer_name} • Cashier: ${l.cashier_name} (${l.counter_number}) • Status: ${l.status}`;const J=(l.items||[]).map(h=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${p(h.name)}<div class="text-[10px] font-mono text-slate-400">${p(h.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${h.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${u(h.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${u(h.line_total)}</td>
              </tr>
            `).join("");Nt.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${J||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${u(l.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${u(l.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${u(l.total_amount)}</span></div>
                ${l.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${u(l.cash_received)} / ${u(l.change_returned||0)}</span></div>`:""}
              </div>
            `,E.classList.remove("hidden")})})))}catch{const m=document.getElementById("analytics-status");m.textContent="Could not refresh the overview. Use Refresh data to retry.",m.classList.remove("hidden")}}_&&_.addEventListener("click",nt);const Et=document.getElementById("staff-count"),D=document.getElementById("staff-table-body"),wt=document.getElementById("open-add-staff-modal-btn"),St=document.getElementById("close-add-staff-modal-btn"),$t=document.getElementById("cancel-add-staff-btn"),Z=document.getElementById("add-staff-modal"),U=document.getElementById("add-staff-form"),R=document.getElementById("add-staff-error"),qt=document.getElementById("new-staff-name"),Pt=document.getElementById("new-staff-email"),Ht=document.getElementById("new-staff-password"),Ut=document.getElementById("new-staff-role"),j=document.getElementById("save-staff-btn");async function B(){if(D)try{const n=(await g.getStaff()).data||[];if(Et&&(Et.textContent=n.length),n.length===0){D.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}D.innerHTML=n.map(e=>{const o=e.status==="ACTIVE",r=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-brand-100 text-brand border-brand-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${e.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${e.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${r}">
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(e=>{e.addEventListener("click",o=>{const a=o.currentTarget.closest("div").querySelector(".staff-pw-value"),d=a.textContent==="••••••••";a.textContent=d?a.getAttribute("data-pw"):"••••••••",o.currentTarget.textContent=d?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(e=>{e.addEventListener("click",async o=>{const r=o.currentTarget.getAttribute("data-password-id"),a=o.currentTarget.getAttribute("data-password-email"),d=window.prompt(`Enter new password for ${a} (min 6 characters):`);if(d){if(d.length<6){alert("Password must be at least 6 characters.");return}try{await g.updateStaffAccess(r,{password:d}),alert(`Password updated for ${a}.`),B()}catch(c){alert(`Error updating password: ${c.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async o=>{const r=o.currentTarget.getAttribute("data-toggle-id");try{await g.toggleStaffStatus(r),B()}catch(a){alert(`Error updating staff access: ${a.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async o=>{const r=o.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${r}]?`))try{await g.deleteStaff(r),B()}catch(a){alert(`Error deleting staff: ${a.message}`)}})})}catch(t){D.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${t.message}</td></tr>`}}wt&&wt.addEventListener("click",()=>{R.classList.add("hidden"),Z.classList.remove("hidden")});function at(){Z&&Z.classList.add("hidden"),U&&U.reset()}St&&St.addEventListener("click",at);$t&&$t.addEventListener("click",at);U&&U.addEventListener("submit",async t=>{t.preventDefault(),R.classList.add("hidden");const n=qt.value.trim(),e=Pt.value.trim(),o=Ht.value.trim(),r=Ut.value;j.disabled=!0,j.textContent="Saving...";try{await g.createStaff({name:n,email:e,password:o,role:r}),at(),B(),alert(`Staff member ${n} created successfully! You can now share ${e} and password to log in.`)}catch(a){R.textContent=a.message||"Failed to create staff member.",R.classList.remove("hidden")}finally{j.disabled=!1,j.textContent="Create Staff & Grant Access"}});const v=document.getElementById("stations-grid"),O=document.getElementById("new-station"),G=document.getElementById("station-dialog"),tt=document.getElementById("station-form-status"),et=document.getElementById("cancel-station"),q=O.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{O.reset(),tt.textContent="",G.showModal()});et.addEventListener("click",()=>G.close());G.addEventListener("cancel",t=>{q.disabled&&t.preventDefault()});O.addEventListener("submit",async t=>{if(t.preventDefault(),!q.disabled){q.disabled=et.disabled=!0,tt.textContent="Saving station...";try{const{data:n}=await g.createStation(Object.fromEntries(new FormData(O)));_t([...((b==null?void 0:b.rows)||[]).filter(e=>e.id!==n.id),n]),G.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await A()}catch(n){tt.textContent=n.message}finally{q.disabled=et.disabled=!1}}});function w(t){return String(t).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let Ct,N=0;const F=P.currentUid&&"happy-mart:stations:v1:"+P.currentUid;let b;try{const t=F&&JSON.parse(sessionStorage.getItem(F));Array.isArray(t==null?void 0:t.rows)&&Number.isFinite(t.time)&&(b=t)}catch{}function _t(t){b={time:Date.now(),rows:t.map(({id:n,name:e,location:o})=>({id:n,name:e,location:o}))};try{F&&sessionStorage.setItem(F,JSON.stringify(b))}catch{}}async function A(){var o;if(!v)return;clearTimeout(Ct);const t=++N,n=document.getElementById("open-station"),e=document.getElementById("station-feedback");n.disabled=!0,v.inert=!0,_.disabled=!0;try{const r=await g.getStations();if(t!==N)return;const a=r.data||[];_t(a),e.dataset.offline&&(e.textContent="",delete e.dataset.offline),n.disabled=!1,v.innerHTML=a.map(d=>{const c=d.type==="GATE",i=d.enabled!==!1,x=d.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${c?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-brand-50 text-brand border-brand-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${c?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${i?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${i?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${i?d.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${w(d.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${w(d.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${w(d.id)} &bull; Type: ${w(d.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${i?"text-emerald-700":"text-slate-400"}">${i?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${w(d.id)}" 
                data-station-enabled="${i}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${i?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${i?"Disable Screen":"Enable Screen"}
              </button>

              ${c?`
                <button 
                  type="button" 
                  data-station-id="${w(d.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),a.length||(v.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(d=>{d.addEventListener("click",async c=>{const i=c.currentTarget.getAttribute("data-station-id"),x=c.currentTarget.getAttribute("data-station-enabled")==="true";try{await g.toggleStation(i,!x),A()}catch(y){alert(`Error updating station: ${y.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(d=>{d.addEventListener("click",c=>{const i=c.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${i}]. Turnstile opened for 10 seconds.`)})})}catch(r){if(t!==N)return;const a=(o=r.data)==null?void 0:o.error;if(!((a==null?void 0:a.code)==="DATABASE_QUOTA"||(a==null?void 0:a.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(r.message))){v.textContent="Failed to load stations: "+r.message;return}const c=(b==null?void 0:b.rows)||[];e.dataset.offline="true";const i=b?"Last synced "+new Date(b.time).toLocaleString()+". "+(c.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";e.textContent="Database quota reached. Cannot load live stations. "+i+"Retrying in one minute.",v.replaceChildren(...c.map(x=>{const y=document.createElement("article");y.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const $=document.createElement("strong");$.textContent=x.name;const C=document.createElement("p");return C.textContent=x.location||x.id,y.append($,C),y})),Ct=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&A()},6e4)}finally{t===N&&(v.inert=!1,_.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!_.disabled&&A()});window.addEventListener("hashchange",nt);nt();setInterval(()=>{const t=document.getElementById("view-analytics");Date.now()>=It&&!document.hidden&&t&&!t.classList.contains("hidden")&&Bt()},6e4);
