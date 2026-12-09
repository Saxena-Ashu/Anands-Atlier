export const measurementPresets={shirts:['Length','Shoulders','Chest','Waist','Hip','Sleeve Length','Bisap','Fourarm','Neck'],pants:['Length','Waist','Hip','Thai','Knee','Bottom','Half U','Full Body','Knee length'],other:[]};
export const extraMeasurements=['Half Front','Half Back','Cross Back','Cross Front','Full Front','Full Back','Arm Hole'];
export const measurementCategory=description=>/pant|trouser|pyjama/i.test(description||'')?'pants':/shirt|coat|jacket/i.test(description||'')?'shirts':'other';
export const measurementUnits={in:{label:'Inches',symbol:'in',mm:25.4},cm:{label:'Centimetres',symbol:'cm',mm:10},mm:{label:'Millimetres',symbol:'mm',mm:1},ft:{label:'Feet',symbol:'ft',mm:304.8}};
export const measurementFields=['Chest','Waist','Hip','Shoulder','Sleeve','Length','Neck','Bicep','Wrist','Armhole','Across back','Front length','Back length','Bust','Under bust','Blouse length','Waist to hip','Inseam','Outseam','Thigh','Knee','Ankle'];
export function convertMeasurements(values,from,to){if(!measurementUnits[from]||!measurementUnits[to])throw Error('Unsupported measurement unit');return Object.fromEntries(Object.entries(values).map(([key,value])=>[key,value===''?'':Math.round(Number(value)*measurementUnits[from].mm/measurementUnits[to].mm*1000000)/1000000]))}
export function validateMeasurements(values={},unit='in'){
 if(!measurementUnits[unit])throw Object.assign(Error('Choose inches, centimetres, millimetres or feet'),{status:400});
 if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length>40)throw Object.assign(Error('Enter up to 40 measurement fields'),{status:400});
 const entries=[];const seen=new Set();
 for(const [raw,value]of Object.entries(values)){
  const key=raw.trim(),normal=key.toLowerCase();
  if(!key||key.length>50||['__proto__','prototype','constructor'].includes(normal)||seen.has(normal))throw Object.assign(Error('Measurement names must be unique and at most 50 characters'),{status:400});
  seen.add(normal);if(value===''||value==null)continue;
  const amount=Number(value);if(!['number','string'].includes(typeof value)||!Number.isFinite(amount)||amount<0||amount*measurementUnits[unit].mm>10000)throw Object.assign(Error('Enter valid non-negative measurements below 10 metres'),{status:400});
  entries.push([key,amount]);
 }
 return {measurements:Object.fromEntries(entries),measurementUnit:unit};
}
