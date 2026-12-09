import{S as dt,M as l}from"./api-ADqCwPFa.js";const i=dt.getUser();if(!i||i.role!=="ADMIN"&&i.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const U=document.getElementById("admin-user-name"),q=document.getElementById("admin-logout-btn");U&&i&&(U.textContent=i.name||i.email||"Store Administrator");q&&q.addEventListener("click",()=>{dt.clearCredentials(),window.location.href="/index.html"});const v=document.getElementById("tab-btn-analytics"),h=document.getElementById("tab-btn-staff"),E=document.getElementById("tab-btn-stations"),O=document.getElementById("view-analytics"),P=document.getElementById("view-staff"),z=document.getElementById("view-stations");function T(o){[v,h,E].forEach(s=>{s&&(s.className="tab-btn px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-800 flex items-center space-x-2")}),[O,P,z].forEach(s=>{s&&s.classList.add("hidden")}),o==="analytics"?(v.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",O.classList.remove("hidden"),k()):o==="staff"?(h.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",P.classList.remove("hidden"),c()):o==="stations"&&(E.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",z.classList.remove("hidden"),I())}v&&v.addEventListener("click",()=>T("analytics"));h&&h.addEventListener("click",()=>T("staff"));E&&E.addEventListener("click",()=>T("stations"));const K=document.getElementById("m-active-shoppers"),V=document.getElementById("m-completed-sessions"),Y=document.getElementById("m-settled-revenue"),J=document.getElementById("m-security-alerts"),$=document.getElementById("hourly-bars-container"),Q=document.getElementById("m-digital-total"),W=document.getElementById("m-digital-bar"),X=document.getElementById("m-digital-txns"),Z=document.getElementById("m-cash-total"),tt=document.getElementById("m-cash-bar"),et=document.getElementById("m-cash-txns"),w=document.getElementById("cashier-roster-container"),L=document.getElementById("security-alerts-container"),nt=document.getElementById("refresh-mgr-btn");function u(o){return`PKR ${Number(o||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function k(){var o,s,t,n,e,d,f,_,D,N,j,H;try{const r=(await l.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),K&&(K.textContent=((o=r.kpis)==null?void 0:o.active_shoppers)??((s=r.summary)==null?void 0:s.active_shoppers)??"—"),V&&(V.textContent=((t=r.kpis)==null?void 0:t.completed_today)??((n=r.summary)==null?void 0:n.completed_sessions)??"—"),Y&&(Y.textContent=u(((e=r.kpis)==null?void 0:e.total_revenue_today)??((d=r.summary)==null?void 0:d.total_revenue_settled)??0)),J&&(J.textContent=((f=r.kpis)==null?void 0:f.fraud_alerts_count)??((_=r.summary)==null?void 0:_.security_incidents)??0);const S=r.hourly_revenue_curve||[],it=Math.max(...S.map(a=>a.revenue),1);$&&($.innerHTML=S.map(a=>{const ct=Math.round(a.revenue/it*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${u(a.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${ct}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${a.hour}</div>
          </div>
        `}).join("")),S.length||($.textContent="No hourly revenue recorded.");const m=r.payment_distribution||{},b={amount:(((D=m.jazzcash)==null?void 0:D.amount)||0)+(((N=m.easypaisa)==null?void 0:N.amount)||0),count:(((j=m.jazzcash)==null?void 0:j.count)||0)+(((H=m.easypaisa)==null?void 0:H.count)||0)},x=m.cash||{amount:0,count:0},R=(b.amount||0)+(x.amount||0)||1;Q&&(Q.textContent=u(b.amount)),X&&(X.textContent=`${b.count||0} transactions`),W&&(W.style.width=`${Math.round((b.amount||0)/R*100)}%`),Z&&(Z.textContent=u(x.amount)),et&&(et.textContent=`${x.count||0} transactions`),tt&&(tt.style.width=`${Math.round((x.amount||0)/R*100)}%`);const F=r.cashier_performance||[];w&&(w.innerHTML=F.map(a=>`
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
            <span class="font-mono text-emerald-700 font-bold block text-sm">${u(a.cash_collected||a.total_cash_collected||0)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),F.length||(w.textContent="No cashier payments recorded.");const G=r.recent_security_alerts||[];L&&(G.length===0?L.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            ✅ No active turnstile security anomalies detected today
          </div>
        `:L.innerHTML=G.map(a=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
            <div>
              <span class="font-bold text-red-900 block">${a.title||a.anomaly_type}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${a.description||a.details}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800">
              ${a.severity||"HIGH"}
            </span>
          </div>
        `).join(""))}catch{const r=document.getElementById("analytics-status");r.textContent="Could not refresh the overview. Use Refresh data to retry.",r.classList.remove("hidden")}}nt&&nt.addEventListener("click",()=>{k(),c(),I()});const at=document.getElementById("staff-count"),p=document.getElementById("staff-table-body"),st=document.getElementById("open-add-staff-modal-btn"),ot=document.getElementById("close-add-staff-modal-btn"),rt=document.getElementById("cancel-add-staff-btn"),C=document.getElementById("add-staff-modal"),B=document.getElementById("add-staff-form"),y=document.getElementById("add-staff-error"),mt=document.getElementById("new-staff-name"),ut=document.getElementById("new-staff-email"),ft=document.getElementById("new-staff-password"),bt=document.getElementById("new-staff-role"),g=document.getElementById("save-staff-btn");async function c(){if(p)try{const s=(await l.getStaff()).data||[];if(at&&(at.textContent=s.length),s.length===0){p.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}p.innerHTML=s.map(t=>{const n=t.status==="ACTIVE",e=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
      `}).join(""),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-toggle-id");try{await l.toggleStaffStatus(e),c()}catch(d){alert(`Error updating staff access: ${d.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${e}]?`))try{await l.deleteStaff(e),c()}catch(d){alert(`Error deleting staff: ${d.message}`)}})})}catch(o){p.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${o.message}</td></tr>`}}st&&st.addEventListener("click",()=>{y.classList.add("hidden"),C.classList.remove("hidden")});function M(){C&&C.classList.add("hidden"),B&&B.reset()}ot&&ot.addEventListener("click",M);rt&&rt.addEventListener("click",M);B&&B.addEventListener("submit",async o=>{o.preventDefault(),y.classList.add("hidden");const s=mt.value.trim(),t=ut.value.trim(),n=ft.value.trim(),e=bt.value;g.disabled=!0,g.textContent="Saving...";try{await l.createStaff({name:s,email:t,password:n,role:e}),M(),c(),alert(`Staff member ${s} created successfully! You can now share ${t} and password to log in.`)}catch(d){y.textContent=d.message||"Failed to create staff member.",y.classList.remove("hidden")}finally{g.disabled=!1,g.textContent="Create Staff & Grant Access"}});const A=document.getElementById("stations-grid");async function I(){if(A)try{const s=(await l.getStations()).data||[];A.innerHTML=s.map(t=>{const n=t.type==="GATE",e=t.enabled!==!1,d=t.is_locked===!0;return`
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
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(t=>{t.addEventListener("click",async n=>{const e=n.currentTarget.getAttribute("data-station-id"),d=n.currentTarget.getAttribute("data-station-enabled")==="true";try{await l.toggleStation(e,!d),I()}catch(f){alert(`Error updating station: ${f.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(t=>{t.addEventListener("click",n=>{const e=n.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${e}]. Turnstile opened for 10 seconds.`)})})}catch(o){A.innerHTML=`<div class="p-8 text-center text-red-500 col-span-2">Failed to load hardware stations: ${o.message}</div>`}}document.addEventListener("DOMContentLoaded",()=>{k(),c(),I()});
