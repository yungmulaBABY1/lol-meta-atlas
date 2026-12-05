'use strict';
(function(root){
  const policies={PRIMARY_QC:'Source checks · no popularity floor',ENDPOINTS_FLAGGED:'Include flagged endpoint estimates',COMMON_LISTED_QC:'Entries listed throughout the series',PR_GE_1:'Displayed pick rate ≥ 1%',PR_GE_2:'Displayed pick rate ≥ 2%',ALL_PUBLISHED_FLAGGED:'All published entries · flags included',QC_N_GE_1000:'Reported games ≥ 1,000',QC_N_GE_2500:'Reported games ≥ 2,500'};
  function sourceName(s){try{const host=new URL(s.origin_url||s.url||s.retrieval_url||s.archived_url).hostname.replace(/^www\./,'');if(host.includes('leagueoflegends.com')||host.includes('riotgames.com'))return 'Riot Games';const names={'nerfplz.com':'Nerfplz','invenglobal.com':'Inven Global','pcgamer.com':'PC Gamer','gamespot.com':'GameSpot','gosugamers.net':'GosuGamers','thegamehaus.com':'The Game Haus','mobafire.com':'MOBAFire','dignitas.gg':'Dignitas'};return names[host]||host;}catch(_){return 'Source document';}}
  const api={policies,sourceName};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AtlasReaderLabels=api;
})(typeof window!=='undefined'?window:globalThis);
