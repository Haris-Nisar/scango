import{S as _,a as b,M as B}from"./api-Devdvohu.js";/* empty css               */_.setCredentials(b.STORE_MANAGER,"staff_mgr_01");const C=document.getElementById("m-active-shoppers"),E=document.getElementById("m-completed-sessions"),I=document.getElementById("m-settled-revenue"),M=document.getElementById("m-security-alerts"),$=document.getElementById("hourly-bars-container"),T=document.getElementById("m-digital-total"),S=document.getElementById("m-digital-bar"),w=document.getElementById("m-digital-txns"),k=document.getElementById("m-cash-total"),D=document.getElementById("m-cash-bar"),R=document.getElementById("m-cash-txns"),j=document.getElementById("cashier-roster-container"),v=document.getElementById("security-alerts-container"),A=document.getElementById("refresh-mgr-btn");function s(n){return`PKR ${Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}`}async function r(){var n,l,i,d,c,m;try{const e=(await B.getMetrics("STORE-ISB-01")).data;C.textContent=((n=e.summary)==null?void 0:n.active_shoppers)??14,E.textContent=((l=e.summary)==null?void 0:l.completed_sessions)??48,I.textContent=s(((i=e.summary)==null?void 0:i.total_revenue_settled)??128450),M.textContent=((d=e.summary)==null?void 0:d.security_incidents)??0;const p=e.hourly_revenue_curve||[{hour:"10:00",revenue:12400,shoppers:18},{hour:"12:00",revenue:24800,shoppers:34},{hour:"14:00",revenue:18900,shoppers:26},{hour:"16:00",revenue:31200,shoppers:42},{hour:"18:00",revenue:48900,shoppers:58},{hour:"20:00",revenue:64200,shoppers:72},{hour:"22:00",revenue:29500,shoppers:38}],f=Math.max(...p.map(t=>t.revenue),1);$.innerHTML=p.map(t=>{const y=Math.max(12,Math.round(t.revenue/f*100));return`
        <div class="flex-1 flex flex-col items-center justify-end h-full group">
          <div class="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition mb-1 font-semibold">${s(t.revenue)}</div>
          <div class="w-full bg-blue-100 group-hover:bg-blue-600 rounded-t-lg transition-all duration-300" style="height: ${y}%;"></div>
          <div class="text-[11px] font-mono text-slate-500 mt-2 font-medium">${t.hour}</div>
        </div>
      `}).join("");const o=((c=e.payment_distribution)==null?void 0:c.jazzcash)||{count:32,total_settled:84500},a=((m=e.payment_distribution)==null?void 0:m.cash)||{count:16,total_settled:43950},h=(o.total_settled||0)+(a.total_settled||0)||1;T.textContent=s(o.total_settled),w.textContent=`${o.count||0} transactions (Instant IPN)`,S.style.width=`${Math.round(o.total_settled/h*100)}%`,k.textContent=s(a.total_settled),R.textContent=`${a.count||0} transactions (Cash OTP verified)`,D.style.width=`${Math.round(a.total_settled/h*100)}%`;const g=e.cashier_performance||[{cashier_uid:"staff_cashier_01",name:"Cashier Desk #01",transactions_count:14,total_cash_collected:38500},{cashier_uid:"staff_cashier_02",name:"Cashier Desk #02",transactions_count:8,total_cash_collected:19800}];j.innerHTML=g.map(t=>`
      <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 border border-blue-200 flex items-center justify-center font-bold">
            ${t.name.split("#")[1]||"01"}
          </div>
          <div>
            <h4 class="font-bold text-slate-900">${t.name||t.cashier_uid}</h4>
            <p class="text-slate-500 font-mono text-[11px]">${t.transactions_count} cash settlements completed</p>
          </div>
        </div>
        <div class="text-right">
          <span class="font-mono text-emerald-700 font-bold block text-sm">${s(t.total_cash_collected)}</span>
          <span class="text-[10px] text-slate-400 font-medium">Total Tender</span>
        </div>
      </div>
    `).join("");const x=e.recent_security_alerts||[];x.length>0?v.innerHTML=x.map(t=>`
        <div class="p-3 rounded-xl bg-red-50 border border-red-200 text-xs flex items-center justify-between">
          <div>
            <div class="flex items-center space-x-2">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-100 text-red-800 border border-red-200">${t.anomaly_type||"ALERT"}</span>
              <span class="font-mono font-bold text-slate-900">${t.session_id}</span>
            </div>
            <p class="text-slate-600 text-[11px] mt-1">${t.description||"Unpaid exit attempt / Replay detected"}</p>
          </div>
          <span class="text-[10px] text-slate-500 font-mono font-medium">${new Date(t.detected_at||Date.now()).toLocaleTimeString()}</span>
        </div>
      `).join(""):v.innerHTML=`
        <div class="p-6 text-center text-slate-400 text-xs">
          <svg class="w-8 h-8 mx-auto text-emerald-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <p class="text-slate-700 font-semibold">Store Security Normal</p>
          <p class="text-slate-400 text-[11px] mt-0.5">Zero unhandled replay attacks or theft flags detected today.</p>
        </div>
      `}catch(u){console.warn("Using baseline telemetry values:",u)}}A.addEventListener("click",r);r();setInterval(r,15e3);
