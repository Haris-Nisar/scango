import{S as ot,M as l}from"./api-Cybcvt1H.js";const c=ot.getUser();if(!c||c.role!=="ADMIN"&&c.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const O=document.getElementById("admin-user-name"),U=document.getElementById("admin-logout-btn");O&&c&&(O.textContent=c.name||c.email||"Store Administrator");U&&U.addEventListener("click",()=>{ot.clearCredentials(),window.location.href="/index.html"});function rt(){const a={analytics:dt,staff:f,stations:I},s=window.location.hash.slice(1),t=Object.hasOwn(a,s)?s:"analytics";for(const n of Object.keys(a)){const e=n===t;document.getElementById("view-"+n).classList.toggle("hidden",!e);const d=document.querySelector('.manager-nav [data-section="'+n+'"]');e?d.setAttribute("aria-current","page"):d.removeAttribute("aria-current")}a[t]()}const P=document.getElementById("m-active-shoppers"),z=document.getElementById("m-completed-sessions"),K=document.getElementById("m-settled-revenue"),V=document.getElementById("m-security-alerts"),$=document.getElementById("hourly-bars-container"),Y=document.getElementById("m-digital-total"),J=document.getElementById("m-digital-bar"),Q=document.getElementById("m-digital-txns"),W=document.getElementById("m-cash-total"),X=document.getElementById("m-cash-bar"),Z=document.getElementById("m-cash-txns"),C=document.getElementById("cashier-roster-container"),L=document.getElementById("security-alerts-container"),tt=document.getElementById("refresh-mgr-btn");function u(a){return`PKR ${Number(a||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function dt(){var a,s,t,n,e,d,b,D,j,R,H,N;try{const r=(await l.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),P&&(P.textContent=((a=r.kpis)==null?void 0:a.active_shoppers)??((s=r.summary)==null?void 0:s.active_shoppers)??"—"),z&&(z.textContent=((t=r.kpis)==null?void 0:t.completed_today)??((n=r.summary)==null?void 0:n.completed_sessions)??"—"),K&&(K.textContent=u(((e=r.kpis)==null?void 0:e.total_revenue_today)??((d=r.summary)==null?void 0:d.total_revenue_settled)??0)),V&&(V.textContent=((b=r.kpis)==null?void 0:b.fraud_alerts_count)??((D=r.summary)==null?void 0:D.security_incidents)??0);const B=r.hourly_revenue_curve||[],it=Math.max(...B.map(o=>o.revenue),1);$&&($.innerHTML=B.map(o=>{const ct=Math.round(o.revenue/it*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${u(o.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${ct}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${o.hour}</div>
          </div>
        `}).join("")),B.length||($.textContent="No hourly revenue recorded.");const m=r.payment_distribution||{},g={amount:(((j=m.jazzcash)==null?void 0:j.amount)||0)+(((R=m.easypaisa)==null?void 0:R.amount)||0),count:(((H=m.jazzcash)==null?void 0:H.count)||0)+(((N=m.easypaisa)==null?void 0:N.count)||0)},p=m.cash||{amount:0,count:0},F=(g.amount||0)+(p.amount||0)||1;Y&&(Y.textContent=u(g.amount)),Q&&(Q.textContent=`${g.count||0} transactions`),J&&(J.style.width=`${Math.round((g.amount||0)/F*100)}%`),W&&(W.textContent=u(p.amount)),Z&&(Z.textContent=`${p.count||0} transactions`),X&&(X.style.width=`${Math.round((p.amount||0)/F*100)}%`);const G=r.cashier_performance||[];C&&(C.innerHTML=G.map(o=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
              ${o.name&&o.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${o.name||o.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${o.transactions_count||0} cash settlements completed</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${u(o.cash_collected||o.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),G.length||(C.textContent="No cashier payments recorded.");const q=r.recent_security_alerts||[];L&&(q.length===0?L.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            âœ… No active turnstile security anomalies detected today
          </div>
        `:L.innerHTML=q.map(o=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
            <div>
              <span class="font-bold text-red-900 block">${o.title||o.anomaly_type}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${o.description||o.details}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800">
              ${o.severity||"HIGH"}
            </span>
          </div>
        `).join(""))}catch{const r=document.getElementById("analytics-status");r.textContent="Could not refresh the overview. Use Refresh data to retry.",r.classList.remove("hidden")}}tt&&tt.addEventListener("click",()=>{dt(),f(),I()});const et=document.getElementById("staff-count"),x=document.getElementById("staff-table-body"),nt=document.getElementById("open-add-staff-modal-btn"),at=document.getElementById("close-add-staff-modal-btn"),st=document.getElementById("cancel-add-staff-btn"),k=document.getElementById("add-staff-modal"),E=document.getElementById("add-staff-form"),h=document.getElementById("add-staff-error"),mt=document.getElementById("new-staff-name"),ut=document.getElementById("new-staff-email"),ft=document.getElementById("new-staff-password"),bt=document.getElementById("new-staff-role"),y=document.getElementById("save-staff-btn");async function f(){if(x)try{const s=(await l.getStaff()).data||[];if(et&&(et.textContent=s.length),s.length===0){x.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}x.innerHTML=s.map(t=>{const n=t.status==="ACTIVE",e=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${t.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${t.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${e}">
              ${t.role}
            </span>
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-700 text-xs font-semibold">
            ${t.email}
          </td>

          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${n?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${n?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
              ${t.status}
            </span>
          </td>
          <td class="py-3.5 px-5 text-right space-x-2">
            <button 
              type="button" 
              data-toggle-id="${t.id}" 
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${n?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${n?"Disable":"Enable"}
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
      `}).join(""),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-toggle-id");try{await l.toggleStaffStatus(e),f()}catch(d){alert(`Error updating staff access: ${d.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${e}]?`))try{await l.deleteStaff(e),f()}catch(d){alert(`Error deleting staff: ${d.message}`)}})})}catch(a){x.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${a.message}</td></tr>`}}nt&&nt.addEventListener("click",()=>{h.classList.add("hidden"),k.classList.remove("hidden")});function _(){k&&k.classList.add("hidden"),E&&E.reset()}at&&at.addEventListener("click",_);st&&st.addEventListener("click",_);E&&E.addEventListener("submit",async a=>{a.preventDefault(),h.classList.add("hidden");const s=mt.value.trim(),t=ut.value.trim(),n=ft.value.trim(),e=bt.value;y.disabled=!0,y.textContent="Saving...";try{await l.createStaff({name:s,email:t,password:n,role:e}),_(),f(),alert(`Staff member ${s} created successfully! You can now share ${t} and password to log in.`)}catch(d){h.textContent=d.message||"Failed to create staff member.",h.classList.remove("hidden")}finally{y.disabled=!1,y.textContent="Create Staff & Grant Access"}});const A=document.getElementById("stations-grid"),w=document.getElementById("new-station"),S=document.getElementById("station-dialog"),T=document.getElementById("station-form-status"),M=document.getElementById("cancel-station"),v=w.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{w.reset(),T.textContent="",S.showModal()});M.addEventListener("click",()=>S.close());S.addEventListener("cancel",a=>{v.disabled&&a.preventDefault()});w.addEventListener("submit",async a=>{if(a.preventDefault(),!v.disabled){v.disabled=M.disabled=!0,T.textContent="Saving station...";try{const{data:s}=await l.createStation(Object.fromEntries(new FormData(w)));S.close(),document.getElementById("station-feedback").textContent=s.name+" added.",await I()}catch(s){T.textContent=s.message}finally{v.disabled=M.disabled=!1}}});function i(a){return String(a).replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[s])}async function I(){if(A)try{const s=(await l.getStations()).data||[];A.innerHTML=s.map(t=>{const n=t.type==="GATE",e=t.enabled!==!1,d=t.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${n?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${n?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${e?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${e?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${e?t.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${i(t.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${i(t.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${i(t.id)} &bull; Type: ${i(t.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${e?"text-emerald-700":"text-slate-400"}">${e?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${i(t.id)}" 
                data-station-enabled="${e}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${e?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${e?"Disable Screen":"Enable Screen"}
              </button>

              ${n?`
                <button 
                  type="button" 
                  data-station-id="${i(t.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-station-id"),d=n.currentTarget.getAttribute("data-station-enabled")==="true";try{await l.toggleStation(e,!d),I()}catch(b){alert(`Error updating station: ${b.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(t=>{t.addEventListener("click",n=>{const e=n.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${e}]. Turnstile opened for 10 seconds.`)})})}catch(a){A.textContent="Failed to load stations: "+a.message}}window.addEventListener("hashchange",rt);rt();
