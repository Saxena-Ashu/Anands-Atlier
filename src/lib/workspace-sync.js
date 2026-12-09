// Stream updates immediately; short authenticated reads also recover buffered proxies.
export function syncWorkspace({load,onData,onConnection,createSource=()=>new EventSource('/api/events'),schedule=setTimeout,cancel=clearTimeout}){
 let closed=false,source,timer,loading=false,version=0;
 const receive=data=>{if(!closed){onData(data);onConnection(true)}};
 async function poll(){
  if(closed||loading)return;
  loading=true;const before=version;
  try{const data=await load();if(before===version)receive(data)}catch{if(!closed)onConnection(false)}
  finally{loading=false;if(!closed)timer=schedule(poll,3000)}
 }
 function fallback(){if(closed)return;source?.close();source=null;cancel(timer);void poll()}
 try{source=createSource();source.onmessage=event=>{if(closed)return;try{const data=JSON.parse(event.data);version++;receive(data)}catch{fallback()}};source.onerror=fallback}catch{source=null}
 void poll();
 return()=>{closed=true;cancel(timer);source?.close()};
}
