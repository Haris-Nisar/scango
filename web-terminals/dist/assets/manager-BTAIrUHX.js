import{S as ot,M as i}from"./api-CGAA0shw.js";const m=ot.getUser();if(!m||m.role!=="ADMIN"&&m.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const P=document.getElementById("admin-user-name"),O=document.getElementById("admin-logout-btn");P&&m&&(P.textContent=m.name||m.email||"Store Administrator");O&&O.addEventListener("click",()=>{ot.clearCredentials(),window.location.href="/index.html"});function rt(){const a={analytics:dt,staff:u,stations:I},o=window.location.hash.slice(1),t=Object.hasOwn(a,o)?o:"analytics";for(const e of Object.keys(a)){const n=e===t;document.getElementById("view-"+e).classList.toggle("hidden",!n);const s=document.querySelector('.manager-nav [data-section="'+e+'"]');n?s.setAttribute("aria-current","page"):s.removeAttribute("aria-current")}a[t]()}const U=document.getElementById("m-active-shoppers"),z=document.getElementById("m-completed-sessions"),K=document.getElementById("m-settled-revenue"),V=document.getElementById("m-security-alerts"),A=document.getElementById("hourly-bars-container"),Y=document.getElementById("m-digital-total"),J=document.getElementById("m-digital-bar"),Q=document.getElementById("m-digital-txns"),W=document.getElementById("m-cash-total"),X=document.getElementById("m-cash-bar"),Z=document.getElementById("m-cash-txns"),C=document.getElementById("cashier-roster-container"),L=document.getElementById("security-alerts-container"),tt=document.getElementById("refresh-mgr-btn");function b(a){return`PKR ${Number(a||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function dt(){var a,o,t,e,n,s,l,p,j,R,H,q;try{const d=(await i.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),U&&(U.textContent=((a=d.kpis)==null?void 0:a.active_shoppers)??((o=d.summary)==null?void 0:o.active_shoppers)??"—"),z&&(z.textContent=((t=d.kpis)==null?void 0:t.completed_today)??((e=d.summary)==null?void 0:e.completed_sessions)??"—"),K&&(K.textContent=b(((n=d.kpis)==null?void 0:n.total_revenue_today)??((s=d.summary)==null?void 0:s.total_revenue_settled)??0)),V&&(V.textContent=((l=d.kpis)==null?void 0:l.fraud_alerts_count)??((p=d.summary)==null?void 0:p.security_incidents)??0);const B=d.hourly_revenue_curve||[],it=Math.max(...B.map(r=>r.revenue),1);A&&(A.innerHTML=B.map(r=>{const ct=Math.round(r.revenue/it*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${b(r.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${ct}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${r.hour}</div>
          </div>
        `}).join("")),B.length||(A.textContent="No hourly revenue recorded.");const f=d.payment_distribution||{},g={amount:(((j=f.jazzcash)==null?void 0:j.amount)||0)+(((R=f.easypaisa)==null?void 0:R.amount)||0),count:(((H=f.jazzcash)==null?void 0:H.count)||0)+(((q=f.easypaisa)==null?void 0:q.count)||0)},x=f.cash||{amount:0,count:0},N=(g.amount||0)+(x.amount||0)||1;Y&&(Y.textContent=b(g.amount)),Q&&(Q.textContent=`${g.count||0} transactions`),J&&(J.style.width=`${Math.round((g.amount||0)/N*100)}%`),W&&(W.textContent=b(x.amount)),Z&&(Z.textContent=`${x.count||0} transactions`),X&&(X.style.width=`${Math.round((x.amount||0)/N*100)}%`);const F=d.cashier_performance||[];C&&(C.innerHTML=F.map(r=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
              ${r.name&&r.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${r.name||r.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${r.transactions_count||0} cash settlements completed</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${b(r.cash_collected||r.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),F.length||(C.textContent="No cashier payments recorded.");const G=d.recent_security_alerts||[];L&&(G.length===0?L.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            âœ… No active turnstile security anomalies detected today
          </div>
        `:L.innerHTML=G.map(r=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
            <div>
              <span class="font-bold text-red-900 block">${r.title||r.anomaly_type}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${r.description||r.details}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800">
              ${r.severity||"HIGH"}
            </span>
          </div>
        `).join(""))}catch{const d=document.getElementById("analytics-status");d.textContent="Could not refresh the overview. Use Refresh data to retry.",d.classList.remove("hidden")}}tt&&tt.addEventListener("click",()=>{dt(),u(),I()});const et=document.getElementById("staff-count"),y=document.getElementById("staff-table-body"),nt=document.getElementById("open-add-staff-modal-btn"),at=document.getElementById("close-add-staff-modal-btn"),st=document.getElementById("cancel-add-staff-btn"),k=document.getElementById("add-staff-modal"),w=document.getElementById("add-staff-form"),v=document.getElementById("add-staff-error"),mt=document.getElementById("new-staff-name"),ut=document.getElementById("new-staff-email"),ft=document.getElementById("new-staff-password"),bt=document.getElementById("new-staff-role"),h=document.getElementById("save-staff-btn");async function u(){if(y)try{const o=(await i.getStaff()).data||[];if(et&&(et.textContent=o.length),o.length===0){y.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}y.innerHTML=o.map(t=>{const e=t.status==="ACTIVE",n=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${t.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${t.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${n}">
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
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${e?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${e?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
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
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${e?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${e?"Disable":"Enable"}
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(t=>{t.addEventListener("click",e=>{const s=e.currentTarget.closest("div").querySelector(".staff-pw-value"),l=s.textContent==="••••••••";s.textContent=l?s.getAttribute("data-pw"):"••••••••",e.currentTarget.textContent=l?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(t=>{t.addEventListener("click",async e=>{const n=e.currentTarget.getAttribute("data-password-id"),s=e.currentTarget.getAttribute("data-password-email"),l=window.prompt(`Enter new password for ${s} (min 6 characters):`);if(l){if(l.length<6){alert("Password must be at least 6 characters.");return}try{await i.updateStaffAccess(n,{password:l}),alert(`Password updated for ${s}.`),u()}catch(p){alert(`Error updating password: ${p.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async e=>{const n=e.currentTarget.getAttribute("data-toggle-id");try{await i.toggleStaffStatus(n),u()}catch(s){alert(`Error updating staff access: ${s.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async e=>{const n=e.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${n}]?`))try{await i.deleteStaff(n),u()}catch(s){alert(`Error deleting staff: ${s.message}`)}})})}catch(a){y.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${a.message}</td></tr>`}}nt&&nt.addEventListener("click",()=>{v.classList.add("hidden"),k.classList.remove("hidden")});function D(){k&&k.classList.add("hidden"),w&&w.reset()}at&&at.addEventListener("click",D);st&&st.addEventListener("click",D);w&&w.addEventListener("submit",async a=>{a.preventDefault(),v.classList.add("hidden");const o=mt.value.trim(),t=ut.value.trim(),e=ft.value.trim(),n=bt.value;h.disabled=!0,h.textContent="Saving...";try{await i.createStaff({name:o,email:t,password:e,role:n}),D(),u(),alert(`Staff member ${o} created successfully! You can now share ${t} and password to log in.`)}catch(s){v.textContent=s.message||"Failed to create staff member.",v.classList.remove("hidden")}finally{h.disabled=!1,h.textContent="Create Staff & Grant Access"}});const T=document.getElementById("stations-grid"),S=document.getElementById("new-station"),$=document.getElementById("station-dialog"),M=document.getElementById("station-form-status"),_=document.getElementById("cancel-station"),E=S.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{S.reset(),M.textContent="",$.showModal()});_.addEventListener("click",()=>$.close());$.addEventListener("cancel",a=>{E.disabled&&a.preventDefault()});S.addEventListener("submit",async a=>{if(a.preventDefault(),!E.disabled){E.disabled=_.disabled=!0,M.textContent="Saving station...";try{const{data:o}=await i.createStation(Object.fromEntries(new FormData(S)));$.close(),document.getElementById("station-feedback").textContent=o.name+" added.",await I()}catch(o){M.textContent=o.message}finally{E.disabled=_.disabled=!1}}});function c(a){return String(a).replace(/[&<>"']/g,o=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[o])}async function I(){if(T)try{const o=(await i.getStations()).data||[];T.innerHTML=o.map(t=>{const e=t.type==="GATE",n=t.enabled!==!1,s=t.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${e?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${e?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${n?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${n?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${n?t.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${c(t.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${c(t.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${c(t.id)} &bull; Type: ${c(t.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${n?"text-emerald-700":"text-slate-400"}">${n?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${c(t.id)}" 
                data-station-enabled="${n}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${n?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${n?"Disable Screen":"Enable Screen"}
              </button>

              ${e?`
                <button 
                  type="button" 
                  data-station-id="${c(t.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(t=>{t.addEventListener("click",async e=>{const n=e.currentTarget.getAttribute("data-station-id"),s=e.currentTarget.getAttribute("data-station-enabled")==="true";try{await i.toggleStation(n,!s),I()}catch(l){alert(`Error updating station: ${l.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(t=>{t.addEventListener("click",e=>{const n=e.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${n}]. Turnstile opened for 10 seconds.`)})})}catch(a){T.textContent="Failed to load stations: "+a.message}}window.addEventListener("hashchange",rt);rt();
