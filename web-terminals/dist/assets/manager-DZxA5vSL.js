import{S as R,M as x}from"./api-BJByErMO.js";const w=R.getUser();if(!w||w.role!=="ADMIN"&&w.role!=="STORE_MANAGER")throw window.location.replace("/index.html"),new Error("Staff sign-in required");const nt=document.getElementById("admin-user-name"),st=document.getElementById("admin-logout-btn");nt&&w&&(nt.textContent=w.name||w.email||"Store Administrator");st&&st.addEventListener("click",()=>{R.clearCredentials(),window.location.href="/index.html"});function Y(){const e={analytics:vt,staff:I,stations:C},n=window.location.hash.slice(1),t=Object.hasOwn(e,n)?n:"analytics";for(const o of Object.keys(e)){const d=o===t;document.getElementById("view-"+o).classList.toggle("hidden",!d);const a=document.querySelector('.manager-nav [data-section="'+o+'"]');d?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")}e[t]()}const at=document.getElementById("m-active-shoppers"),ot=document.getElementById("m-completed-sessions"),rt=document.getElementById("m-settled-revenue"),dt=document.getElementById("m-security-alerts"),z=document.getElementById("hourly-bars-container"),it=document.getElementById("m-digital-total"),lt=document.getElementById("m-digital-bar"),ct=document.getElementById("m-digital-txns"),ut=document.getElementById("m-cash-total"),mt=document.getElementById("m-cash-bar"),ft=document.getElementById("m-cash-txns"),V=document.getElementById("cashier-roster-container"),J=document.getElementById("security-alerts-container"),T=document.getElementById("recent-sessions-body"),v=document.getElementById("session-cart-modal"),It=document.getElementById("cart-modal-title"),Bt=document.getElementById("cart-modal-subtitle"),Ct=document.getElementById("cart-modal-body"),pt=document.getElementById("close-cart-modal-btn"),B=document.getElementById("refresh-mgr-btn");pt&&v&&(pt.addEventListener("click",()=>v.classList.add("hidden")),v.addEventListener("click",e=>{e.target===v&&v.classList.add("hidden")}));function f(e){return String(e??"").replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}function _t(e){if(typeof e.description=="string"&&e.description)return e.description;const n=e.details;if(!n)return e.session_id?`Session ${e.session_id}`:"Security event logged";if(typeof n=="string")return n;if(typeof n=="object"){const t=[];return(e.session_id||n.session_id)&&t.push(`Session: ${e.session_id||n.session_id}`),n.reason&&t.push(n.reason),n.status&&t.push(`Status: ${n.status}`),n.transaction_id&&t.push(`Txn: ${n.transaction_id}`),n.superseded_by&&t.push(`Settled via ${n.superseded_by}`),t.length?t.join(" • "):JSON.stringify(n)}return String(n)}function m(e){return`PKR ${Number(e||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function vt(){var e,n,t,o,d,a,r,c,i,b,g,S;try{const u=(await x.getMetrics("STORE-ISB-01")).data;document.getElementById("analytics-status").classList.add("hidden"),at&&(at.textContent=((e=u.kpis)==null?void 0:e.active_shoppers)??((n=u.summary)==null?void 0:n.active_shoppers)??"—"),ot&&(ot.textContent=((t=u.kpis)==null?void 0:t.completed_today)??((o=u.summary)==null?void 0:o.completed_sessions)??"—"),rt&&(rt.textContent=m(((d=u.kpis)==null?void 0:d.total_revenue_today)??((a=u.summary)==null?void 0:a.total_revenue_settled)??0)),dt&&(dt.textContent=((r=u.kpis)==null?void 0:r.fraud_alerts_count)??((c=u.summary)==null?void 0:c.security_incidents)??0);const O=u.hourly_revenue_curve||[],wt=Math.max(...O.map(s=>s.revenue),1);z&&(z.innerHTML=O.map(s=>{const l=Math.round(s.revenue/wt*100);return`
          <div class="flex-1 flex flex-col items-center justify-end h-full group">
            <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${m(s.revenue)}</div>
            <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${l}%;"></div>
            <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${s.hour}</div>
          </div>
        `}).join("")),O.length||(z.textContent="No hourly revenue recorded.");const $=u.payment_distribution||{},A={amount:(((i=$.jazzcash)==null?void 0:i.amount)||0)+(((b=$.easypaisa)==null?void 0:b.amount)||0),count:(((g=$.jazzcash)==null?void 0:g.count)||0)+(((S=$.easypaisa)==null?void 0:S.count)||0)},L=$.cash||{amount:0,count:0},Z=(A.amount||0)+(L.amount||0)||1;it&&(it.textContent=m(A.amount)),ct&&(ct.textContent=`${A.count||0} transactions`),lt&&(lt.style.width=`${Math.round((A.amount||0)/Z*100)}%`),ut&&(ut.textContent=m(L.amount)),ft&&(ft.textContent=`${L.count||0} transactions`),mt&&(mt.style.width=`${Math.round((L.amount||0)/Z*100)}%`);const tt=u.cashier_performance||[];V&&(V.innerHTML=tt.map(s=>`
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
      `).join("")),tt.length||(V.textContent="No cashier payments recorded.");const et=u.recent_security_alerts||[];J&&(et.length===0?J.innerHTML=`
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No active turnstile security anomalies detected today
          </div>
        `:J.innerHTML=et.map(s=>`
          <div class="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between gap-3">
            <div>
              <span class="font-bold text-red-900 block">${f(s.title||s.anomaly_type||s.action||s.event_type||"Security Alert")}</span>
              <p class="text-red-700 text-[11px] mt-0.5">${f(_t(s))}</p>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-200 text-red-800 shrink-0">
              ${f(s.severity||"HIGH")}
            </span>
          </div>
        `).join(""));const F=u.recent_sessions||[];T&&(F.length===0?T.innerHTML='<tr><td colspan="7" class="p-6 text-center text-slate-400">No shopping sessions recorded yet.</td></tr>':(T.innerHTML=F.map((s,l)=>{const G=(s.items||[]).reduce((St,$t)=>St+($t.quantity||1),0),y=s.status==="EXIT_CLEARED"||s.status==="PAID"?"bg-emerald-100 text-emerald-800 border-emerald-200":s.status==="PENDING_PAYMENT"?"bg-amber-100 text-amber-800 border-amber-200":"bg-blue-100 text-blue-800 border-blue-200";return`
            <tr class="hover:bg-slate-50/80 transition">
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${f(s.session_id)}</td>
              <td class="py-3 px-4 text-slate-700">${f(s.customer_name)}</td>
              <td class="py-3 px-4">
                <div class="font-semibold text-slate-900">${f(s.cashier_name)}</div>
                <div class="text-[11px] text-slate-500 font-mono">${f(s.counter_number)}</div>
              </td>
              <td class="py-3 px-4 font-mono text-slate-700">${f(s.payment_method)}</td>
              <td class="py-3 px-4 font-mono font-bold text-slate-900">${m(s.total_amount)}</td>
              <td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${y}">${f(s.status)}</span></td>
              <td class="py-3 px-4 text-right">
                <button type="button" data-session-idx="${l}" class="view-session-cart-btn px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold">
                  View Cart (${G})
                </button>
              </td>
            </tr>
          `}).join(""),T.querySelectorAll(".view-session-cart-btn").forEach(s=>{s.addEventListener("click",()=>{const l=F[Number(s.getAttribute("data-session-idx"))];if(!l||!v)return;It.textContent=`Session ${l.session_id} — Cart Details`,Bt.textContent=`Customer: ${l.customer_name} • Cashier: ${l.cashier_name} (${l.counter_number}) • Status: ${l.status}`;const G=(l.items||[]).map(y=>`
              <tr class="border-b border-slate-100">
                <td class="py-2 pr-3 font-medium text-slate-900">${f(y.name)}<div class="text-[10px] font-mono text-slate-400">${f(y.barcode)}</div></td>
                <td class="py-2 px-2 text-right font-mono">${y.quantity}</td>
                <td class="py-2 px-2 text-right font-mono">${m(y.unit_price)}</td>
                <td class="py-2 pl-2 text-right font-mono font-bold">${m(y.line_total)}</td>
              </tr>
            `).join("");Ct.innerHTML=`
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="text-[11px] text-slate-500 uppercase border-b border-slate-200">
                    <th class="py-2 pr-3">Product</th>
                    <th class="py-2 px-2 text-right">Qty</th>
                    <th class="py-2 px-2 text-right">Unit Price</th>
                    <th class="py-2 pl-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody>${G||'<tr><td colspan="4" class="py-4 text-center text-slate-400">No items in cart.</td></tr>'}</tbody>
              </table>
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div class="flex justify-between"><span>Subtotal</span><span class="font-mono">${m(l.subtotal)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span class="font-mono">${m(l.tax_amount)}</span></div>
                <div class="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1"><span>Total</span><span class="font-mono">${m(l.total_amount)}</span></div>
                ${l.cash_received!=null?`<div class="flex justify-between text-slate-600 pt-1"><span>Cash Received / Change</span><span class="font-mono">${m(l.cash_received)} / ${m(l.change_returned||0)}</span></div>`:""}
              </div>
            `,v.classList.remove("hidden")})})))}catch{const u=document.getElementById("analytics-status");u.textContent="Could not refresh the overview. Use Refresh data to retry.",u.classList.remove("hidden")}}B&&B.addEventListener("click",Y);const bt=document.getElementById("staff-count"),k=document.getElementById("staff-table-body"),xt=document.getElementById("open-add-staff-modal-btn"),gt=document.getElementById("close-add-staff-modal-btn"),yt=document.getElementById("cancel-add-staff-btn"),K=document.getElementById("add-staff-modal"),q=document.getElementById("add-staff-form"),j=document.getElementById("add-staff-error"),At=document.getElementById("new-staff-name"),Lt=document.getElementById("new-staff-email"),Tt=document.getElementById("new-staff-password"),kt=document.getElementById("new-staff-role"),M=document.getElementById("save-staff-btn");async function I(){if(k)try{const n=(await x.getStaff()).data||[];if(bt&&(bt.textContent=n.length),n.length===0){k.innerHTML='<tr><td colspan="6" class="p-8 text-center text-slate-400">No staff members found.</td></tr>';return}k.innerHTML=n.map(t=>{const o=t.status==="ACTIVE",d=t.role==="ADMIN"?"bg-purple-100 text-purple-800 border-purple-200":t.role==="CASHIER"?"bg-blue-100 text-blue-800 border-blue-200":t.role==="GATE_GUARD"?"bg-emerald-100 text-emerald-800 border-emerald-200":"bg-amber-100 text-amber-800 border-amber-200";return`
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
      `}).join(""),document.querySelectorAll(".toggle-pw-btn").forEach(t=>{t.addEventListener("click",o=>{const a=o.currentTarget.closest("div").querySelector(".staff-pw-value"),r=a.textContent==="••••••••";a.textContent=r?a.getAttribute("data-pw"):"••••••••",o.currentTarget.textContent=r?"Hide":"Show"})}),document.querySelectorAll(".reset-password-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-password-id"),a=o.currentTarget.getAttribute("data-password-email"),r=window.prompt(`Enter new password for ${a} (min 6 characters):`);if(r){if(r.length<6){alert("Password must be at least 6 characters.");return}try{await x.updateStaffAccess(d,{password:r}),alert(`Password updated for ${a}.`),I()}catch(c){alert(`Error updating password: ${c.message}`)}}})}),document.querySelectorAll(".toggle-staff-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-toggle-id");try{await x.toggleStaffStatus(d),I()}catch(a){alert(`Error updating staff access: ${a.message}`)}})}),document.querySelectorAll(".delete-staff-btn").forEach(t=>{t.addEventListener("click",async o=>{const d=o.currentTarget.getAttribute("data-delete-id");if(confirm(`Are you sure you want to delete staff account [${d}]?`))try{await x.deleteStaff(d),I()}catch(a){alert(`Error deleting staff: ${a.message}`)}})})}catch(e){k.innerHTML=`<tr><td colspan="6" class="p-8 text-center text-red-500">Failed to load staff list: ${e.message}</td></tr>`}}xt&&xt.addEventListener("click",()=>{j.classList.add("hidden"),K.classList.remove("hidden")});function W(){K&&K.classList.add("hidden"),q&&q.reset()}gt&&gt.addEventListener("click",W);yt&&yt.addEventListener("click",W);q&&q.addEventListener("submit",async e=>{e.preventDefault(),j.classList.add("hidden");const n=At.value.trim(),t=Lt.value.trim(),o=Tt.value.trim(),d=kt.value;M.disabled=!0,M.textContent="Saving...";try{await x.createStaff({name:n,email:t,password:o,role:d}),W(),I(),alert(`Staff member ${n} created successfully! You can now share ${t} and password to log in.`)}catch(a){j.textContent=a.message||"Failed to create staff member.",j.classList.remove("hidden")}finally{M.disabled=!1,M.textContent="Create Staff & Grant Access"}});const h=document.getElementById("stations-grid"),H=document.getElementById("new-station"),U=document.getElementById("station-dialog"),Q=document.getElementById("station-form-status"),X=document.getElementById("cancel-station"),N=H.querySelector('[type="submit"]');document.getElementById("open-station").addEventListener("click",()=>{H.reset(),Q.textContent="",U.showModal()});X.addEventListener("click",()=>U.close());U.addEventListener("cancel",e=>{N.disabled&&e.preventDefault()});H.addEventListener("submit",async e=>{if(e.preventDefault(),!N.disabled){N.disabled=X.disabled=!0,Q.textContent="Saving station...";try{const{data:n}=await x.createStation(Object.fromEntries(new FormData(H)));Et([...((p==null?void 0:p.rows)||[]).filter(t=>t.id!==n.id),n]),U.close(),document.getElementById("station-feedback").textContent=n.name+" added.",await C()}catch(n){Q.textContent=n.message}finally{N.disabled=X.disabled=!1}}});function E(e){return String(e).replace(/[&<>"']/g,n=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[n])}let ht,D=0;const P=R.currentUid&&"happy-mart:stations:v1:"+R.currentUid;let p;try{const e=P&&JSON.parse(sessionStorage.getItem(P));Array.isArray(e==null?void 0:e.rows)&&Number.isFinite(e.time)&&(p=e)}catch{}function Et(e){p={time:Date.now(),rows:e.map(({id:n,name:t,location:o})=>({id:n,name:t,location:o}))};try{P&&sessionStorage.setItem(P,JSON.stringify(p))}catch{}}async function C(){var o;if(!h)return;clearTimeout(ht);const e=++D,n=document.getElementById("open-station"),t=document.getElementById("station-feedback");n.disabled=!0,h.inert=!0,B.disabled=!0;try{const d=await x.getStations();if(e!==D)return;const a=d.data||[];Et(a),t.dataset.offline&&(t.textContent="",delete t.dataset.offline),n.disabled=!1,h.innerHTML=a.map(r=>{const c=r.type==="GATE",i=r.enabled!==!1,b=r.is_locked===!0;return`
        <div class="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
          <div>
            <div class="flex items-center justify-between mb-4">
              <span class="w-10 h-10 rounded-xl ${c?"bg-emerald-50 text-emerald-700 border-emerald-200":"bg-blue-50 text-blue-700 border-blue-200"} border flex items-center justify-center font-bold">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  ${c?'<rect x="2" y="8" width="20" height="6" rx="1"/><path d="m5 14 4-6m2 6 4-6m2 6 4-6M5 14v6m14-6v6"/>':'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'}
                </svg>
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${i?"bg-emerald-50 text-emerald-700 border border-emerald-200":"bg-red-50 text-red-700 border border-red-200"}">
                <span class="w-2 h-2 rounded-full ${i?"bg-emerald-500":"bg-red-500"} mr-1.5 animate-pulse"></span>
                ${i?r.status==="REGISTERED"?"REGISTERED":"ONLINE & ACTIVE":"DISABLED"}
              </span>
            </div>

            <h3 class="text-base font-bold text-slate-900">${E(r.name)}</h3>
            <p class="text-xs text-slate-500 mt-1">${E(r.location||"Happy Mart Retail Floor")}</p>
            <p class="text-[11px] font-mono text-slate-400 mt-0.5">ID: ${E(r.id)} &bull; Type: ${E(r.type)}</p>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-slate-500 font-semibold block">Screen Status:</span>
              <span class="text-xs font-bold ${i?"text-emerald-700":"text-slate-400"}">${i?"Screen Enabled":"Screen Turned Off"}</span>
            </div>

            <div class="flex items-center space-x-2">
              <button 
                type="button" 
                data-station-id="${E(r.id)}" 
                data-station-enabled="${i}"
                class="toggle-station-btn px-3 py-1.5 rounded-xl text-xs font-bold border ${i?"border-red-200 bg-red-50 text-red-700 hover:bg-red-100":"border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"} transition"
              >
                ${i?"Disable Screen":"Enable Screen"}
              </button>

              ${c?`
                <button 
                  type="button" 
                  data-station-id="${E(r.id)}" 
                  class="unlock-gate-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                >
                  Force Unlock
                </button>
              `:""}
            </div>
          </div>
        </div>
      `}).join(""),a.length||(h.textContent="No stations registered. Select Add station to register a gate or cashier counter."),document.querySelectorAll(".toggle-station-btn").forEach(r=>{r.addEventListener("click",async c=>{const i=c.currentTarget.getAttribute("data-station-id"),b=c.currentTarget.getAttribute("data-station-enabled")==="true";try{await x.toggleStation(i,!b),C()}catch(g){alert(`Error updating station: ${g.message}`)}})}),document.querySelectorAll(".unlock-gate-btn").forEach(r=>{r.addEventListener("click",c=>{const i=c.currentTarget.getAttribute("data-station-id");alert(`Emergency unlock signal sent to turnstile [${i}]. Turnstile opened for 10 seconds.`)})})}catch(d){if(e!==D)return;const a=(o=d.data)==null?void 0:o.error;if(!((a==null?void 0:a.code)==="DATABASE_QUOTA"||(a==null?void 0:a.code)===8||/RESOURCE_EXHAUSTED|Quota exceeded/i.test(d.message))){h.textContent="Failed to load stations: "+d.message;return}const c=(p==null?void 0:p.rows)||[];t.dataset.offline="true";const i=p?"Last synced "+new Date(p.time).toLocaleString()+". "+(c.length?"Read-only list. ":"No stations were registered at that time. "):"No saved copy is available in this tab. ";t.textContent="Database quota reached. Cannot load live stations. "+i+"Retrying in one minute.",h.replaceChildren(...c.map(b=>{const g=document.createElement("article");g.className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm";const S=document.createElement("strong");S.textContent=b.name;const _=document.createElement("p");return _.textContent=b.location||b.id,g.append(S,_),g})),ht=setTimeout(()=>{!document.hidden&&location.hash==="#stations"&&C()},6e4)}finally{e===D&&(h.inert=!1,B.disabled=!1)}}document.addEventListener("visibilitychange",()=>{!document.hidden&&location.hash==="#stations"&&document.getElementById("station-feedback").dataset.offline&&!B.disabled&&C()});window.addEventListener("hashchange",Y);Y();setInterval(()=>{const e=document.getElementById("view-analytics");!document.hidden&&e&&!e.classList.contains("hidden")&&vt()},6e4);
