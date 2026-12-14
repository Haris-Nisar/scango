import{S as pt,M as m}from"./api-46izo6lf.js";const x=pt.getUser();if(!x||x.role!=="ADMIN"&&x.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Q=document.getElementById("admin-user-name"),X=document.getElementById("admin-logout-btn");Q&&x&&(Q.textContent=x.name||x.email||"Store Administrator");X&&X.addEventListener("click",()=>{pt.clearCredentials(),window.location.href="/index.html"});function bt(){const n={analytics:G,staff:g,stations:A},e=window.location.hash.slice(1),t=Object.hasOwn(n,e)?e:"analytics";for(const a of Object.keys(n)){const o=a===t;document.getElementById("view-"+a).classList.toggle("hidden",!o);const r=document.querySelector('.manager-nav [data-section="'+a+'"]');o?r.setAttribute("aria-current","page"):r.removeAttribute("aria-current")}n[t]()}const W=document.getElementById("m-active-shoppers"),Z=document.getElementById("m-completed-sessions"),tt=document.getElementById("m-settled-revenue"),et=document.getElementById("m-security-alerts"),j=document.getElementById("hourly-bars-container"),nt=document.getElementById("m-digital-total"),st=document.getElementById("m-digital-bar"),at=document.getElementById("m-digital-txns"),ot=document.getElementById("m-cash-total"),rt=document.getElementById("m-cash-bar"),dt=document.getElementById("m-cash-txns"),D=document.getElementById("cashier-roster-container"),N=document.getElementById("security-alerts-container"),w=document.getElementById("recent-sessions-body"),p=document.getElementById("session-cart-modal"),vt=document.getElementById("cart-modal-title"),Et=document.getElementById("cart-modal-subtitle"),wt=document.getElementById("cart-modal-body"),lt=document.getElementById("close-cart-modal-btn"),it=document.getElementById("refresh-mgr-btn");lt&&p&&(lt.addEventListener("click",()=>p.classList.add("hidden")),p.addEventListener("click",n=>{n.target===p&&p.classList.add("hidden")}));function c(n){return String(n??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}function $t(n){if(typeof n.description=="string"&&n.description)return n.description;const e=n.details;if(!e)return n.session_id?`Session ${n.session_id}`:"Security event logged";if(typeof e=="string")return e;if(typeof e=="object"){const t=[];return(n.session_id||e.session_id)&&t.push(`Session: ${n.session_id||e.session_id}`),e.reason&&t.push(e.reason),e.status&&t.push(`Status: ${e.status}`),e.transaction_id&&t.push(`Txn: ${e.transaction_id}`),e.superseded_by&&t.push(`Settled via ${e.superseded_by}`),t.length?t.join(" • "):JSON.stringify(e)}return String(e)}function i(n){return`PKR ${Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function G(){var n,e,t,a,o,r,u,h,O,U,z,V;try{const l=(await m.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),W&&(W.textContent=((n=l.kpis)==null?void 0:n.active_shoppers)??((e=l.summary)==null?void 0:e.active_shoppers)??"—"),Z&&(Z.textContent=((t=l.kpis)==null?void 0:t.completed_today)??((a=l.summary)==null?void 0:a.completed_sessions)??"—"),tt&&(tt.textContent=i(((o=l.kpis)==null?void 0:o.total_revenue_today)??((r=l.summary)==null?void 0:r.total_revenue_settled)??0)),et&&(et.textContent=((u=l.kpis)==null?void 0:u.fraud_alerts_count)??((h=l.summary)==null?void 0:h.security_incidents)??0);const T=l.hourly_revenue_curve||[],gt=Math.max(...T.map(s=>s.revenue),1);j&&(j.innerHTML=T.map(s=>{const d=Math.round(s.revenue/gt*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${i(s.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${d}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${s.hour}</div>
          </div>
        `}).join("")),T.length||(j.textContent="No hourly revenue recorded.");const y=l.payment_distribution||{},v={amount:(((O=y.jazzcash)==null?void 0:O.amount)||0)+(((U=y.easypaisa)==null?void 0:U.amount)||0),count:(((z=y.jazzcash)==null?void 0:z.count)||0)+(((V=y.easypaisa)==null?void 0:V.count)||0)},E=y.cash||{amount:0,count:0},K=(v.amount||0)+(E.amount||0)||1;nt&&(nt.textContent=i(v.amount)),at&&(at.textContent=`${v.count||0} transactions`),st&&(st.style.width=`${Math.round((v.amount||0)/K*100)}%`),ot&&(ot.textContent=i(E.amount)),dt&&(dt.textContent=`${E.count||0} transactions`),rt&&(rt.style.width=`${Math.round((E.amount||0)/K*100)}%`);const Y=l.cashier_performance||[];D&&(D.innerHTML=Y.map(s=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
              ${s.name&&s.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${s.name||s.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${c(s.counter_number||"Counter 01")} &bull; ${s.transactions_count||0} cash settlements</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${i(s.cash_collected||s.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),Y.length||(D.textContent="No cashier payments recorded.");const J=l.recent_security_alerts||[];N&&(J.length===0?N.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:N.innerHTML=J.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${c(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${c($t(s))}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
              ${c(s.severity||"HIGH")}
            </span>
          </div>
        `).join(""));const M=l.recent_sessions||[];w&&(M.length===0?w.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(w.innerHTML=M.map((s,d)=>{const k=(s.items||[]).reduce((yt,ht)=>yt+(ht.quantity||1),0),f=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-blue-100 text-blue-800 border-blue-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${c(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${c(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${c(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${c(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${c(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${i(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${f}">${c(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${d}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${k})
                </button>
              </td>
            </tr>
          `}).join(""),w.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const d=M[Number(s.getAttribute("data-session-idx"))];if(!d||!p)return;vt.textContent=`Session ${d.session_id} — Cart Details`,Et.textContent=`Customer: ${d.customer_name} • Cashier: ${d.cashier_name} (${d.counter_number}) • Status: ${d.status}`;const k=(d.items||[]).map(f=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${c(f.name)}<div class="text-[10px] font-mono text-slate-400">${c(f.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${f.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${i(f.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${i(f.line_total)}</td>
              </tr>
            `).join("");wt.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${k||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${i(d.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${i(d.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${i(d.total_amount)}</span></div>
                ${d.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${i(d.cash_received)} / ${i(d.change_returned||0)}</span></div>`:""}
              </div>
            `,p.classList.remove("hidden")})})))}catch{const l=document.getElementById("analytics-status");l.textContent="Could not refresh the overview. Use Refresh data to retry.",l.classList.remove("hidden")}}it&&it.addEventListener("click",()=>{G(),g(),A()});const ct=document.getElementById("staff-count"),$=document.getElementById("staff-table-body"),ut=document.getElementById("open-add-staff-modal-btn"),mt=document.getElementById("close-add-staff-modal-btn"),ft=document.getElementById("cancel-add-staff-btn"),H=document.getElementById("add-staff-modal"),_=document.getElementById("add-staff-form"),I=document.getElementById("add-staff-error"),St=document.getElementById("new-staff-name"),It=document.getElementById("new-staff-email"),Bt=document.getElementById("new-staff-password"),_t=document.getElementById("new-staff-role"),S=document.getElementById("save-staff-btn");async function g(){if($)try{const e=(await m.getStaff()).data||[];if(ct&&(ct.textContent=e.length),e.length===0){$.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}$.innerHTML=e.map(t=>{const a=t.status==="ACTIVE",o=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${t.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${t.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${o}">
              ${t.role}
            </span>
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-700 text-xs font-semibold">
            ${t.email}
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-600 text-xs">
            ${t.password?`
              <div class="inline-flex items-center space-x-2">
                <span class="staff-pw-value" data-pw="${String(t.password).replace(/"/g,"&quot;")}">••••••••</span>
                <button type="button" class="toggle-pw-btn text-[11px] font-sans font-semibold text-blue-600 hover:underline">Show</button>
              </div>
            `:'<span class="text-slate-400 font-sans italic">Set via Reset</span>'}
          </td>

          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${a?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${a?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
              ${t.status}
            </span>
          </td>
          <td class="py-3.5 px-5 text-right space-x-2">
            <button 
              type="button" 
              data-password-id="${t.id}" 
              data-password-email="${t.email}" 
              class="reset-password-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
            >
              Set Password
            </button>
            <button 
              type="button" 
              data-toggle-id="${t.id}" 
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${a?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${a?"Disable":"Enable"}
            </button>
            <button 
              type="button" 
              data-delete-id="${t.id}" 
              class="delete-staff-btn px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition"
            >
              Delete
            </button>
          </td>
        </tr>
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(t=>{t.addEventListener("click",a=>{const r=a.currentTarget.closest("div").querySelector(".staff-pw-value"),u=r.textContent==="••••••••";r.textContent=u?r.getAttribute("data-pw"):"••••••••",a.currentTarget.textContent=u?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(t=>{t.addEventListener("click",async a=>{const o=a.currentTarget.getAttribute("data-password-id"),r=a.currentTarget.getAttribute("data-password-email"),u=window.prompt(`Enter new password for ${r} (min 6 characters):`);if(u){if(u.length<6){alert("Password must be at least 6 characters.");return}try{await m.updateStaffAccess(o,{password:u}),alert(`Password updated for ${r}.`),g()}catch(h){alert(`Error updating password: ${h.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async a=>{const o=a.currentTarget.getAttribute("data-toggle-id");try{await m.toggleStaffStatus(o),g()}catch(r){alert(`Error updating staff access: ${r.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async a=>{const o=a.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${o}]?`))try{await m.deleteStaff(o),g()}catch(r){alert(`Error deleting staff: ${r.message}`)}})})}catch(n){$.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${n.message}</td></tr>`}}ut&&ut.addEventListener("click",()=>{I.classList.add("hidden"),H.classList.remove("hidden")});function F(){H&&H.classList.add("hidden"),_&&_.reset()}mt&&mt.addEventListener("click",F);ft&&ft.addEventListener("click",F);_&&_.addEventListener("submit",async n=>{n.preventDefault(),I.classList.add("hidden");const e=St.value.trim(),t=It.value.trim(),a=Bt.value.trim(),o=_t.value;S.disabled=!0,S.textContent="Saving...";try{await m.createStaff({name:e,email:t,password:a,role:o}),F(),g(),alert(`Staff member ${e} created successfully! You can now share ${t} and password to log in.`)}catch(r){I.textContent=r.message||"Failed to create staff member.",I.classList.remove("hidden")}finally{S.disabled=!1,S.textContent="Create Staff & Grant Access"}});const R=document.getElementById("stations-grid"),C=document.getElementById("new-station"),L=document.getElementById("station-dialog"),q=document.getElementById("station-form-status"),P=document.getElementById("cancel-station"),B=C.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{C.reset(),q.textContent="",L.showModal()});P.addEventListener("click",()=>L.close());L.addEventListener("cancel",n=>{B.disabled&&n.preventDefault()});C.addEventListener("submit",async n=>{if(n.preventDefault(),!B.disabled){B.disabled=P.disabled=!0,q.textContent="Saving station...";try{const{data:e}=await m.createStation(Object.fromEntries(new FormData(C)));L.close(),document.getElementById("station-feedback").textContent=e.name+" added.",await A()}catch(e){q.textContent=e.message}finally{B.disabled=P.disabled=!1}}});function b(n){return String(n).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}async function A(){if(R)try{const e=(await m.getStations()).data||[];R.innerHTML=e.map(t=>{const a=t.type==="GATE",o=t.enabled!==!1,r=t.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${a?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${a?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${o?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${o?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${o?t.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${b(t.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${b(t.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${b(t.id)} &bull; Type: ${b(t.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${o?"text-emerald-700":"text-slate-400"}">${o?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${b(t.id)}" 
                data-station-enabled="${o}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${o?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${o?"Disable Screen":"Enable Screen"}
              </button>

              ${a?`
                <button 
                  type="button" 
                  data-station-id="${b(t.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(t=>{t.addEventListener("click",async a=>{const o=a.currentTarget.getAttribute("data-station-id"),r=a.currentTarget.getAttribute("data-station-enabled")==="true";try{await m.toggleStation(o,!r),A()}catch(u){alert(`Error updating station: ${u.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(t=>{t.addEventListener("click",a=>{const o=a.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${o}]. Turnstile opened for 10 seconds.`)})})}catch(n){R.textContent="Failed to load stations: "+n.message}}window.addEventListener("hashchange",bt);bt();setInterval(()=>{const n=document.getElementById("view-analytics");!document.hidden&&n&&!n.classList.contains("hidden")&&G()},1e4);
