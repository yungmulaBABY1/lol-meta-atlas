// One shared source of the fan-project notice; no analytics or remote requests.
(()=>{
  if(document.getElementById('atlas-project-notice'))return;
  const footer=document.querySelector('footer')||document.body.appendChild(document.createElement('footer'));
  const note=document.createElement('p');note.id='atlas-project-notice';
  note.textContent='Meta Atlas was created under Riot Games\' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.';
  const link=document.createElement('a');link.href='methods.html#attribution';link.textContent='Sources and licences';
  footer.append(note,link);
})();
