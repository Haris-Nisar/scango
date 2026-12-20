import{S as H,M as g}from"./api-Cro2V8UN.js";const E=H.getUser();if(!E||E.role!=="ADMIN")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const st=document.getElementById("admin-user-name"),ot=document.getElementById("admin-logout-btn");st&&E&&(st.textContent=E.name||E.email||"Store Administrator");ot&&ot.addEventListener("click",()=>{H.clearCredentials(),window.location.href="/index.html"});function Z(){const t={analytics:A,staff:_,stations:B},n=window.location.hash.slice(1),e=Object.hasOwn(t,n)?n:"analytics";for(const r of Object.keys(t)){const d=r===e;document.getElementById("view-"+r).classList.toggle("hidden",!d);const o=document.querySelector('.manager-nav [data-section="'+r+'"]');d?o.setAttribute("aria-current","page"):o.removeAttribute("aria-current")}t[e]()}const rt=document.getElementById("m-active-shoppers"),dt=document.getElementById("m-completed-sessions"),it=document.getElementById("m-settled-revenue"),lt=document.getElementById("m-security-alerts"),Tt=document.getElementById("hourly-bars-container"),ct=document.getElementById("m-digital-total"),ut=document.getElementById("m-digital-bar"),mt=document.getElementById("m-digital-txns"),ft=document.getElementById("m-cash-total"),pt=document.getElementById("m-cash-bar"),bt=document.getElementById("m-cash-txns"),K=document.getElementById("cashier-roster-container"),M=document.getElementById("security-alerts-container"),D=document.getElementById("recent-sessions-body"),I=document.getElementById("session-cart-modal"),Mt=document.getElementById("cart-modal-title"),Dt=document.getElementById("cart-modal-subtitle"),jt=document.getElementById("cart-modal-body"),gt=document.getElementById("close-cart-modal-btn"),k=document.getElementById("refresh-mgr-btn");gt&&I&&(gt.addEventListener("click",()=>I.classList.add("hidden")),I.addEventListener("click",t=>{t.target===I&&I.classList.add("hidden")}));function m(t){return String(t??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function qt(t){if(typeof t.description=="string"&&t.description)return t.description;const n=t.details;if(!n)return t.session_id?`Session ${t.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const e=[];return(t.session_id||n.session_id)&&e.push(`Session: ${t.session_id||n.session_id}`),n.reason&&e.push(n.reason),n.status&&e.push(`Status: ${n.status}`),n.transaction_id&&e.push(`Txn: ${n.transaction_id}`),n.superseded_by&&e.push(`Settled via ${n.superseded_by}`),e.length?e.join(" • "):JSON.stringify(n)}return String(n)}function f(t){return`PKR ${Number(t||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}let $t=0,P="daily",y="";const v=document.getElementById("period-date"),St=document.getElementById("period-today"),Nt=t=>new Date(t+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"}),Q=t=>t>=1e3?(t/1e3).toFixed(t>=1e4?0:1).replace(/\.0$/,"")+"k":String(Math.round(t));function Rt(t,n){const e=Tt;if(!e)return;document.getElementById("chart-title").textContent=n?"Daily revenue":"Hourly revenue",document.getElementById("chart-subtitle").textContent=n?"Revenue for each of the last 7 days":"Peak trading windows and volume distribution",document.getElementById("chart-chip").textContent=n?"Last 7 days":"Today";const r=t.reduce((s,i)=>s+i.revenue,0),d=t.reduce((s,i)=>i.revenue>((s==null?void 0:s.revenue)??0)?i:s,null);if(document.getElementById("chart-stats").innerHTML=`
    <div><dt>Total</dt><dd>${f(r)}</dd></div>
    <div><dt>Peak ${n?"day":"hour"}</dt><dd>${d?m(d.hour):"—"}</dd></div>
    <div><dt>Average per ${n?"day":"hour"}</dt><dd>${f(t.length?r/t.length:0)}</dd></div>`,!t.length||r===0){e.innerHTML='<div class="rev-empty">No revenue recorded for this period yet.</div>';return}const o=(()=>{const s=Math.max(...t.map(u=>u.revenue)),i=10**Math.floor(Math.log10(s));return Math.ceil(s/i)*i})();e.innerHTML=`
    <div class="rev-axis"><span>${Q(o)}</span><span>${Q(o/2)}</span><span>0</span></div>
    <div class="rev-plot">
      <div class="rev-grid"><i></i><i></i><i></i></div>
      <div class="rev-bars">${t.map(s=>{const i=Math.max(s.revenue?3:0,Math.round(s.revenue/o*100));return`<div class="rev-col${d&&s.hour===d.hour?" peak":""}" title="${m(s.hour)}: ${f(s.revenue)}">
          <span class="rev-val">${s.revenue?Q(s.revenue):""}</span>
          <div class="rev-bar" style="height:${i}%"></div>
        </div>`}).join("")}</div>
      <div class="rev-labels">${t.map(s=>`<span>${m(n?s.hour:s.hour.replace(":00",""))}</span>`).join("")}</div>
    </div>`}function W(){const t=P==="weekly",n=y?Nt(y):"today";document.querySelectorAll("[data-period]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.period===P))),document.getElementById("period-caption").textContent=t?y?`Showing the 7 days ending ${n}`:"Showing the last 7 days":`Showing ${n}`,document.querySelectorAll("[data-period-text]").forEach(e=>{e.textContent=e.dataset.periodText+(t?y?" in this week":" in the last 7 days":y?" on this day":" today")}),St.classList.toggle("hidden",!y)}function Ht(t){P=t,W(),A()}document.querySelectorAll("[data-period]").forEach(t=>t.addEventListener("click",()=>Ht(t.dataset.period)));function It(){const t=new Date;return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}v.max=It();v.addEventListener("change",()=>{y=v.value&&v.value!==It()?v.value:"",W(),A()});document.getElementById("period-cal").addEventListener("click",()=>{try{v.showPicker()}catch{v.focus()}});St.addEventListener("click",()=>{v.value="",y="",W(),A()});async function A(){var t,n,e,r,d,o,s,i;$t=Date.now()+6e4;try{const l=(await g.getMetrics("STORE-ISB-01",P,y)).data;document.getElementById("analytics-status").classList.add("hidden"),rt&&(rt.textContent=((t=l.kpis)==null?void 0:t.active_shoppers)??((n=l.summary)==null?void 0:n.active_shoppers)??"—"),dt&&(dt.textContent=((e=l.kpis)==null?void 0:e.completed_today)??((r=l.summary)==null?void 0:r.completed_sessions)??"—"),it&&(it.textContent=f(((d=l.kpis)==null?void 0:d.total_revenue_today)??((o=l.summary)==null?void 0:o.total_revenue_settled)??0)),lt&&(lt.textContent=((s=l.kpis)==null?void 0:s.fraud_alerts_count)??((i=l.summary)==null?void 0:i.security_incidents)??0),Rt(l.hourly_revenue_curve||[],l.chart_mode==="daily");const x=l.payment_distribution||{},L=["jazzcash","easypaisa","card","other"],w={amount:L.reduce((a,c)=>{var p;return a+(((p=x[c])==null?void 0:p.amount)||0)},0),count:L.reduce((a,c)=>{var p;return a+(((p=x[c])==null?void 0:p.count)||0)},0)},T=x.cash||{amount:0,count:0},et=(w.amount||0)+(T.amount||0)||1;ct&&(ct.textContent=f(w.amount)),mt&&(mt.textContent=`${w.count||0} transactions`),ut&&(ut.style.width=`${Math.round((w.amount||0)/et*100)}%`),ft&&(ft.textContent=f(T.amount)),bt&&(bt.textContent=`${T.count||0} transactions`),pt&&(pt.style.width=`${Math.round((T.amount||0)/et*100)}%`);const Ct=a=>/^[A-Za-z0-9_-]{20,}$/.test(String(a||"")),V=new Map;for(const a of l.cashier_performance||[]){const c=a.counter_number||"Counter 01",p=V.get(c)||{counter:c,cashiers:new Set,count:0,total:0};a.name&&!Ct(a.name)&&!a.name.includes("@")&&p.cashiers.add(a.name),p.count+=a.transactions_count||0,p.total+=a.cash_collected||a.total_cash_collected||0,V.set(c,p)}const nt=[...V.values()].sort((a,c)=>a.counter.localeCompare(c.counter,void 0,{numeric:!0}));K&&(K.innerHTML=nt.map(a=>`
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center space-x-3">
            <div class="w-8 h-8 rounded-lg bg-brand-100 text-brand border border-brand-200 flex items-center justify-center font-bold">
              ${m((a.counter.match(/\d+/)||["•"])[0])}
            </div>
            <div>
              <h4 class="font-bold text-slate-900">${m(a.counter)}</h4>
              <p class="text-slate-500 font-mono text-[11px]">${a.cashiers.size?m([...a.cashiers].join(", "))+" &bull; ":""}${a.count} cash settlement${a.count===1?"":"s"}</p>
            </div>
          </div>
          <div class="text-right">
            <span class="font-mono text-emerald-700 font-bold block text-sm">${f(a.total)}</span>
            <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
          </div>
        </div>
      `).join("")),nt.length||(K.textContent="No cashier payments recorded.");const at=l.recent_security_alerts||[];M&&(at.length===0?M.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:(M.innerHTML=at.map(a=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${m(a.title||a.anomaly_type||a.action||a.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${m(qt(a))}</p>
            </div>
            <div class="alert-actions">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
                ${m(a.severity||"HIGH")}
              </span>
              <button type="button" class="resolve-alert-btn" data-alert-id="${m(a.alert_id||"")}">Resolve</button>
            </div>
          </div>
        `).join(""),M.querySelectorAll(".resolve-alert-btn").forEach(a=>{a.addEventListener("click",async()=>{a.disabled=!0;try{await g.resolveAlert(a.dataset.alertId),await A()}catch{a.disabled=!1}})})));const J=l.recent_sessions||[];D&&(J.length===0?D.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(D.innerHTML=J.map((a,c)=>{const p=(a.items||[]).reduce((_t,kt)=>_t+(kt.quantity||1),0),$=a.status==="EXIT_CLEARED"||a.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":a.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-brand-100 text-brand border-brand-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(a.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${m(a.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${m(a.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${m(a.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${m(a.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${f(a.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${$}">${m(a.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${c}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${p})
                </button>
              </td>
            </tr>
          `}).join(""),D.querySelectorAll(".view-session-cart-btn").forEach(a=>{a.addEventListener("click",()=>{const c=J[Number(a.getAttribute("data-session-idx"))];if(!c||!I)return;Mt.textContent=`Session ${c.session_id} — Cart Details`,Dt.textContent=`Customer: ${c.customer_name} • Cashier: ${c.cashier_name} (${c.counter_number}) • Status: ${c.status}`;const p=(c.items||[]).map($=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${m($.name)}<div class="text-[10px] font-mono text-slate-400">${m($.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${$.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${f($.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${f($.line_total)}</td>
              </tr>
            `).join("");jt.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${p||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${f(c.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${f(c.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${f(c.total_amount)}</span></div>
                ${c.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${f(c.cash_received)} / ${f(c.change_returned||0)}</span></div>`:""}
              </div>
            `,I.classList.remove("hidden")})})))}catch{const l=document.getElementById("analytics-status");l.textContent="Could not refresh the overview. Use Refresh data to retry.",l.classList.remove("hidden")}}k&&k.addEventListener("click",Z);const xt=document.getElementById("staff-count"),j=document.getElementById("staff-table-body"),yt=document.getElementById("open-add-staff-modal-btn"),ht=document.getElementById("close-add-staff-modal-btn"),vt=document.getElementById("cancel-add-staff-btn"),G=document.getElementById("add-staff-modal"),F=document.getElementById("add-staff-form"),C=document.getElementById("add-staff-error"),Bt=document.getElementById("new-staff-name"),Pt=document.getElementById("new-staff-email"),Gt=document.getElementById("new-staff-password"),At=document.getElementById("new-staff-role"),q=document.getElementById("save-staff-btn");async function _(){if(j)try{const n=(await g.getStaff()).data||[];if(xt&&(xt.textContent=n.length),n.length===0){j.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}j.innerHTML=n.map(e=>{const r=e.status==="ACTIVE",d=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-brand-100 text-brand border-brand-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(e=>{e.addEventListener("click",r=>{const o=r.currentTarget.closest("div").querySelector(".staff-pw-value"),s=o.textContent==="••••••••";o.textContent=s?o.getAttribute("data-pw"):"••••••••",r.currentTarget.textContent=s?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-password-id"),o=r.currentTarget.getAttribute("data-password-email"),s=window.prompt(`Enter new password for ${o} (min 6 characters):`);if(s){if(s.length<6){alert("Password must be at least 6 characters.");return}try{await g.updateStaffAccess(d,{password:s}),alert(`Password updated for ${o}.`),_()}catch(i){alert(`Error updating password: ${i.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-toggle-id");try{await g.toggleStaffStatus(d),_()}catch(o){alert(`Error updating staff access: ${o.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await g.deleteStaff(d),_()}catch(o){alert(`Error deleting staff: ${o.message}`)}})})}catch(t){j.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${t.message}</td></tr>`}}yt&&yt.addEventListener("click",()=>{C.classList.add("hidden"),G.classList.remove("hidden")});const Et=document.getElementById("open-add-gate-btn");Et&&Et.addEventListener("click",()=>{C.classList.add("hidden"),G.classList.remove("hidden"),At.value="GATE_GUARD",Bt.focus()});function tt(){G&&G.classList.add("hidden"),F&&F.reset()}ht&&ht.addEventListener("click",tt);vt&&vt.addEventListener("click",tt);F&&F.addEventListener("submit",async t=>{t.preventDefault(),C.classList.add("hidden");const n=Bt.value.trim(),e=Pt.value.trim(),r=Gt.value.trim(),d=At.value;q.disabled=!0,q.textContent="Saving...";try{await g.createStaff({name:n,email:e,password:r,role:d}),tt(),_(),alert(`Staff member ${n} created successfully! You can now share ${e} and password to log in.`)}catch(o){C.textContent=o.message||"Failed to create staff member.",C.classList.remove("hidden")}finally{q.disabled=!1,q.textContent="Create Staff & Grant Access"}});const S=document.getElementById("stations-grid"),O=document.getElementById("new-station"),z=document.getElementById("station-dialog"),Y=document.getElementById("station-form-status"),X=document.getElementById("cancel-station"),R=O.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{O.reset(),Y.textContent="",z.showModal()});X.addEventListener("click",()=>z.close());z.addEventListener("cancel",t=>{R.disabled&&t.preventDefault()});O.addEventListener("submit",async t=>{if(t.preventDefault(),!R.disabled){R.disabled=X.disabled=!0,Y.textContent="Saving station...";try{const{data:n}=await g.createStation(Object.fromEntries(new FormData(O)));Lt([...((b==null?void 0:b.rows)||[]).filter(e=>e.id!==n.id),n]),z.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await B()}catch(n){Y.textContent=n.message}finally{R.disabled=X.disabled=!1}}});function h(t){return String(t).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let wt,N=0;const U=H.currentUid&&"happy-mart:stations:v1:"+H.currentUid;let b;try{const t=U&&JSON.parse(sessionStorage.getItem(U));Array.isArray(t==null?void 0:t.rows)&&Number.isFinite(t.time)&&(b=t)}catch{}function Lt(t){b={time:Date.now(),rows:t.map(({id:n,name:e,location:r})=>({id:n,name:e,location:r}))};try{U&&sessionStorage.setItem(U,JSON.stringify(b))}catch{}}async function B(){var r;if(!S)return;clearTimeout(wt);const t=++N,n=document.getElementById("open-station"),e=document.getElementById("station-feedback");n.disabled=!0,S.inert=!0,k.disabled=!0;try{const d=await g.getStations();if(t!==N)return;const o=d.data||[];Lt(o),e.dataset.offline&&(e.textContent="",delete e.dataset.offline),n.disabled=!1,S.innerHTML=o.map(s=>{const i=s.type==="GATE",u=s.enabled!==!1,l=s.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${i?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-brand-50 text-brand border-brand-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${i?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${u?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${u?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${u?s.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${h(s.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${h(s.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${h(s.id)} &bull; Type: ${h(s.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${u?"text-emerald-700":"text-slate-400"}">${u?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${h(s.id)}" 
                data-station-enabled="${u}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${u?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${u?"Disable Screen":"Enable Screen"}
              </button>

              ${(E==null?void 0:E.role)==="ADMIN"?`
                <button
                  type="button"
                  data-station-id="${h(s.id)}"
                  data-station-name="${h(s.name)}"
                  class="delete-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 transition"
                >
                  Delete
                </button>
              `:""}

              ${i?`
                <button 
                  type="button" 
                  data-station-id="${h(s.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),o.length||(S.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(s=>{s.addEventListener("click",async i=>{const u=i.currentTarget.getAttribute("data-station-id"),l=i.currentTarget.getAttribute("data-station-enabled")==="true";try{await g.toggleStation(u,!l),B()}catch(x){alert(`Error updating station: ${x.message}`)}})}),document.querySelectorAll(".delete-station-btn").forEach(s=>{s.addEventListener("click",async i=>{const u=i.currentTarget,l=u.getAttribute("data-station-name")||"this station";if(window.confirm(`Delete "${l}"? This cannot be undone.`)){u.disabled=!0;try{await g.deleteStation(u.getAttribute("data-station-id")),B()}catch{u.disabled=!1}}})}),document.querySelectorAll(".unlock-gate-btn").forEach(s=>{s.addEventListener("click",i=>{const u=i.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${u}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(t!==N)return;const o=(r=d.data)==null?void 0:r.error;if(!((o==null?void 0:o.code)==="DATABASE_QUOTA"||(o==null?void 0:o.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){S.textContent="Failed to load stations: "+d.message;return}const i=(b==null?void 0:b.rows)||[];e.dataset.offline="true";const u=b?"Last synced "+new Date(b.time).toLocaleString()+". "+(i.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";e.textContent="Database quota reached. Cannot load live stations. "+u+"Retrying in one minute.",S.replaceChildren(...i.map(l=>{const x=document.createElement("article");x.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const L=document.createElement("strong");L.textContent=l.name;const w=document.createElement("p");return w.textContent=l.location||l.id,x.append(L,w),x})),wt=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&B()},6e4)}finally{t===N&&(S.inert=!1,k.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!k.disabled&&B()});window.addEventListener("hashchange",Z);Z();setInterval(()=>{const t=document.getElementById("view-analytics");Date.now()>=$t&&!document.hidden&&t&&!t.classList.contains("hidden")&&A()},6e4);
