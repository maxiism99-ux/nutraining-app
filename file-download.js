// Desktop writes through its authenticated local service; the website downloads normally.
export async function saveFile(blob,filename,patient=null){
 if(window.nuTrainingDesktop){
  const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('No se pudo preparar el archivo.'));reader.readAsDataURL(blob);});
  const response=await fetch('/api/desktop/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename,patientId:patient?.id||null,base64})}),data=await response.json();
  if(!response.ok)throw new Error(data.error||'No se pudo guardar el archivo.');return data;
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return {downloaded:true};
}
