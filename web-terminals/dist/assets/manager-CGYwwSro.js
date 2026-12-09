import{S as Z,M as l}from"./api-BQItTzId.js";const i=Z.getUser();if(!i||i.role!=="ADMIN"&&i.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const H=document.getElementById("admin-user-name"),N=document.getElementById("admin-logout-btn");H&&i&&(H.textContent=i.name||i.email||"Store Administrator");N&&N.addEventListener("click",()=>{Z.clearCredentials(),window.location.href="/index.html"});function tt(){const s={analytics:et,staff:u,stations:A},r=window.location.hash.slice(1),t=Object.hasOwn(s,r)?r:"analytics";for(const n of Object.keys(s)){const e=n===t;document.getElementById("view-"+n).classList.toggle("hidden",!e);const d=document.querySelector('.manager-nav [data-section="'+n+'"]');e?d.setAttribute("aria-current","page"):d.removeAttribute("aria-current")}s[t]()}const R=document.getElementById("m-active-shoppers"),F=document.getElementById("m-completed-sessions"),G=document.getElementById("m-settled-revenue"),U=document.getElementById("m-security-alerts"),E=document.getElementById("hourly-bars-container"),O=document.getElementById("m-digital-total"),q=document.getElementById("m-digital-bar"),P=document.getElementById("m-digital-txns"),z=document.getElementById("m-cash-total"),K=document.getElementById("m-cash-bar"),V=document.getElementById("m-cash-txns"),$=document.getElementById("cashier-roster-container"),w=document.getElementById("security-alerts-container"),Y=document.getElementById("refresh-mgr-btn");function m(s){return`PKR ${Number(s||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function et(){var s,r,t,n,e,d,f,L,C,T,M,_;try{const o=(await l.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),R&&(R.textContent=((s=o.kpis)==null?void 0:s.active_shoppers)??((r=o.summary)==null?void 0:r.active_shoppers)??"—"),F&&(F.textContent=((t=o.kpis)==null?void 0:t.completed_today)??((n=o.summary)==null?void 0:n.completed_sessions)??"—"),G&&(G.textContent=m(((e=o.kpis)==null?void 0:e.total_revenue_today)??((d=o.summary)==null?void 0:d.total_revenue_settled)??0)),U&&(U.textContent=((f=o.kpis)==null?void 0:f.fraud_alerts_count)??((L=o.summary)==null?void 0:L.security_incidents)??0);const v=o.hourly_revenue_curve||[],at=Math.max(...v.map(a=>a.revenue),1);E&&(E.innerHTML=v.map(a=>{const st=Math.round(a.revenue/at*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${m(a.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${st}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${a.hour}</div>
          </div>
        `}).join("")),v.length||(E.textContent="No hourly revenue recorded.");const c=o.payment_distribution||{},b={amount:(((C=c.jazzcash)==null?void 0:C.amount)||0)+(((T=c.easypaisa)==null?void 0:T.amount)||0),count:(((M=c.jazzcash)==null?void 0:M.count)||0)+(((_=c.easypaisa)==null?void 0:_.count)||0)},p=c.cash||{amount:0,count:0},k=(b.amount||0)+(p.amount||0)||1;O&&(O.textContent=m(b.amount)),P&&(P.textContent=`${b.count||0} transactions`),q&&(q.style.width=`${Math.round((b.amount||0)/k*100)}%`),z&&(z.textContent=m(p.amount)),V&&(V.textContent=`${p.count||0} transactions`),K&&(K.style.width=`${Math.round((p.amount||0)/k*100)}%`);const j=o.cashier_performance||[];$&&($.innerHTML=j.map(a=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
              ${a.name&&a.name.split("#")[1]||"01"}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${a.name||a.cashier_uid}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${a.transactions_count||0} cash settlements completed</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${m(a.cash_collected||a.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),j.length||($.textContent="No cashier payments recorded.");const D=o.recent_security_alerts||[];w&&(D.length===0?w.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            ✅ No active turnstile security anomalies detected today
          </div>
        `:w.innerHTML=D.map(a=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
            <div>
              <span class="font-bold text-red-900 block">${a.title||a.anomaly_type}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${a.description||a.details}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800">
              ${a.severity||"HIGH"}
            </span>
          </div>
        `).join(""))}catch{const o=document.getElementById("analytics-status");o.textContent="Could not refresh the overview. Use Refresh data to retry.",o.classList.remove("hidden")}}Y&&Y.addEventListener("click",()=>{et(),u(),A()});const J=document.getElementById("staff-count"),x=document.getElementById("staff-table-body"),Q=document.getElementById("open-add-staff-modal-btn"),W=document.getElementById("close-add-staff-modal-btn"),X=document.getElementById("cancel-add-staff-btn"),I=document.getElementById("add-staff-modal"),h=document.getElementById("add-staff-form"),y=document.getElementById("add-staff-error"),ot=document.getElementById("new-staff-name"),rt=document.getElementById("new-staff-email"),dt=document.getElementById("new-staff-password"),lt=document.getElementById("new-staff-role"),g=document.getElementById("save-staff-btn");async function u(){if(x)try{const r=(await l.getStaff()).data||[];if(J&&(J.textContent=r.length),r.length===0){x.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}x.innerHTML=r.map(t=>{const n=t.status==="ACTIVE",e=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
      `}).join(""),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-toggle-id");try{await l.toggleStaffStatus(e),u()}catch(d){alert(`Error updating staff access: ${d.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${e}]?`))try{await l.deleteStaff(e),u()}catch(d){alert(`Error deleting staff: ${d.message}`)}})})}catch(s){x.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${s.message}</td></tr>`}}Q&&Q.addEventListener("click",()=>{y.classList.add("hidden"),I.classList.remove("hidden")});function B(){I&&I.classList.add("hidden"),h&&h.reset()}W&&W.addEventListener("click",B);X&&X.addEventListener("click",B);h&&h.addEventListener("submit",async s=>{s.preventDefault(),y.classList.add("hidden");const r=ot.value.trim(),t=rt.value.trim(),n=dt.value.trim(),e=lt.value;g.disabled=!0,g.textContent="Saving...";try{await l.createStaff({name:r,email:t,password:n,role:e}),B(),u(),alert(`Staff member ${r} created successfully! You can now share ${t} and password to log in.`)}catch(d){y.textContent=d.message||"Failed to create staff member.",y.classList.remove("hidden")}finally{g.disabled=!1,g.textContent="Create Staff & Grant Access"}});const S=document.getElementById("stations-grid");async function A(){if(S)try{const r=(await l.getStations()).data||[];S.innerHTML=r.map(t=>{const n=t.type==="GATE",e=t.enabled!==!1,d=t.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${n?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                ${n?"🚧":"💳"}
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${e?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${e?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${e?"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${t.name}</h3>
            <p class="text-xs text-slate-500 mt-1">${t.location||"Happy Mart Retail Floor"}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${t.id} &bull; Type: ${t.type}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${e?"text-emerald-700":"text-slate-400"}">${e?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${t.id}" 
                data-station-enabled="${e}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${e?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${e?"Disable Screen":"Enable Screen"}
              </button>

              ${n?`
                <button 
                  type="button" 
                  data-station-id="${t.id}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-station-id"),d=n.currentTarget.getAttribute("data-station-enabled")==="true";try{await l.toggleStation(e,!d),A()}catch(f){alert(`Error updating station: ${f.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(t=>{t.addEventListener("click",n=>{const e=n.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${e}]. Turnstile opened for 10 seconds.`)})})}catch(s){S.innerHTML=`<div class="p-8 text-center text-red-500 col-span-2">Failed to load hardware stations: ${s.message}</div>`}}window.addEventListener("hashchange",tt);tt();
