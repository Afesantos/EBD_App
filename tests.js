/* Testes de fumaça e regras de negócio. Executados em /index.html?test=1 */
(() => {
  if (!new URLSearchParams(location.search).has('test')) return;
  const results=[];
  const assert=(name,condition,detail='')=>results.push({name,ok:!!condition,detail:condition?'':detail});
  const testState=()=>({version:1,teacherName:'Prof. Teste',className:'Classe de Teste',teacherRegime:'titular',teachers:[{name:'Prof. Auxiliar',regime:'quinzenal'}],sundays:INITIAL_PIBJI_SUNDAYS_2027.map(s=>({...s,iso:s.date.split('/').reverse().join('-'),hasClass:true})),startDate:'2027-01-01',endDate:'2027-12-31',scopeMode:'annual',scopeStart:'2027-01-03',scopeEnd:'2027-12-26',division:'quarter',continuity:{enabled:false,title:'',count:2},templates:['panorama_at','nt_atos_missao','vida_crista_pratica','apocalipse_fim'],topics:[],planMode:'auto',lessons:[],generated:false});
  try {
    let s=testState();
    assert('Interface contém sete etapas',document.querySelectorAll('.panel[id^="step-"]').length===7);
    assert('Base oficial possui 52 domingos',s.sundays.length===52);
    assert('Todas as datas da base são domingos',s.sundays.every(x=>{const d=new Date(x.iso+'T12:00:00');return d.getDay()===0;}));
    EBD.setState(s); let eligible=EBD.eligibleSundays(); assert('Ano completo encontra 52 domingos letivos',eligible.length===52,`Encontrados: ${eligible.length}`);
    s=EBD.getState();s.sundays[0].hasClass=false;EBD.setState(s);assert('Recesso não entra na contagem',EBD.eligibleSundays().length===51);
    s=EBD.getState();s.continuity={enabled:true,title:'Estudo iniciado em 2026',count:2};EBD.setState(s);EBD.generatePlan();let ls=EBD.getState().lessons;assert('Continuidade reserva duas primeiras aulas elegíveis',ls.slice(0,2).every(l=>l.continuity)&&ls.length===51);
    s=EBD.getState();s.continuity={enabled:false,title:'',count:0};s.topics=[{id:'fixed',title:'Tema de data fixa',ref:'Jo 3:16',devotional:'Fé',mode:'sunday',date:'2027-02-07'},{id:'q',title:'Tema trimestral',ref:'Sl 1',devotional:'Prática',mode:'quarter',quarter:1},{id:'f1',title:'Tema flexível A',mode:'auto_divide'},{id:'f2',title:'Tema flexível B',mode:'auto_divide'}];EBD.setState(s);EBD.generatePlan();ls=EBD.getState().lessons;
    assert('Tema fixo é associado à data correta',ls.some(l=>l.date==='2027-02-07'&&l.title==='Tema de data fixa'));
    assert('Tema trimestral fica no trimestre configurado',ls.some(l=>l.quarter===1&&l.title==='Tema trimestral'));
    assert('Temas flexíveis são distribuídos sem apagar sequência-base',ls.filter(l=>l.title.startsWith('Tema flexível')).length===2&&ls.some(l=>l.source.startsWith('Eixo:')));
    s=EBD.getState();s.planMode='manual';s.topics=[];EBD.setState(s);EBD.generatePlan();ls=EBD.getState().lessons;assert('Modo manual cria vagas sem pré-preencher temas',ls.length===51&&ls.every(l=>!l.title));
    EBD.renderReview();assert('Revisão apresenta alertas de completude',!document.getElementById('validationWarnings').hidden);
    s=EBD.getState();s.teacherName='Prof. Teste';s.className='Classe Teste';s.planMode='auto';s.generated=true;s.lessons.forEach(l=>{l.title='Aula teste';l.ref='Jo 1:1';l.devotional='Aplicação';});EBD.setState(s);window.confirm=()=>true;const saved=EBD.savePlan();assert('Salvamento local grava planejamento',saved&&JSON.parse(localStorage.getItem(EBD.constants.SAVED_KEY)||'[]').length>0);
    const bad=EBD.normalizeImported({sundays:[{date:'01/01/2027'}]});assert('Importação com calendário divergente recupera 52 domingos',bad.sundays.length===52&&!!bad.importWarning);
    const legacySundays=INITIAL_PIBJI_SUNDAYS_2027.map(x=>({...x,hasClass:true}));
    const legacy=EBD.normalizeImported({teacherName:'Prof Antigo',className:'Adultos',gradeBuildMode:'manual',planScopeMode:'periodo',scopeStartNum:5,scopeEndNum:20,manualYearDivision:'bimestre',coTeachers:[{name:'Auxiliar',role:'quinzenal'}],sundaysSnapshot:legacySundays,lessons:[{date:'03/01/2027',hasClass:true,title:'Aula legada',ref:'Jo 1:1'}],customTeacherTopics:[{title:'Tema antigo',placement:'quarter',q:1}]});
    assert('Migração de planejamento JSON antigo',legacy.teacherName==='Prof Antigo'&&legacy.lessons.length===1&&legacy.topics[0].mode==='quarter');
    s=testState();s.continuity={enabled:true,title:'Continuidade',count:1};s.topics=[{id:'fixed',title:'Tema fixo prioritário',mode:'sunday',date:'2027-01-03'}];EBD.setState(s);EBD.generatePlan();assert('Tema fixo tem precedência sobre continuidade',EBD.getState().lessons[0].title==='Tema fixo prioritário'&&EBD.getState().lessons[1].continuity);
    const rotation=EBD.teacherRotation(3);assert('Regime quinzenal usa blocos de duas aulas',rotation[1]===rotation[2]);
    assert('A biblioteca curricular possui modelos',Object.keys(QUARTER_TEMPLATES).length>=4);
  } catch(e) { results.push({name:'Execução da suíte',ok:false,detail:e.stack||String(e)}); }
  const passed=results.filter(x=>x.ok).length,failed=results.length-passed;
  const report=document.createElement('section');report.id='testReport';report.style='position:fixed;inset:12px 12px auto auto;z-index:9999;width:min(520px,calc(100vw - 24px));max-height:85vh;overflow:auto;background:#fff;border:2px solid '+(failed?'#a33232':'#16734b')+';border-radius:12px;box-shadow:0 15px 45px #0003;padding:16px;font:13px system-ui;color:#172b3d';
  report.innerHTML=`<h2 style="margin:0 0 8px">Testes de funcionamento: ${passed}/${results.length} aprovados</h2><p style="margin:0 0 12px;color:${failed?'#a33232':'#16734b'};font-weight:700">${failed?failed+' falha(s)':'Todos os testes passaram'}</p>`+results.map(r=>`<div style="padding:7px 0;border-top:1px solid #e4eaf0"><strong style="color:${r.ok?'#16734b':'#a33232'}">${r.ok?'✓':'✗'} ${r.name}</strong>${r.detail?`<div style="color:#a33232;white-space:pre-wrap">${String(r.detail).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</div>`:''}</div>`).join('');
  document.body.appendChild(report);document.documentElement.dataset.tests=failed?'failed':'passed';document.documentElement.dataset.testCount=String(results.length);document.documentElement.dataset.testPassed=String(passed);document.documentElement.dataset.testFailed=String(failed);
})();
