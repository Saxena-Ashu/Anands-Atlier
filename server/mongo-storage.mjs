import {MongoClient, GridFSBucket} from 'mongodb';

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
  if(!uri||uri.includes('<db_password>')||uri.includes('\\<'))throw Error('Set MONGODB_URI to the complete MongoDB connection string, including its password.');
  const client=options.client||new MongoClient(uri,{serverSelectionTimeoutMS:15000,maxPoolSize:10,appName:'AnandsAtelier'});
  try{await client.connect()}catch{await client.close();throw Error('MongoDB connection failed. Check MONGODB_URI and Atlas network access. No local database was used.');}
  const database=client.db(databaseName),meta=database.collection('atelier_metadata');
  await meta.updateOne({_id:'workspace'},{$setOnInsert:{version:0,fields:{}}},{upsert:true});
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
  }catch(error){await client.close();throw error}finally{await session.endSession()}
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
