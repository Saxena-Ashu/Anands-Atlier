import {MongoClient, GridFSBucket} from 'mongodb';

export function mongoConnectionError(error){
  const causes=[],seen=new Set();
  function visit(value,depth=0){
    if(!value||typeof value!=='object'||seen.has(value)||depth>5)return;
    seen.add(value);causes.push(value);
    visit(value.cause,depth+1);visit(value.reason,depth+1);
    if(value.servers instanceof Map)for(const server of value.servers.values())visit(server.error,depth+1);
  }
  visit(error);
  const matches=(codes,pattern)=>causes.some(cause=>codes.includes(cause.code)||pattern.test(String(cause.name||'')+' '+String(cause.codeName||'')+' '+String(cause.message||'')));
  let category='CONNECTION_FAILED',hint='Check the Atlas cluster is running and the connection string points to that cluster.';
  if(matches([18],/authenticationfailed|authentication failed|bad auth|unable to authenticate/i)){
    category='AUTHENTICATION_FAILED';hint='Atlas rejected the database username/password. Verify the database user, URL-encode the password, and use the authSource supplied by Atlas.';
  }else if(matches([13],/unauthorized|not authorized/i)){
    category='DATABASE_PERMISSION_DENIED';hint='The database user needs read/write access to MONGODB_DB in this Atlas project.';
  }else if(matches([],/MongoParseError|MongoInvalidArgumentError|invalid connection string|invalid scheme|URI malformed/i)){
    category='INVALID_URI';hint='MONGODB_URI must be a complete mongodb+srv:// connection string, without quotes or placeholders, with its password URL-encoded.';
  }else if(matches(['ENOTFOUND','ENODATA','EAI_AGAIN','ESERVFAIL','EREFUSED'],/querySrv|queryTxt|getaddrinfo|DNS/i)){
    category='DNS_LOOKUP_FAILED';hint='The cluster hostname could not be resolved. Copy a fresh Drivers connection string from the correct Atlas cluster and check the cluster is active.';
  }else if(matches(['CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','ERR_TLS_CERT_ALTNAME_INVALID'],/TLS|SSL|certificate/i)){
    category='TLS_CONNECTION_FAILED';hint='The secure connection to Atlas failed. Check the cluster hostname and network path; certificate validation remains enabled.';
  }else if(matches(['ETIMEDOUT','ECONNREFUSED','ECONNRESET','ENETUNREACH','EHOSTUNREACH'],/MongoServerSelectionError|MongoNetworkError|timed out|connection refused/i)){
    category='NETWORK_UNREACHABLE';hint='No Atlas server could be reached. Check this cluster project allows every Render outbound IP range and the cluster is active.';
  }
  // Never expose the driver error, URI, username, password, or nested causes.
  return Object.assign(Error(`MongoDB connection failed [${category}]. ${hint} No local database was used.`),{code:category});
}

// Existing workflows use an in-memory workspace. Persist changed records in one
// Atlas transaction so a payment and its invoice cannot be committed separately.
export function workspaceDocuments(state){
  const result=new Map();
  for(const [name,value] of Object.entries(state)){
    if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name))throw Error('Invalid database collection name');
    const documents=new Map();
    if(Array.isArray(value))value.forEach((record,index)=>{
      const id=record?.id?'id:'+record.id:'index:'+index;
      if(documents.has(id))throw Error('Duplicate record ID in '+name);
      documents.set(id,{_id:id,position:index,value:record});
    });
    else documents.set('value',{_id:'value',value});
    result.set(name,{array:Array.isArray(value),documents});
  }
  return result;
}

export function workspaceChanges(previous,next){
  const changes=[];
  for(const name of new Set([...previous.keys(),...next.keys()])){
    const before=previous.get(name)?.documents||new Map(),after=next.get(name)?.documents||new Map(),operations=[];
    for(const [id,document] of after)if(JSON.stringify(before.get(id))!==JSON.stringify(document))operations.push({replaceOne:{filter:{_id:id},replacement:document,upsert:true}});
    for(const id of before.keys())if(!after.has(id))operations.push({deleteOne:{filter:{_id:id}}});
    if(operations.length)changes.push({name,operations});
  }
  return changes;
}

export async function connectMongoStorage(uri,databaseName='anands_atelier',options={}){
  if(typeof uri!=='string'||!uri.trim()||/[<>\s"']/.test(uri)||uri!==uri.trim())throw mongoConnectionError({name:'MongoParseError'});
  let client;
  try{
    client=options.client||new MongoClient(uri,{serverSelectionTimeoutMS:15000,maxPoolSize:10,appName:'AnandsAtelier'});
    await client.connect();
  }catch(error){try{await client?.close()}catch{/* Retain the original diagnostic. */}throw mongoConnectionError(error)}
  const database=client.db(databaseName),meta=database.collection('atelier_metadata');
  try{await meta.updateOne({_id:'workspace'},{$setOnInsert:{version:0,fields:{}}},{upsert:true})}catch(error){await client.close();throw mongoConnectionError(error)}
  let version,previous;
  const state={},session=client.startSession();
  try{
    await session.withTransaction(async()=>{
      const manifest=await meta.findOne({_id:'workspace'},{session});version=manifest.version;
      for(const [name,array] of Object.entries(manifest.fields)){
        if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name))throw Error('Invalid database collection name');
        const records=await database.collection('atelier_'+name).find({},{session}).sort({position:1}).toArray();
        state[name]=array?records.map(record=>record.value):records[0]?.value;
      }
    },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
    previous=workspaceDocuments(state);
  }catch(error){await client.close();throw mongoConnectionError(error)}finally{await session.endSession()}
  const bucket=new GridFSBucket(database,{bucketName:'atelier_backups'});
  return {
    state,
    async write(snapshot){
      const next=workspaceDocuments(snapshot),changes=workspaceChanges(previous,next);
      if(!changes.length&&JSON.stringify([...previous.keys()])===JSON.stringify([...next.keys()]))return;
      const transaction=client.startSession();
      try{
        await transaction.withTransaction(async()=>{
          const updated=await meta.updateOne({_id:'workspace',version},{$set:{fields:Object.fromEntries([...next].map(([name,value])=>[name,value.array]))},$inc:{version:1}},{session:transaction});
          if(updated.modifiedCount!==1)throw Error('The database was changed by another server. Run only one backend instance and restart it.');
          for(const {name,operations} of changes)await database.collection('atelier_'+name).bulkWrite(operations,{session:transaction});
        },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
        previous=next;version++;
      }finally{await transaction.endSession()}
    },
    backups:{
      async list(){return (await bucket.find({}).sort({uploadDate:-1}).toArray()).map(file=>({id:file.filename,bytes:file.length,created:file.uploadDate.toISOString()}))},
      async create(id,snapshot){await new Promise((resolve,reject)=>{const stream=bucket.openUploadStream(id,{metadata:{type:'workspace-json'}});stream.on('error',reject).on('finish',resolve);stream.end(JSON.stringify(snapshot,null,2))})},
      async read(id){const file=await database.collection('atelier_backups.files').findOne({filename:id});if(!file)throw Error('Backup not found');const chunks=[];for await(const chunk of bucket.openDownloadStream(file._id))chunks.push(chunk);return JSON.parse(Buffer.concat(chunks).toString('utf8'))},
      async delete(id){const file=await database.collection('atelier_backups.files').findOne({filename:id});if(!file)throw Error('Backup not found');await bucket.delete(file._id)}
    },
    close:()=>client.close()
  };
}
