export function allowedRequestOrigin(origin,{production=false,publicUrl='',host=''}){
  if(!origin)return true;
  if(publicUrl&&origin===publicUrl)return true;
  if(production)return false;
  // Vite forwards to port 3001 while preserving the browser's port 5173 origin.
  return origin===`http://${host}`||['http://localhost:5173','http://127.0.0.1:5173'].includes(origin);
}
