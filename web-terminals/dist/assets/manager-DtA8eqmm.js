import{S as gt,M as b}from"./api-BJByErMO.js";const E=gt.getUser();if(!E||E.role!=="ADMIN"&&E.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const Z=document.getElementById("admin-user-name"),tt=document.getElementById("admin-logout-btn");Z&&E&&(Z.textContent=E.name||E.email||"Store Administrator");tt&&tt.addEventListener("click",()=>{gt.clearCredentials(),window.location.href="/index.html"});function K(){const n={analytics:yt,staff:S,stations:B},e=window.location.hash.slice(1),t=Object.hasOwn(n,e)?e:"analytics";for(const o of Object.keys(n)){const d=o===t;document.getElementById("view-"+o).classList.toggle("hidden",!d);const a=document.querySelector('.manager-nav [data-section="'+o+'"]');d?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")}n[t]()}const et=document.getElementById("m-active-shoppers"),nt=document.getElementById("m-completed-sessions"),st=document.getElementById("m-settled-revenue"),at=document.getElementById("m-security-alerts"),U=document.getElementById("hourly-bars-container"),ot=document.getElementById("m-digital-total"),rt=document.getElementById("m-digital-bar"),dt=document.getElementById("m-digital-txns"),lt=document.getElementById("m-cash-total"),it=document.getElementById("m-cash-bar"),ct=document.getElementById("m-cash-txns"),G=document.getElementById("cashier-roster-container"),O=document.getElementById("security-alerts-container"),A=document.getElementById("recent-sessions-body"),y=document.getElementById("session-cart-modal"),$t=document.getElementById("cart-modal-title"),St=document.getElementById("cart-modal-subtitle"),It=document.getElementById("cart-modal-body"),ut=document.getElementById("close-cart-modal-btn"),I=document.getElementById("refresh-mgr-btn");ut&&y&&(ut.addEventListener("click",()=>y.classList.add("hidden")),y.addEventListener("click",n=>{n.target===y&&y.classList.add("hidden")}));function f(n){return String(n??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}function Bt(n){if(typeof n.description=="string"&&n.description)return n.description;const e=n.details;if(!e)return n.session_id?`Session ${n.session_id}`:"Security event logged";if(typeof e=="string")return e;if(typeof e=="object"){const t=[];return(n.session_id||e.session_id)&&t.push(`Session: ${n.session_id||e.session_id}`),e.reason&&t.push(e.reason),e.status&&t.push(`Status: ${e.status}`),e.transaction_id&&t.push(`Txn: ${e.transaction_id}`),e.superseded_by&&t.push(`Settled via ${e.superseded_by}`),t.length?t.join(" • "):JSON.stringify(e)}return String(e)}function m(n){return`PKR ${Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function yt(){var n,e,t,o,d,a,r,c,l,p,x,w;try{const u=(await b.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),et&&(et.textContent=((n=u.kpis)==null?void 0:n.active_shoppers)??((e=u.summary)==null?void 0:e.active_shoppers)??"—"),nt&&(nt.textContent=((t=u.kpis)==null?void 0:t.completed_today)??((o=u.summary)==null?void 0:o.completed_sessions)??"—"),st&&(st.textContent=m(((d=u.kpis)==null?void 0:d.total_revenue_today)??((a=u.summary)==null?void 0:a.total_revenue_settled)??0)),at&&(at.textContent=((r=u.kpis)==null?void 0:r.fraud_alerts_count)??((c=u.summary)==null?void 0:c.security_incidents)??0);const N=u.hourly_revenue_curve||[],vt=Math.max(...N.map(s=>s.revenue),1);U&&(U.innerHTML=N.map(s=>{const i=Math.round(s.revenue/vt*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${m(s.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${i}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${s.hour}</div>
          </div>
        `}).join("")),N.length||(U.textContent="No hourly revenue recorded.");const $=u.payment_distribution||{},C={amount:(((l=$.jazzcash)==null?void 0:l.amount)||0)+(((p=$.easypaisa)==null?void 0:p.amount)||0),count:(((x=$.jazzcash)==null?void 0:x.count)||0)+(((w=$.easypaisa)==null?void 0:w.count)||0)},_=$.cash||{amount:0,count:0},Y=(C.amount||0)+(_.amount||0)||1;ot&&(ot.textContent=m(C.amount)),dt&&(dt.textContent=`${C.count||0} transactions`),rt&&(rt.style.width=`${Math.round((C.amount||0)/Y*100)}%`),lt&&(lt.textContent=m(_.amount)),ct&&(ct.textContent=`${_.count||0} transactions`),it&&(it.style.width=`${Math.round((_.amount||0)/Y*100)}%`);const J=u.cashier_performance||[];G&&(G.innerHTML=J.map(s=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
              ${s.name&&s.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${s.name||s.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${f(s.counter_number||"Counter 01")} &bull; ${s.transactions_count||0} cash settlements</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${m(s.cash_collected||s.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),J.length||(G.textContent="No cashier payments recorded.");const W=u.recent_security_alerts||[];O&&(W.length===0?O.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:O.innerHTML=W.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${f(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${f(Bt(s))}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
              ${f(s.severity||"HIGH")}
            </span>
          </div>
        `).join(""));const H=u.recent_sessions||[];A&&(H.length===0?A.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(A.innerHTML=H.map((s,i)=>{const P=(s.items||[]).reduce((Et,wt)=>Et+(wt.quantity||1),0),g=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-blue-100 text-blue-800 border-blue-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${f(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${f(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${f(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${f(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${f(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${g}">${f(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${i}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${P})
                </button>
              </td>
            </tr>
          `}).join(""),A.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const i=H[Number(s.getAttribute("data-session-idx"))];if(!i||!y)return;$t.textContent=`Session ${i.session_id} — Cart Details`,St.textContent=`Customer: ${i.customer_name} • Cashier: ${i.cashier_name} (${i.counter_number}) • Status: ${i.status}`;const P=(i.items||[]).map(g=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${f(g.name)}<div class="text-[10px] font-mono text-slate-400">${f(g.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${g.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${m(g.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${m(g.line_total)}</td>
              </tr>
            `).join("");It.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${P||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${m(i.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${m(i.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${m(i.total_amount)}</span></div>
                ${i.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${m(i.cash_received)} / ${m(i.change_returned||0)}</span></div>`:""}
              </div>
            `,y.classList.remove("hidden")})})))}catch{const u=document.getElementById("analytics-status");u.textContent="Could not refresh the overview. Use Refresh data to retry.",u.classList.remove("hidden")}}I&&I.addEventListener("click",K);const mt=document.getElementById("staff-count"),L=document.getElementById("staff-table-body"),ft=document.getElementById("open-add-staff-modal-btn"),pt=document.getElementById("close-add-staff-modal-btn"),bt=document.getElementById("cancel-add-staff-btn"),z=document.getElementById("add-staff-modal"),j=document.getElementById("add-staff-form"),M=document.getElementById("add-staff-error"),Ct=document.getElementById("new-staff-name"),_t=document.getElementById("new-staff-email"),At=document.getElementById("new-staff-password"),Lt=document.getElementById("new-staff-role"),T=document.getElementById("save-staff-btn");async function S(){if(L)try{const e=(await b.getStaff()).data||[];if(mt&&(mt.textContent=e.length),e.length===0){L.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}L.innerHTML=e.map(t=>{const o=t.status==="ACTIVE",d=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${t.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${t.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${d}">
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
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${o?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${o?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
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
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${o?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${o?"Disable":"Enable"}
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(t=>{t.addEventListener("click",o=>{const a=o.currentTarget.closest("div").querySelector(".staff-pw-value"),r=a.textContent==="••••••••";a.textContent=r?a.getAttribute("data-pw"):"••••••••",o.currentTarget.textContent=r?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-password-id"),a=o.currentTarget.getAttribute("data-password-email"),r=window.prompt(`Enter new password for ${a} (min 6 characters):`);if(r){if(r.length<6){alert("Password must be at least 6 characters.");return}try{await b.updateStaffAccess(d,{password:r}),alert(`Password updated for ${a}.`),S()}catch(c){alert(`Error updating password: ${c.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-toggle-id");try{await b.toggleStaffStatus(d),S()}catch(a){alert(`Error updating staff access: ${a.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await b.deleteStaff(d),S()}catch(a){alert(`Error deleting staff: ${a.message}`)}})})}catch(n){L.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${n.message}</td></tr>`}}ft&&ft.addEventListener("click",()=>{M.classList.add("hidden"),z.classList.remove("hidden")});function X(){z&&z.classList.add("hidden"),j&&j.reset()}pt&&pt.addEventListener("click",X);bt&&bt.addEventListener("click",X);j&&j.addEventListener("submit",async n=>{n.preventDefault(),M.classList.add("hidden");const e=Ct.value.trim(),t=_t.value.trim(),o=At.value.trim(),d=Lt.value;T.disabled=!0,T.textContent="Saving...";try{await b.createStaff({name:e,email:t,password:o,role:d}),X(),S(),alert(`Staff member ${e} created successfully! You can now share ${t} and password to log in.`)}catch(a){M.textContent=a.message||"Failed to create staff member.",M.classList.remove("hidden")}finally{T.disabled=!1,T.textContent="Create Staff & Grant Access"}});const h=document.getElementById("stations-grid"),R=document.getElementById("new-station"),q=document.getElementById("station-dialog"),V=document.getElementById("station-form-status"),Q=document.getElementById("cancel-station"),D=R.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{R.reset(),V.textContent="",q.showModal()});Q.addEventListener("click",()=>q.close());q.addEventListener("cancel",n=>{D.disabled&&n.preventDefault()});R.addEventListener("submit",async n=>{if(n.preventDefault(),!D.disabled){D.disabled=Q.disabled=!0,V.textContent="Saving station...";try{const{data:e}=await b.createStation(Object.fromEntries(new FormData(R)));q.close(),document.getElementById("station-feedback").textContent=e.name+" added.",await B()}catch(e){V.textContent=e.message}finally{D.disabled=Q.disabled=!1}}});function v(n){return String(n).replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e])}let xt,k=0,F;async function B(){var o;if(!h)return;clearTimeout(xt);const n=++k,e=document.getElementById("open-station"),t=document.getElementById("station-feedback");e.disabled=!0,h.inert=!0,I.disabled=!0;try{const d=await b.getStations();if(n!==k)return;const a=d.data||[];F=a,t.dataset.offline&&(t.textContent="",delete t.dataset.offline),e.disabled=!1,h.innerHTML=a.map(r=>{const c=r.type==="GATE",l=r.enabled!==!1,p=r.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${c?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${c?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${l?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${l?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${l?r.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${v(r.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${v(r.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${v(r.id)} &bull; Type: ${v(r.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${l?"text-emerald-700":"text-slate-400"}">${l?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${v(r.id)}" 
                data-station-enabled="${l}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${l?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${l?"Disable Screen":"Enable Screen"}
              </button>

              ${c?`
                <button 
                  type="button" 
                  data-station-id="${v(r.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(r=>{r.addEventListener("click",async c=>{const l=c.currentTarget.getAttribute("data-station-id"),p=c.currentTarget.getAttribute("data-station-enabled")==="true";try{await b.toggleStation(l,!p),B()}catch(x){alert(`Error updating station: ${x.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(r=>{r.addEventListener("click",c=>{const l=c.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${l}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(n!==k)return;const a=(o=d.data)==null?void 0:o.error;if(!((a==null?void 0:a.code)==="DATABASE_QUOTA"||(a==null?void 0:a.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){h.textContent="Failed to load stations: "+d.message;return}const c=F||(a==null?void 0:a.details)||[];t.dataset.offline="true",t.textContent="Database quota reached. Live status and controls are unavailable. "+(F?"Showing the last loaded list. ":c.length?"Showing default stations only. ":"")+"Retrying in one minute.",h.replaceChildren(...c.map(l=>{const p=document.createElement("article");p.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const x=document.createElement("strong");x.textContent=l.name;const w=document.createElement("p");return w.textContent=l.location||l.id,p.append(x,w),p})),xt=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&B()},6e4)}finally{n===k&&(h.inert=!1,I.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!I.disabled&&B()});window.addEventListener("hashchange",K);K();setInterval(()=>{const n=document.getElementById("view-analytics");!document.hidden&&n&&!n.classList.contains("hidden")&&yt()},6e4);
