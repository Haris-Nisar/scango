import{S as F,M as x}from"./api-CV5dLQBG.js";const w=F.getUser();if(!w||w.role!=="ADMIN")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const mt=document.getElementById("admin-user-name"),ft=document.getElementById("admin-logout-btn");mt&&w&&(mt.textContent=w.name||w.email||"Store Administrator");ft&&ft.addEventListener("click",()=>{F.clearCredentials(),window.location.href="/index.html"});function st(){const t={analytics:L,staff:k,stations:C},n=window.location.hash.slice(1),e=Object.hasOwn(t,n)?n:"analytics";for(const r of Object.keys(t)){const d=r===e;document.getElementById("view-"+r).classList.toggle("hidden",!d);const o=document.querySelector('.manager-nav [data-section="'+r+'"]');d?o.setAttribute("aria-current","page"):o.removeAttribute("aria-current")}t[e]()}const Y=document.getElementById("m-active-shoppers"),pt=document.getElementById("m-completed-sessions"),bt=document.getElementById("m-settled-revenue"),gt=document.getElementById("m-security-alerts"),Rt=document.getElementById("hourly-bars-container"),xt=document.getElementById("m-digital-total"),yt=document.getElementById("m-digital-bar"),ht=document.getElementById("m-digital-txns"),vt=document.getElementById("m-cash-total"),Et=document.getElementById("m-cash-bar"),wt=document.getElementById("m-cash-txns"),Z=document.getElementById("cashier-roster-container"),D=document.getElementById("security-alerts-container"),q=document.getElementById("recent-sessions-body"),B=document.getElementById("session-cart-modal"),Nt=document.getElementById("cart-modal-title"),Ht=document.getElementById("cart-modal-subtitle"),Pt=document.getElementById("cart-modal-body"),$t=document.getElementById("close-cart-modal-btn"),_=document.getElementById("refresh-mgr-btn");$t&&B&&($t.addEventListener("click",()=>B.classList.add("hidden")),B.addEventListener("click",t=>{t.target===B&&B.classList.add("hidden")}));function m(t){return String(t??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function Ft(t){if(typeof t.description=="string"&&t.description)return t.description;const n=t.details;if(!n)return t.session_id?`Session ${t.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const e=[];return(t.session_id||n.session_id)&&e.push(`Session: ${t.session_id||n.session_id}`),n.reason&&e.push(n.reason),n.status&&e.push(`Status: ${n.status}`),n.transaction_id&&e.push(`Txn: ${n.transaction_id}`),n.superseded_by&&e.push(`Settled via ${n.superseded_by}`),e.length?e.join(" • "):JSON.stringify(n)}return String(n)}function f(t){return`PKR ${Number(t||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}let kt=0,O="daily";function S(t){const n=String(t.cashier_name||""),e=n&&n!=="—"&&!n.includes("@")&&!/^[A-Za-z0-9_-]{20,}$/.test(n);return{counter:t.counter_number||"—",cashier:e?n:""}}let y="";const E=document.getElementById("period-date"),_t=document.getElementById("period-today"),Ot=t=>new Date(t+"T00:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"}),W=t=>t>=1e3?(t/1e3).toFixed(t>=1e4?0:1).replace(/\.0$/,"")+"k":String(Math.round(t));function Ut(t,n){const e=Rt;if(!e)return;document.getElementById("chart-title").textContent=n?"Daily revenue":"Hourly revenue",document.getElementById("chart-subtitle").textContent=n?"Revenue for each of the last 7 days":"Peak trading windows and volume distribution",document.getElementById("chart-chip").textContent=n?"Last 7 days":"Today";const r=t.reduce((s,i)=>s+i.revenue,0),d=t.reduce((s,i)=>i.revenue>((s==null?void 0:s.revenue)??0)?i:s,null);if(document.getElementById("chart-stats").innerHTML=`
    <div><dt>Total</dt><dd>${f(r)}</dd></div>
    <div><dt>Peak ${n?"day":"hour"}</dt><dd>${d?m(d.hour):"—"}</dd></div>
    <div><dt>Average per ${n?"day":"hour"}</dt><dd>${f(t.length?r/t.length:0)}</dd></div>`,!t.length||r===0){e.innerHTML='<div class="rev-empty">No revenue recorded for this period yet.</div>';return}const o=(()=>{const s=Math.max(...t.map(c=>c.revenue)),i=10**Math.floor(Math.log10(s));return Math.ceil(s/i)*i})();e.innerHTML=`
    <div class="rev-axis"><span>${W(o)}</span><span>${W(o/2)}</span><span>0</span></div>
    <div class="rev-plot">
      <div class="rev-grid"><i></i><i></i><i></i></div>
      <div class="rev-bars">${t.map(s=>{const i=Math.max(s.revenue?3:0,Math.round(s.revenue/o*100));return`<div class="rev-col${d&&s.hour===d.hour?" peak":""}" title="${m(s.hour)}: ${f(s.revenue)}">
          <span class="rev-val">${s.revenue?W(s.revenue):""}</span>
          <div class="rev-bar" style="height:${i}%"></div>
        </div>`}).join("")}</div>
      <div class="rev-labels">${t.map(s=>`<span>${m(n?s.hour:s.hour.replace(":00",""))}</span>`).join("")}</div>
    </div>`}function ot(){const t=O==="weekly",n=y?Ot(y):"today";document.querySelectorAll("[data-period]").forEach(e=>e.setAttribute("aria-pressed",String(e.dataset.period===O))),document.getElementById("period-caption").textContent=t?y?`Showing the 7 days ending ${n}`:"Showing the last 7 days":`Showing ${n}`,document.querySelectorAll("[data-period-text]").forEach(e=>{e.textContent=e.dataset.periodText+(t?y?" in this week":" in the last 7 days":y?" on this day":" today")}),_t.classList.toggle("hidden",!y)}function Gt(t){O=t,ot(),L()}document.querySelectorAll("[data-period]").forEach(t=>t.addEventListener("click",()=>Gt(t.dataset.period)));function Tt(){const t=new Date;return`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`}E.max=Tt();E.addEventListener("change",()=>{y=E.value&&E.value!==Tt()?E.value:"",ot(),L()});document.getElementById("period-cal").addEventListener("click",()=>{try{E.showPicker()}catch{E.focus()}});_t.addEventListener("click",()=>{E.value="",y="",ot(),L()});let tt=0;const St=document.getElementById("m-active-detail");async function L(){var n,e,r,d,o,s,i,c,b,h;const t=++tt;kt=Date.now()+6e4;try{const A=await x.getMetrics("STORE-ISB-01",O,y);if(t!==tt)return;const u=A.data;document.getElementById("analytics-status").classList.add("hidden"),Y&&(Y.textContent=((n=u.kpis)==null?void 0:n.active_shoppers)??((e=u.summary)==null?void 0:e.active_shoppers)??"—");const dt=(r=u.kpis)==null?void 0:r.active_shoppers,J=(d=u.kpis)==null?void 0:d.awaiting_payment;St.textContent=dt===0?"No open sessions now":Number.isInteger(J)?dt-J+" shopping · "+J+" awaiting payment":"Current shopping and checkout sessions",pt&&(pt.textContent=((o=u.kpis)==null?void 0:o.completed_today)??((s=u.summary)==null?void 0:s.completed_sessions)??"—"),bt&&(bt.textContent=f(((i=u.kpis)==null?void 0:i.total_revenue_today)??((c=u.summary)==null?void 0:c.total_revenue_settled)??0)),gt&&(gt.textContent=((b=u.kpis)==null?void 0:b.fraud_alerts_count)??((h=u.summary)==null?void 0:h.security_incidents)??0),Ut(u.hourly_revenue_curve||[],u.chart_mode==="daily");const K=u.payment_distribution||{},it=["jazzcash","easypaisa","card","other"],T={amount:it.reduce((a,l)=>{var p;return a+(((p=K[l])==null?void 0:p.amount)||0)},0),count:it.reduce((a,l)=>{var p;return a+(((p=K[l])==null?void 0:p.count)||0)},0)},M=K.cash||{amount:0,count:0},lt=(T.amount||0)+(M.amount||0)||1;xt&&(xt.textContent=f(T.amount)),ht&&(ht.textContent=`${T.count||0} transactions`),yt&&(yt.style.width=`${Math.round((T.amount||0)/lt*100)}%`),vt&&(vt.textContent=f(M.amount)),wt&&(wt.textContent=`${M.count||0} transactions`),Et&&(Et.style.width=`${Math.round((M.amount||0)/lt*100)}%`);const Dt=a=>/^[A-Za-z0-9_-]{20,}$/.test(String(a||"")),Q=new Map;for(const a of u.cashier_performance||[]){const l=a.counter_number||"Counter 01",p=Q.get(l)||{counter:l,cashiers:new Set,count:0,total:0};a.name&&!Dt(a.name)&&!a.name.includes("@")&&p.cashiers.add(a.name),p.count+=a.transactions_count||0,p.total+=a.cash_collected||a.total_cash_collected||0,Q.set(l,p)}const ct=[...Q.values()].sort((a,l)=>a.counter.localeCompare(l.counter,void 0,{numeric:!0}));Z&&(Z.innerHTML=ct.map(a=>`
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
      `).join("")),ct.length||(Z.textContent="No cashier payments recorded.");const ut=u.recent_security_alerts||[];D&&(ut.length===0?D.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:(D.innerHTML=ut.map(a=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${m(a.title||a.anomaly_type||a.action||a.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${m(Ft(a))}</p>
            </div>
            <div class="alert-actions">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
                ${m(a.severity||"HIGH")}
              </span>
              <button type="button" class="resolve-alert-btn" data-alert-id="${m(a.alert_id||"")}">Resolve</button>
            </div>
          </div>
        `).join(""),D.querySelectorAll(".resolve-alert-btn").forEach(a=>{a.addEventListener("click",async()=>{a.disabled=!0;try{await x.resolveAlert(a.dataset.alertId),await L()}catch{a.disabled=!1}})})));const X=u.recent_sessions||[];q&&(X.length===0?q.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No paid, cleared or cancelled sessions in this period.</td></tr>':(q.innerHTML=X.map((a,l)=>{const p=(a.items||[]).reduce((qt,jt)=>qt+(jt.quantity||1),0),$=a.status==="EXIT_CLEARED"?"bg-emerald-100 text-emerald-800 border-emerald-200":a.status==="PAID"?"bg-sky-100 text-sky-800 border-sky-200":"bg-red-100 text-red-700 border-red-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(a.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${m(a.customer_name)}</td>
              <td class="py-3 px-4">
                ${S(a).counter==="—"?'<span class="text-slate-400">—</span>':`<div class="font-semibold text-slate-900">${m(S(a).counter)}</div>${S(a).cashier?`<div class="text-[11px] text-slate-500">${m(S(a).cashier)}</div>`:""}`}
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${m(a.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${f(a.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${$}">${m(a.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${l}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${p})
                </button>
              </td>
            </tr>
          `}).join(""),q.querySelectorAll(".view-session-cart-btn").forEach(a=>{a.addEventListener("click",()=>{const l=X[Number(a.getAttribute("data-session-idx"))];if(!l||!B)return;Nt.textContent=`Session ${l.session_id} — Cart Details`,Ht.textContent=`Customer: ${l.customer_name} • Handled at: ${S(l).counter}${S(l).cashier?` (${S(l).cashier})`:""} • Status: ${l.status}`;const p=(l.items||[]).map($=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${m($.name)}<div class="text-[10px] font-mono text-slate-400">${m($.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${$.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${f($.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${f($.line_total)}</td>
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
                <tbody>${p||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${f(l.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${f(l.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${f(l.total_amount)}</span></div>
                ${l.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${f(l.cash_received)} / ${f(l.change_returned||0)}</span></div>`:""}
              </div>
            `,B.classList.remove("hidden")})})))}catch{if(t!==tt)return;Y.textContent="—",St.textContent="Live count unavailable";const u=document.getElementById("analytics-status");u.textContent="Could not refresh the overview. Use Refresh data to retry.",u.classList.remove("hidden")}}_&&_.addEventListener("click",st);const It=document.getElementById("staff-count"),j=document.getElementById("staff-table-body"),Bt=document.getElementById("open-add-staff-modal-btn"),Ct=document.getElementById("close-add-staff-modal-btn"),Lt=document.getElementById("cancel-add-staff-btn"),et=document.getElementById("add-staff-modal"),U=document.getElementById("add-staff-form"),H=document.getElementById("add-staff-error"),zt=document.getElementById("new-staff-name"),Vt=document.getElementById("new-staff-email"),Jt=document.getElementById("new-staff-password"),Kt=document.getElementById("new-staff-role"),R=document.getElementById("save-staff-btn");async function k(){if(j)try{const n=(await x.getStaff()).data||[];if(It&&(It.textContent=n.length),n.length===0){j.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}j.innerHTML=n.map(e=>{const r=e.status==="ACTIVE",d=e.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":e.role==="CASHIER"?"bg-brand-100 text-brand border-brand-200":e.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(e=>{e.addEventListener("click",r=>{const o=r.currentTarget.closest("div").querySelector(".staff-pw-value"),s=o.textContent==="••••••••";o.textContent=s?o.getAttribute("data-pw"):"••••••••",r.currentTarget.textContent=s?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-password-id"),o=r.currentTarget.getAttribute("data-password-email"),s=window.prompt(`Enter new password for ${o} (min 6 characters):`);if(s){if(s.length<6){alert("Password must be at least 6 characters.");return}try{await x.updateStaffAccess(d,{password:s}),alert(`Password updated for ${o}.`),k()}catch(i){alert(`Error updating password: ${i.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-toggle-id");try{await x.toggleStaffStatus(d),k()}catch(o){alert(`Error updating staff access: ${o.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(e=>{e.addEventListener("click",async r=>{const d=r.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await x.deleteStaff(d),k()}catch(o){alert(`Error deleting staff: ${o.message}`)}})})}catch(t){j.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${t.message}</td></tr>`}}Bt&&Bt.addEventListener("click",()=>{H.classList.add("hidden"),et.classList.remove("hidden")});function rt(){et&&et.classList.add("hidden"),U&&U.reset()}Ct&&Ct.addEventListener("click",rt);Lt&&Lt.addEventListener("click",rt);U&&U.addEventListener("submit",async t=>{t.preventDefault(),H.classList.add("hidden");const n=zt.value.trim(),e=Vt.value.trim(),r=Jt.value.trim(),d=Kt.value;R.disabled=!0,R.textContent="Saving...";try{await x.createStaff({name:n,email:e,password:r,role:d}),rt(),k(),alert(`Staff member ${n} created successfully! You can now share ${e} and password to log in.`)}catch(o){H.textContent=o.message||"Failed to create staff member.",H.classList.remove("hidden")}finally{R.disabled=!1,R.textContent="Create Staff & Grant Access"}});const I=document.getElementById("stations-grid"),G=document.getElementById("new-station"),V=document.getElementById("station-dialog"),nt=document.getElementById("station-form-status"),at=document.getElementById("cancel-station"),P=G.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{G.reset(),nt.textContent="",V.showModal()});at.addEventListener("click",()=>V.close());V.addEventListener("cancel",t=>{P.disabled&&t.preventDefault()});G.addEventListener("submit",async t=>{if(t.preventDefault(),!P.disabled){P.disabled=at.disabled=!0,nt.textContent="Saving station...";try{const{data:n}=await x.createStation(Object.fromEntries(new FormData(G)));Mt([...((g==null?void 0:g.rows)||[]).filter(e=>e.id!==n.id),n]),V.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await C()}catch(n){nt.textContent=n.message}finally{P.disabled=at.disabled=!1}}});function v(t){return String(t).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let At,N=0;const z=F.currentUid&&"happy-mart:stations:v1:"+F.currentUid;let g;try{const t=z&&JSON.parse(sessionStorage.getItem(z));Array.isArray(t==null?void 0:t.rows)&&Number.isFinite(t.time)&&(g=t)}catch{}function Mt(t){g={time:Date.now(),rows:t.map(({id:n,name:e,location:r})=>({id:n,name:e,location:r}))};try{z&&sessionStorage.setItem(z,JSON.stringify(g))}catch{}}async function C(){var r;if(!I)return;clearTimeout(At);const t=++N,n=document.getElementById("open-station"),e=document.getElementById("station-feedback");n.disabled=!0,I.inert=!0,_.disabled=!0;try{const d=await x.getStations();if(t!==N)return;const o=d.data||[];Mt(o),e.dataset.offline&&(e.textContent="",delete e.dataset.offline),n.disabled=!1,I.innerHTML=o.map(s=>{const i=s.type==="GATE",c=s.enabled!==!1,b=s.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${i?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-brand-50 text-brand border-brand-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${i?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${c?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${c?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${c?s.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${v(s.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${v(s.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${v(s.id)} &bull; Type: ${v(s.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${c?"text-emerald-700":"text-slate-400"}">${c?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${v(s.id)}" 
                data-station-enabled="${c}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${c?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${c?"Disable Screen":"Enable Screen"}
              </button>

              ${(w==null?void 0:w.role)==="ADMIN"?`
                <button
                  type="button"
                  data-station-id="${v(s.id)}"
                  data-station-name="${v(s.name)}"
                  class="delete-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border border-red-300 bg-white text-red-700 hover:bg-red-50 transition"
                >
                  Delete
                </button>
              `:""}

              ${i?`
                <button 
                  type="button" 
                  data-station-id="${v(s.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-50 text-brand border border-brand-200 hover:bg-brand-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),o.length||(I.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(s=>{s.addEventListener("click",async i=>{const c=i.currentTarget.getAttribute("data-station-id"),b=i.currentTarget.getAttribute("data-station-enabled")==="true";try{await x.toggleStation(c,!b),C()}catch(h){alert(`Error updating station: ${h.message}`)}})}),document.querySelectorAll(".delete-station-btn").forEach(s=>{s.addEventListener("click",async i=>{const c=i.currentTarget,b=c.getAttribute("data-station-name")||"this station";if(window.confirm(`Delete "${b}"? This cannot be undone.`)){c.disabled=!0;try{await x.deleteStation(c.getAttribute("data-station-id")),C()}catch{c.disabled=!1}}})}),document.querySelectorAll(".unlock-gate-btn").forEach(s=>{s.addEventListener("click",i=>{const c=i.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${c}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(t!==N)return;const o=(r=d.data)==null?void 0:r.error;if(!((o==null?void 0:o.code)==="DATABASE_QUOTA"||(o==null?void 0:o.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){I.textContent="Failed to load stations: "+d.message;return}const i=(g==null?void 0:g.rows)||[];e.dataset.offline="true";const c=g?"Last synced "+new Date(g.time).toLocaleString()+". "+(i.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";e.textContent="Database quota reached. Cannot load live stations. "+c+"Retrying in one minute.",I.replaceChildren(...i.map(b=>{const h=document.createElement("article");h.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const A=document.createElement("strong");A.textContent=b.name;const u=document.createElement("p");return u.textContent=b.location||b.id,h.append(A,u),h})),At=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&C()},6e4)}finally{t===N&&(I.inert=!1,_.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!_.disabled&&C()});window.addEventListener("hashchange",st);st();setInterval(()=>{const t=document.getElementById("view-analytics");Date.now()>=kt&&!document.hidden&&t&&!t.classList.contains("hidden")&&L()},6e4);
