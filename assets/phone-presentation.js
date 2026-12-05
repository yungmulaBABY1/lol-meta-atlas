'use strict';
(function(){
  function prepare(){
    document.querySelectorAll('.table-scroll').forEach((element,index)=>{
      element.tabIndex=0;
      element.setAttribute('aria-label',(index===0?'Top and bottom summary':'Win-rate bucket')+' table; scroll horizontally for all positions');
    });
    const target=document.querySelector('#reader-tables .snapshot')||document.querySelector('#reader-tables');
    if(target&&!document.querySelector('.phone-table-hint')){
      const hint=document.createElement('p');hint.className='phone-table-hint';hint.textContent='Scroll each table sideways to see all five positions.';target.appendChild(hint);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepare,{once:true});else prepare();
})();
