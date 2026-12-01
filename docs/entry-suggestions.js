/* One lazy, revision-cached catalog read for all normal work forms. No calls per keystroke. */
window.SungrowEntrySuggestions=(()=>{
  let data={issues:SungrowIssueCatalog.names([]),parts:[]},loading=null;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const savedParts=new WeakMap();
  const normalizePartNumber=value=>String(value??'').trim().replace(/[a-z]/g,c=>c.toUpperCase());
  const validPartNumber=value=>/^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{8}$/.test(value);
  const partNumberError='Part Number phải có đúng 8 ký tự, gồm chữ cái A–Z và chữ số 0–9. Ví dụ BP004545.';

  function validatePartNumber(form,input){
    const row=input.closest('.repeat-row');
    const value=input.value.trim();
    if(row.dataset.partUsageId&&value===savedParts.get(form)?.get(row.dataset.partUsageId)) return true;
    if(!value&&!row.children[1].value.trim()) return true;
    const normalized=normalizePartNumber(value);
    if(!validPartNumber(normalized)) return false;
    input.value=normalized;
    const part=data.parts.find(p=>p.partNumber===normalized);
    if(part&&!row.children[1].value.trim()) row.children[1].value=part.name;
    return true;
  }

  function validateParts(form){
    for(const input of form.querySelectorAll('.parts [data-part-number]')){
      if(input.readOnly||input.disabled||validatePartNumber(form,input)) continue;
      input.setCustomValidity(partNumberError);
      input.reportValidity();
      input.setCustomValidity('');
      return false;
    }
    return true;
  }

  function render(){
    for(const [id,items] of [['entry-issue-options',data.issues.map(name=>({value:name,label:''}))],['entry-part-options',data.parts.map(p=>({value:p.partNumber,label:p.name}))]]){
      let list=document.getElementById(id);if(!list){list=document.createElement('datalist');list.id=id;document.body.append(list);}list.innerHTML=items.map(x=>'<option value="'+esc(x.value)+'">'+esc(x.label)+'</option>').join('');
    }
  }
  function merge(incoming){data.issues=SungrowIssueCatalog.names(data.issues.concat(incoming.issues||[]));const parts=new Map(data.parts.map(p=>[p.partNumber.toUpperCase(),p]));for(const p of incoming.parts||[]){const pn=normalizePartNumber(p.partNumber);if(validPartNumber(pn)){const old=parts.get(pn);parts.set(pn,{partNumber:pn,name:String(p.name||old?.name||'').trim()});}}data.parts=[...parts.values()].sort((a,b)=>a.partNumber.localeCompare(b.partNumber));render();}
  async function load(){if(!state.entrySuggestions)return;if(!loading)loading=call('getEntrySuggestions',[state.token]).then(merge).catch(()=>{loading=null;});await loading;}
  function attach(form,parts){
    render();load();if(form.dataset.suggestions)return;form.dataset.suggestions='true';
    savedParts.set(form,new Map((parts||[]).filter(p=>p.partUsageId).map(p=>[String(p.partUsageId),String(p.partNumber??'').trim()])));
    form.addEventListener('focusin',()=>{if(!loading)load();});
    form.addEventListener('change',e=>{if(e.target.matches('.parts [data-part-number]')&&!e.target.readOnly)validatePartNumber(form,e.target);});
  }
  function remember(payload){merge({issues:(payload.issues||[]).map(i=>i.name),parts:payload.parts||[]});}
  return {attach,remember,validateParts};
})();
