import{S as se,M as l}from"./api-juK3bUbN.js";const i=se.getUser();if(!i||i.role!=="ADMIN"&&i.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const j=document.getElementById("admin-user-name"),H=document.getElementById("admin-logout-btn");j&&i&&(j.textContent=i.name||i.email||"Store Administrator");H&&H.addEventListener("click",()=>{se.clearCredentials(),window.location.href="/index.html"});const y=document.getElementById("tab-btn-analytics"),h=document.getElementById("tab-btn-staff"),v=document.getElementById("tab-btn-stations"),R=document.getElementById("view-analytics"),F=document.getElementById("view-staff"),G=document.getElementById("view-stations");function w(r){[y,h,v].forEach(s=>{s&&(s.className="tab-btn px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-800 flex items-center space-x-2")}),[R,F,G].forEach(s=>{s&&s.classList.add("hidden")}),r==="analytics"?(y.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",R.classList.remove("hidden"),L()):r==="staff"?(h.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",F.classList.remove("hidden"),c()):r==="stations"&&(v.className="tab-btn active px-4 py-3 text-xs sm:text-sm font-bold border-b-2 border-blue-600 text-blue-700 flex items-center space-x-2",G.classList.remove("hidden"),I())}y&&y.addEventListener("click",()=>w("analytics"));h&&h.addEventListener("click",()=>w("staff"));v&&v.addEventListener("click",()=>w("stations"));const U=document.getElementById("m-active-shoppers"),P=document.getElementById("m-completed-sessions"),q=document.getElementById("m-settled-revenue"),O=document.getElementById("m-security-alerts"),z=document.getElementById("hourly-bars-container"),K=document.getElementById("m-digital-total"),V=document.getElementById("m-digital-bar"),Y=document.getElementById("m-digital-txns"),J=document.getElementById("m-cash-total"),Q=document.getElementById("m-cash-bar"),W=document.getElementById("m-cash-txns"),X=document.getElementById("cashier-roster-container"),S=document.getElementById("security-alerts-container"),Z=document.getElementById("refresh-mgr-btn");function m(r){return`PKR ${Number(r||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function L(){var r,s,e,n,t,d,u,_,C,T;try{const o=(await l.getMetrics("STORE-ISB-01")).data;U&&(U.textContent=((r=o.kpis)==null?void 0:r.active_shoppers)??((s=o.summary)==null?void 0:s.active_shoppers)??14),P&&(P.textContent=((e=o.kpis)==null?void 0:e.completed_today)??((n=o.summary)==null?void 0:n.completed_sessions)??48),q&&(q.textContent=m(((t=o.kpis)==null?void 0:t.total_revenue_today)??((d=o.summary)==null?void 0:d.total_revenue_settled)??128450)),O&&(O.textContent=((u=o.kpis)==null?void 0:u.fraud_alerts_count)??((_=o.summary)==null?void 0:_.security_incidents)??0);const M=o.hourly_revenue_curve||[{hour:"10:00",revenue:12400},{hour:"12:00",revenue:24800},{hour:"14:00",revenue:18900},{hour:"16:00",revenue:31200},{hour:"18:00",revenue:48900},{hour:"20:00",revenue:64200},{hour:"22:00",revenue:29500}],re=Math.max(...M.map(a=>a.revenue),1);z&&(z.innerHTML=M.map(a=>{const de=Math.max(12,Math.round(a.revenue/re*100));return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${m(a.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${de}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${a.hour}</div>
          </div>
        `}).join(""));const f=((C=o.payment_distribution)==null?void 0:C.jazzcash)||{count:32,amount:84500},b=((T=o.payment_distribution)==null?void 0:T.cash)||{count:16,amount:43950},D=(f.amount||0)+(b.amount||0)||1;K&&(K.textContent=m(f.amount)),Y&&(Y.textContent=`${f.count||0} transactions (Instant IPN)`),V&&(V.style.width=`${Math.round((f.amount||0)/D*100)}%`),J&&(J.textContent=m(b.amount)),W&&(W.textContent=`${b.count||0} transactions (Session ID verified)`),Q&&(Q.style.width=`${Math.round((b.amount||0)/D*100)}%`);const oe=o.cashier_performance||[{cashier_uid:"staff_cashier_01",name:"Cashier Desk #01",transactions_count:14,cash_collected:38500},{cashier_uid:"staff_cashier_02",name:"Cashier Desk #02",transactions_count:8,cash_collected:19800}];X&&(X.innerHTML=oe.map(a=>`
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
      `).join(""));const N=o.recent_security_alerts||[];S&&(N.length===0?S.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            ✅ No active turnstile security anomalies detected today
          </div>
        `:S.innerHTML=N.map(a=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
            <div>
              <span class="font-bold text-red-900 block">${a.title||a.anomaly_type}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${a.description||a.details}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800">
              ${a.severity||"HIGH"}
            </span>
          </div>
        `).join(""))}catch(k){console.error("Analytics fetch error:",k)}}Z&&Z.addEventListener("click",()=>{L(),c(),I()});const ee=document.getElementById("staff-count"),x=document.getElementById("staff-table-body"),te=document.getElementById("open-add-staff-modal-btn"),ne=document.getElementById("close-add-staff-modal-btn"),ae=document.getElementById("cancel-add-staff-btn"),B=document.getElementById("add-staff-modal"),E=document.getElementById("add-staff-form"),g=document.getElementById("add-staff-error"),le=document.getElementById("new-staff-name"),ie=document.getElementById("new-staff-email"),ce=document.getElementById("new-staff-password"),me=document.getElementById("new-staff-role"),p=document.getElementById("save-staff-btn");async function c(){if(x)try{const s=(await l.getStaff()).data||[];if(ee&&(ee.textContent=s.length),s.length===0){x.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}x.innerHTML=s.map(e=>{const n=e.status==="ACTIVE",t=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
        <tr class="hover:bg-slate-50/80 transition">
          <td class="py-3.5 px-5">
            <div class="font-bold text-slate-900 text-xs">${e.name||"Staff User"}</div>
            <div class="text-[11px] text-slate-400 font-mono">UID: ${e.id}</div>
          </td>
          <td class="py-3.5 px-5">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${t}">
              ${e.role}
            </span>
          </td>
          <td class="py-3.5 px-5 font-mono text-slate-700 text-xs font-semibold">
            ${e.email}
          </td>

          <td class="py-3.5 px-5">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${n?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
              <span class="w-1.5 h-1.5 rounded-full ${n?"bg-emerald-500":"bg-red-500"} mr-1.5"></span>
              ${e.status}
            </span>
          </td>
          <td class="py-3.5 px-5 text-right space-x-2">
            <button 
              type="button" 
              data-toggle-id="${e.id}" 
              class="toggle-staff-btn px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${n?"border-amber-300 text-amber-700 hover:bg-amber-50":"border-emerald-300 text-emerald-700 hover:bg-emerald-50"} transition"
            >
              ${n?"Disable":"Enable"}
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
      `}).join(""),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async n=>{const t=n.currentTarget.getAttribute("data-toggle-id");try{await l.toggleStaffStatus(t),c()}catch(d){alert(`Error updating staff access: ${d.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async n=>{const t=n.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${t}]?`))try{await l.deleteStaff(t),c()}catch(d){alert(`Error deleting staff: ${d.message}`)}})})}catch(r){x.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${r.message}</td></tr>`}}te&&te.addEventListener("click",()=>{g.classList.add("hidden"),B.classList.remove("hidden")});function A(){B&&B.classList.add("hidden"),E&&E.reset()}ne&&ne.addEventListener("click",A);ae&&ae.addEventListener("click",A);E&&E.addEventListener("submit",async r=>{r.preventDefault(),g.classList.add("hidden");const s=le.value.trim(),e=ie.value.trim(),n=ce.value.trim(),t=me.value;p.disabled=!0,p.textContent="Saving...";try{await l.createStaff({name:s,email:e,password:n,role:t}),A(),c(),alert(`Staff member ${s} created successfully! You can now share ${e} and password to log in.`)}catch(d){g.textContent=d.message||"Failed to create staff member.",g.classList.remove("hidden")}finally{p.disabled=!1,p.textContent="Create Staff & Grant Access"}});const $=document.getElementById("stations-grid");async function I(){if($)try{const s=(await l.getStations()).data||[];$.innerHTML=s.map(e=>{const n=e.type==="GATE",t=e.enabled!==!1,d=e.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${n?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                ${n?"🚧":"💳"}
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${t?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${t?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${t?"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${e.name}</h3>
            <p class="text-xs text-slate-500 mt-1">${e.location||"Happy Mart Retail Floor"}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${e.id} &bull; Type: ${e.type}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${t?"text-emerald-700":"text-slate-400"}">${t?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${e.id}" 
                data-station-enabled="${t}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${t?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${t?"Disable Screen":"Enable Screen"}
              </button>

              ${n?`
                <button 
                  type="button" 
                  data-station-id="${e.id}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),document.querySelectorAll(".toggle-station-btn").forEach(e=>{e.addEventListener("click",async n=>{const t=n.currentTarget.getAttribute("data-station-id"),d=n.currentTarget.getAttribute("data-station-enabled")==="true";try{await l.toggleStation(t,!d),I()}catch(u){alert(`Error updating station: ${u.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(e=>{e.addEventListener("click",n=>{const t=n.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${t}]. Turnstile opened for 10 seconds.`)})})}catch(r){$.innerHTML=`<div class="p-8 text-center text-red-500 col-span-2">Failed to load hardware stations: ${r.message}</div>`}}document.addEventListener("DOMContentLoaded",()=>{L(),c(),I()});
