// A hosting proxy may close long-running event streams. Fall back to ordinary
// authenticated reads for the rest of this session instead of reconnecting forever.
export function syncWorkspace({load,onData,onConnection,createSource=()=>new EventSource('/api/events'),schedule=setTimeout,cancel=clearTimeout}){
 let closed=false,polling=false,source,timer;
 const receive=data=>{if(!closed){onData(data);onConnection(true)}};
 async function poll(){
  try{receive(await load())}catch{if(!closed)onConnection(false)}
  if(!closed)timer=schedule(poll,5000);
 }
 function fallback(){
  if(closed||polling)return;
  polling=true;cancel(timer);source?.close();onConnection(false);void poll();
 }
 try{
  source=createSource();
  timer=schedule(fallback,10000);
  source.onmessage=event=>{
   if(closed||polling)return;
   try{const data=JSON.parse(event.data);cancel(timer);receive(data)}catch{fallback()}
  };
  source.onerror=fallback;
 }catch{fallback()}
 return()=>{closed=true;cancel(timer);source?.close()};
}
