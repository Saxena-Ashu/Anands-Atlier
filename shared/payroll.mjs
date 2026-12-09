export const payrollToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
export function validPayrollDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value}
export function salaryCalculation(employee,attendance,period,today=payrollToday()){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period||'')||period<'2000-01'||period>'2100-12')throw Object.assign(Error('Choose a valid salary month'),{status:400});
 const [year,month]=period.split('-').map(Number),daysInMonth=new Date(Date.UTC(year,month,0)).getUTCDate(),start=period+'-01',end=period+'-'+String(daysInMonth).padStart(2,'0'),through=today<end?today:end;
 const plans=[...(employee.salaryHistory||[])].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
 const counts={present:0,halfDay:0,paidLeave:0,absent:0,unpaidLeave:0,weeklyOff:0,holiday:0,unmarked:0};const days=[],segments=new Map();
 const records=new Map(attendance.filter(r=>r.employee===employee.id).map(r=>[r.date,r.status]));
 let rawCents=0;
 for(let day=1;day<=daysInMonth;day++){
  const date=period+'-'+String(day).padStart(2,'0');if(date>through)continue;
  const plan=plans.filter(p=>p.effectiveFrom<=date).at(-1);if(!plan||plan.monthlySalary<=0)continue;
  const status=records.get(date)||'Unmarked',units=['Present','Paid leave','Weekly off','Holiday'].includes(status)?1:status==='Half day'?.5:0;
  const key={Present:'present','Half day':'halfDay','Paid leave':'paidLeave',Absent:'absent','Unpaid leave':'unpaidLeave','Weekly off':'weeklyOff',Holiday:'holiday'}[status]||'unmarked';counts[key]++;
  const amount=plan.monthlySalary*100*units/daysInMonth;rawCents+=amount;
  const segmentKey=plan.id||plan.effectiveFrom;const segment=segments.get(segmentKey)||{effectiveFrom:plan.effectiveFrom,monthlySalary:plan.monthlySalary,basis:plan.basis,eligibleDays:0,payableUnits:0,unmarked:0};
  segment.eligibleDays++;segment.payableUnits+=units;if(status==='Unmarked')segment.unmarked++;segments.set(segmentKey,segment);
  days.push({date,status,monthlySalary:plan.monthlySalary,basis:plan.basis,units,_rawCents:amount,_segment:segmentKey,earned:Math.floor(amount)/100});
 }
 const totalCents=Math.round(rawCents),allocated=days.map(d=>Math.floor(d._rawCents)),remaining=totalCents-allocated.reduce((n,v)=>n+v,0);
 const ranks=days.map((d,index)=>({index,fraction:d._rawCents-allocated[index]})).sort((a,b)=>b.fraction-a.fraction||a.index-b.index);
 for(let i=0;i<remaining;i++)allocated[ranks[i].index]++;
 days.forEach((d,index)=>{d.earned=allocated[index]/100});
 const lines=[...segments.entries()].map(([key,s])=>({...s,amount:days.filter(d=>d._segment===key).reduce((n,d)=>n+Math.round(d.earned*100),0)/100,formula:s.monthlySalary+' / '+daysInMonth+' calendar days × '+s.payableUnits+' paid day units'}));
 for(const day of days){delete day._rawCents;delete day._segment}
 const amount=Math.round(rawCents)/100,unmarked=lines.reduce((n,s)=>n+s.unmarked,0),closed=end<today;
 return {employee:employee.id,period,start,end,through,daysInMonth,eligibleDays:days.length,payableUnits:days.reduce((n,d)=>n+d.units,0),counts,segments:lines,days,amount,closed,unmarked,canPost:closed&&days.length>0&&unmarked===0};
}
export function ledgerStatement(rows,from='',to='9999-12-31'){
 const sorted=[...rows].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));
 const day=r=>r.date||new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date(r.at));
 let balance=0,opening=0;const entries=[];
 for(const row of sorted){const date=day(row);if(date>to)continue;const signed=Math.round(row.amount*100)*(row.type==='due'?1:-1);balance+=signed;if(date<from){opening=balance;continue}entries.push({...row,date,balance:balance/100})}
 return {opening:opening/100,closing:balance/100,credit:entries.filter(r=>r.type==='due').reduce((n,r)=>n+Math.round(r.amount*100),0)/100,debit:entries.filter(r=>r.type==='payment').reduce((n,r)=>n+Math.round(r.amount*100),0)/100,entries};
}
export function ledgerAllocations(rows){
 const dues=rows.filter(r=>r.type==='due').sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id)).map(r=>({...r,remaining:Math.round(r.amount*100),receipts:[]}));
 const payments=rows.filter(r=>r.type==='payment').sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.id.localeCompare(b.id));let advance=0;
 for(const p of payments){let left=Math.round(p.amount*100);const targets=p.against?dues.filter(d=>d.id===p.against):dues.filter(d=>d.source!=='work');
  for(const d of targets){const used=Math.min(left,d.remaining);if(!used)continue;d.remaining-=used;left-=used;d.receipts.push({id:p.id,date:p.date||p.at,amount:used/100,method:p.method,note:p.note,voucherNo:p.voucherNo});if(!left)break}advance+=left;
 }
 return {dues:dues.map(d=>({...d,remaining:d.remaining/100,paid:Math.round((d.amount-d.remaining/100)*100)/100})),advance:advance/100};
}

export function salaryLedgerPosition(rows,calculation,postedId){
 const account=rows.filter(r=>r.employee===calculation.employee),id=postedId||'salary-preview:'+calculation.employee+':'+calculation.period;
 const all=account.some(r=>r.id===id)?account:[...account,{id,employee:calculation.employee,type:'due',source:'employee',kind:'salary',amount:calculation.amount,at:calculation.end+'T23:59:00+05:30',note:'Salary '+calculation.period}];
 return ledgerAllocations(all).dues.find(d=>d.id===id);
}
