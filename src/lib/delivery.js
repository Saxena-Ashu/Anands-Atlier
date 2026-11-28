export function deliveryUrgency(due,completed=false,now=new Date()){
  if(completed||!/^\d{4}-\d{2}-\d{2}/.test(due||''))return null;
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const days=Math.round((Date.parse(due.slice(0,10)+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
  if(!Number.isFinite(days))return null;
  return days<0?{tone:'urgent',label:`Overdue by ${-days} day${days===-1?'':'s'}`} :days<=3?{tone:'urgent',label:days===0?'Due today':`Due in ${days} day${days===1?'':'s'}`}:days<=6?{tone:'soon',label:`Due in ${days} days`}:null;
}
