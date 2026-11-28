function garmentType(description=''){
 const name=description.toLowerCase();
 if(/kurta|kurti|kameez|sherwani|कुर्ता/.test(name))return /pajama|pyjama|payjama|salwar|पजामा/.test(name)?'kurta-set':'kurta';
 if(/lehenga|ghagra|लहंगा/.test(name))return 'lehenga';
 if(/saree|sari|साड़ी/.test(name))return 'saree';
 if(/blouse|choli|ब्लाउज/.test(name))return 'blouse';
 if(/suit|blazer|jacket|coat/.test(name))return 'suit';
 if(/trouser|pants?|jeans|chinos|pajama|pyjama|salwar|पैंट/.test(name))return 'trousers';
 if(/shirt|शर्ट/.test(name))return 'shirt';
 if(/dress|gown|frock|anarkali/.test(name))return 'dress';
 if(/skirt/.test(name))return 'skirt';
 return 'garment';
}
function Trousers(){return <><path d="M112 49h56l8 108h-25l-11-67-11 67h-25z" fill="#fffdf5"/><path d="M113 57h54M140 58v32m-19-31-6 21m44-21 6 21M108 149h22m20 0h22" stroke="#c0b283"/></>}
function Kurta(){return <><path d="m119 45-27 18-13 49 17 6 14-38-7 77h74l-7-77 14 38 17-6-13-49-27-18q-20 15-42 0z" fill="#fffdf5"/><path d="m132 47 8 10 9-10M140 57v32M113 151h54M110 123l-7 27m67-27 7 27" stroke="#c0b283"/><circle cx="140" cy="66" r="1"/><circle cx="140" cy="76" r="1"/><circle cx="140" cy="86" r="1"/></>}
function Shirt({blouse=false}){return <><path d={blouse?'m118 57-27 17 13 27 15-8-4 32h50l-4-32 15 8 13-27-27-17q-22 18-44 0z':'m118 47-28 18-12 42 20 7 13-28-5 68 34 6 34-6-5-68 13 28 20-7-12-42-28-18z'} fill="#fffdf5"/><path d={blouse?'M118 57q22 38 44 0M117 118h46':'m118 47 15 22 7-11 7 11 15-22M140 58v98M152 81h13v14h-13z'} stroke="#c0b283"/>{!blouse&&<><circle cx="140" cy="82" r="1"/><circle cx="140" cy="101" r="1"/><circle cx="140" cy="120" r="1"/></>}</>}
export default function GarmentIllustration({description,status}){
 const type=garmentType(description),delivered=status==='Delivered';
 return <svg className="journey-single-art" data-garment={type} viewBox="0 0 280 190" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={`${description||'Outfit'} illustration`}><circle cx="140" cy="92" r="72" fill="#eee9d7" stroke="none"/><circle cx="140" cy="92" r="62" stroke="#d3c9a4" strokeDasharray="2 7"/><ellipse cx="140" cy="171" rx="65" ry="5" fill="#dfd6b9" stroke="none"/><g className="journey-art-floating">
 {type==='kurta-set'?<><g transform="translate(57 25) scale(.82)"><Trousers/></g><g transform="translate(-26 0) scale(.96)"><Kurta/></g></>:type==='kurta'?<Kurta/>:type==='trousers'?<Trousers/>:type==='shirt'?<Shirt/>:type==='blouse'?<Shirt blouse/>:type==='suit'?<><path d="m119 45-26 17-13 90h30l3-56-3 62h28l3-9 4 9h28l-3-62 3 56h28l-14-90-27-17-20 8z" fill="#fffdf5"/><path d="m119 45 21 68 20-68M119 45l-8 27 14 9-8 8 23 24 24-24-9-8 14-9-9-27M140 114v35m-22-22h13m23 0h13M134 55l6 7 6-7-6 28z" stroke="#c0b283"/></>:type==='dress'||type==='lehenga'?<><path d={type==='lehenga'?'m121 44-20 14 9 25 12-7-3 22h42l-3-22 12 7 9-25-20-14q-19 14-38 0z':'m121 44-20 14 9 25 12-7-3 25-28 57q49 17 98 0l-28-57-3-25 12 7 9-25-20-14q-19 14-38 0z'} fill="#fffdf5"/>{type==='lehenga'&&<path d="m119 105-31 55q52 17 104 0l-31-55z" fill="#fffdf5"/>}<path d="M120 100h40M140 107v48m-14-48-12 48m40-48 12 48M101 157q39 10 78 0" stroke="#c0b283"/></>:type==='saree'?<><path d="m120 45-18 14 9 24 10-8-6 23-20 64q45 10 91 0l-19-63-8-54q-20 13-39 0z" fill="#fffdf5"/><path d="m159 45-45 59 4 57m43-110-37 58 5 55m30-100 17 92m-42-38 5 46m8-60 7 59m-45-9q35 7 66 0" stroke="#c0b283"/></>:type==='skirt'?<><path d="M119 57h42l32 100q-53 18-106 0z" fill="#fffdf5"/><path d="M117 65h46m-34 4-18 85m29-85v91m12-91 18 85m-72-1q42 12 84 0" stroke="#c0b283"/></>:<><path d="M140 38V27q0-11 9-11t9 10M140 38l-37 22h74z"/><path d="m120 57-30 18 14 27 16-8-12 61h64l-12-61 16 8 14-27-30-18q-20 18-40 0z" fill="#fffdf5"/><path d="M120 57q20 31 40 0M118 111h44M140 79v65" stroke="#c0b283"/></>}
 </g><path className="journey-art-spark" d="M47 66v12m-6-6h12M226 117v12m-6-6h12M216 42v16m-8-8h16" stroke="#b7a978"/>
 {['Cutting','In stitching','Ready for delivery','Delivered'].includes(status)&&<g transform="translate(207 143)"><circle r="20" fill={delivered?'#8b8250':'#fffdf5'} stroke="#d5c9a4"/>{delivered?<path d="m-9 0 6 7 13-15" stroke="#fffdf5"/>:status==='Cutting'?<g className="journey-art-cut"><circle cx="-7" cy="6" r="4"/><circle cx="-7" cy="-6" r="4"/><path d="m-4 3 14-12M-4-3 10 9"/></g>:status==='In stitching'?<><path className="journey-art-needle" d="m-5 7 9-16 3 2-9 16z"/><path d="M-10 10q5 7 14 0" strokeDasharray="2 3"/></>:<path d="m-10-5 10-5 10 5v13l-10 4-10-4zm0 0 10 5 10-5M0 0v12"/>}</g>}
 </svg>;
}
