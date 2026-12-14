// Banco de dados do Calendário PIBJI 2027 (Primeira Igreja Batista em Jardim das Imbuias)

const INITIAL_PIBJI_SUNDAYS_2027 = [
  // 1º Trimestre (Jan - Mar)
  { num: 1, q: 0, date: "03/01/2027", month: 0, day: 3, note: "1º Domingo do Ano (Pós-Ano Novo)", type: "holiday", hasClass: true },
  { num: 2, q: 0, date: "10/01/2027", month: 0, day: 10, note: "", type: "regular", hasClass: true },
  { num: 3, q: 0, date: "17/01/2027", month: 0, day: 17, note: "", type: "regular", hasClass: true },
  { num: 4, q: 0, date: "24/01/2027", month: 0, day: 24, note: "Véspera Aniversário de SP (25/01)", type: "holiday", hasClass: true },
  { num: 5, q: 0, date: "31/01/2027", month: 0, day: 31, note: "", type: "regular", hasClass: true },
  { num: 6, q: 0, date: "07/02/2027", month: 1, day: 7, note: "Domingo de Carnaval", type: "holiday", hasClass: true },
  { num: 7, q: 0, date: "14/02/2027", month: 1, day: 14, note: "", type: "regular", hasClass: true },
  { num: 8, q: 0, date: "21/02/2027", month: 1, day: 21, note: "", type: "regular", hasClass: true },
  { num: 9, q: 0, date: "28/02/2027", month: 1, day: 28, note: "", type: "regular", hasClass: true },
  { num: 10, q: 0, date: "07/03/2027", month: 2, day: 7, note: "", type: "regular", hasClass: true },
  { num: 11, q: 0, date: "14/03/2027", month: 2, day: 14, note: "", type: "regular", hasClass: true },
  { num: 12, q: 0, date: "21/03/2027", month: 2, day: 21, note: "", type: "regular", hasClass: true },
  { num: 13, q: 0, date: "28/03/2027", month: 2, day: 28, note: "Domingo de Páscoa • Encerramento 1º Trim.", type: "holiday", hasClass: true },

  // 2º Trimestre (Abr - Jun)
  { num: 14, q: 1, date: "04/04/2027", month: 3, day: 4, note: "", type: "regular", hasClass: true },
  { num: 15, q: 1, date: "11/04/2027", month: 3, day: 11, note: "", type: "regular", hasClass: true },
  { num: 16, q: 1, date: "18/04/2027", month: 3, day: 18, note: "", type: "regular", hasClass: true },
  { num: 17, q: 1, date: "25/04/2027", month: 3, day: 25, note: "Day Camp PIBJI (Projetado)", type: "pibji", hasClass: true },
  { num: 18, q: 1, date: "02/05/2027", month: 4, day: 2, note: "Pós-Dia do Trabalho (01/05)", type: "holiday", hasClass: true },
  { num: 19, q: 1, date: "09/05/2027", month: 4, day: 9, note: "Dia das Mães • Celebração PIBJI", type: "pibji", hasClass: true },
  { num: 20, q: 1, date: "16/05/2027", month: 4, day: 16, note: "", type: "regular", hasClass: true },
  { num: 21, q: 1, date: "23/05/2027", month: 4, day: 23, note: "", type: "regular", hasClass: true },
  { num: 22, q: 1, date: "30/05/2027", month: 4, day: 30, note: "Retorno Feriadão Corpus Christi (27/05)", type: "holiday", hasClass: true },
  { num: 23, q: 1, date: "06/06/2027", month: 5, day: 6, note: "", type: "regular", hasClass: true },
  { num: 24, q: 1, date: "13/06/2027", month: 5, day: 13, note: "", type: "regular", hasClass: true },
  { num: 25, q: 1, date: "20/06/2027", month: 5, day: 20, note: "", type: "regular", hasClass: true },
  { num: 26, q: 1, date: "27/06/2027", month: 5, day: 27, note: "Encerramento 2º Trimestre", type: "regular", hasClass: true },

  // 3º Trimestre (Jul - Set)
  { num: 27, q: 2, date: "04/07/2027", month: 6, day: 4, note: "", type: "regular", hasClass: true },
  { num: 28, q: 2, date: "11/07/2027", month: 6, day: 11, note: "Escola Bíblica de Férias (EBF) & Feriado SP", type: "pibji", hasClass: true },
  { num: 29, q: 2, date: "18/07/2027", month: 6, day: 18, note: "", type: "regular", hasClass: true },
  { num: 30, q: 2, date: "25/07/2027", month: 6, day: 25, note: "", type: "regular", hasClass: true },
  { num: 31, q: 2, date: "01/08/2027", month: 7, day: 1, note: "", type: "regular", hasClass: true },
  { num: 32, q: 2, date: "08/08/2027", month: 7, day: 8, note: "Dia dos Pais • Celebração PIBJI", type: "pibji", hasClass: true },
  { num: 33, q: 2, date: "15/08/2027", month: 7, day: 15, note: "", type: "regular", hasClass: true },
  { num: 34, q: 2, date: "22/08/2027", month: 7, day: 22, note: "", type: "regular", hasClass: true },
  { num: 35, q: 2, date: "29/08/2027", month: 7, day: 29, note: "Congresso da Família PIBJI (Projetado)", type: "pibji", hasClass: true },
  { num: 36, q: 2, date: "05/09/2027", month: 8, day: 5, note: "Emenda Independência (07/09)", type: "holiday", hasClass: true },
  { num: 37, q: 2, date: "12/09/2027", month: 8, day: 12, note: "", type: "regular", hasClass: true },
  { num: 38, q: 2, date: "19/09/2027", month: 8, day: 19, note: "", type: "regular", hasClass: true },
  { num: 39, q: 2, date: "26/09/2027", month: 8, day: 26, note: "Aniversário da PIBJI (46 Anos)", type: "pibji", hasClass: true },

  // 4º Trimestre (Out - Dez)
  { num: 40, q: 3, date: "03/10/2027", month: 9, day: 3, note: "", type: "regular", hasClass: true },
  { num: 41, q: 3, date: "10/10/2027", month: 9, day: 10, note: "Emenda Feriado 12/10 (N. Sra. Aparecida)", type: "holiday", hasClass: true },
  { num: 42, q: 3, date: "17/10/2027", month: 9, day: 17, note: "", type: "regular", hasClass: true },
  { num: 43, q: 3, date: "24/10/2027", month: 9, day: 24, note: "", type: "regular", hasClass: true },
  { num: 44, q: 3, date: "31/10/2027", month: 9, day: 31, note: "Emenda Finados (02/11)", type: "holiday", hasClass: true },
  { num: 45, q: 3, date: "07/11/2027", month: 10, day: 7, note: "", type: "regular", hasClass: true },
  { num: 46, q: 3, date: "14/11/2027", month: 10, day: 14, note: "Feriadão Proclamação República (15/11)", type: "holiday", hasClass: true },
  { num: 47, q: 3, date: "21/11/2027", month: 10, day: 21, note: "Pós-Consciência Negra (20/11)", type: "holiday", hasClass: true },
  { num: 48, q: 3, date: "28/11/2027", month: 10, day: 28, note: "", type: "regular", hasClass: true },
  { num: 49, q: 3, date: "05/12/2027", month: 11, day: 5, note: "", type: "regular", hasClass: true },
  { num: 50, q: 3, date: "12/12/2027", month: 11, day: 12, note: "Programação de Natal PIBJI", type: "pibji", hasClass: true },
  { num: 51, q: 3, date: "19/12/2027", month: 11, day: 19, note: "Celebração de Natal PIBJI", type: "pibji", hasClass: true },
  { num: 52, q: 3, date: "26/12/2027", month: 11, day: 26, note: "Pós-Natal (25/12) • Encerramento Anual", type: "holiday", hasClass: true }
];

const HOLIDAYS_2027 = {
  "0-1": { label: "Confraternização Universal", kind: "holiday" },
  "0-25": { label: "Aniversário de São Paulo", kind: "holiday" },
  "1-8": { label: "Carnaval (Ponto Facultativo)", kind: "amber" },
  "1-9": { label: "Carnaval (Ponto Facultativo)", kind: "amber" },
  "1-10": { label: "Quarta-feira de Cinzas", kind: "amber" },
  "2-26": { label: "Sexta-feira Santa", kind: "holiday" },
  "3-21": { label: "Tiradentes", kind: "holiday" },
  "4-1": { label: "Dia do Trabalho", kind: "holiday" },
  "4-27": { label: "Corpus Christi", kind: "amber" },
  "6-9": { label: "Revolução Constitucionalista (SP)", kind: "holiday" },
  "8-7": { label: "Independência do Brasil", kind: "holiday" },
  "9-12": { label: "Nossa Sra. Aparecida / Crianças", kind: "holiday" },
  "10-2": { label: "Finados", kind: "holiday" },
  "10-15": { label: "Proclamação da República", kind: "holiday" },
  "10-20": { label: "Consciência Negra", kind: "holiday" },
  "11-25": { label: "Natal", kind: "holiday" }
};

const FORGOTTEN_TOPICS = [
  {
    id: "interbiblico",
    tag: "Contexto Histórico",
    title: "Período Interbíblico (400 Anos de Silêncio)",
    why: "Explica quem são os fariseus, saduceus, sinagogas e o Império Romano antes de abrir Mateus.",
    lesson: { title: "Entre Malaquias e Mateus: O Cenário do Messias", ref: "Ml 4:1-6; Gl 4:4", devotional: "Confiar que Deus trabalha nos bastidores mesmo quando parece em silêncio." }
  },
  {
    id: "profetas_menores",
    tag: "Antigo Testamento",
    title: "Profetas Menores (Amós, Oséias, Habacuque)",
    why: "Raramente estudados na íntegra; conectam adoração verdadeira com justiça e fidelidade.",
    lesson: { title: "Justiça, Misericórdia e Fé nos Profetas Menores", ref: "Am 5:21-24; Mq 6:8", devotional: "Avaliar se nossa religiosidade se reflete no cuidado com o próximo." }
  },
  {
    id: "saude_emocional",
    tag: "Vida Cristã",
    title: "Luto, Ansiedade e Saúde Emocional na Bíblia",
    why: "Tema urgente para adultos; os Salmos de lamento e Elias oferecem acolhimento sem simplismos.",
    lesson: { title: "Quando a Alma Cansa: Fé em Meio à Ansiedade e ao Luto", ref: "Sl 42; 1Rs 19:1-18", devotional: "Orar com honestidade diante de Deus e acolher irmãos em sofrimento." }
  },
  {
    id: "mordomia_financas",
    tag: "Ética Prática",
    title: "Mordomia Cristã, Finanças e Contentamento",
    why: "Provérbios e as parábolas de Jesus tratam muito de dinheiro, dívidas e generosidade.",
    lesson: { title: "Sabedoria Financeira e Generosidade à Luz de Provérbios", ref: "Pv 3:9-10; 1Tm 6:6-10", devotional: "Revisar o orçamento pessoal sob a ótica da mordomia e gratidão." }
  },
  {
    id: "discernimento_digital",
    tag: "Cultura Atual",
    title: "Discernimento Digital, Fake News e Uso da Língua",
    why: "Aplicação direta de Tiago 3 e Provérbios às redes sociais e grupos de mensagens.",
    lesson: { title: "O Domínio da Língua e a Sabedoria na Era Digital", ref: "Tg 3:1-12; Pv 18:13", devotional: "Compromisso de checar antes de compartilhar e edificar nas conversas." }
  },
  {
    id: "identidade_batista",
    tag: "Eclesiologia",
    title: "Princípios Batistas, Ceia e Batismo na Prática",
    why: "Fortalece a consciência congregacional, a cooperação missionária e o significado das ordenanças.",
    lesson: { title: "Nossa Identidade Batista: Ordenanças e Cooperação na PIBJI", ref: "Mt 28:18-20; 1Co 11:23-29", devotional: "Renovar o compromisso de membresia ativa e serviço na igreja local." }
  }
];

const QUARTER_TEMPLATES = {
  apocalipse_fim: {
    name: "Apocalipse (Caps. 8 a 22): Esperança e Perseverança",
    lessons: [
      { title: "O Sétimo Selo e as Seis Trombetas", ref: "Ap 8:1–9:21", devotional: "Oração perseverante: Deus ouve o clamor dos santos na história." },
      { title: "O Livrinho e as Duas Testemunhas", ref: "Ap 10:1–11:19", devotional: "Coragem para testemunhar a Palavra mesmo em ambientes hostis." },
      { title: "A Mulher, o Filho e o Dragão", ref: "Ap 12:1-17", devotional: "Descansar na vitória já conquistada pelo sangue do Cordeiro." },
      { title: "As Duas Bestas e a Fidelidade dos Santos", ref: "Ap 13:1-18", devotional: "Discernimento espiritual diante das pressões culturais e idólatras." },
      { title: "O Cordeiro no Monte Sião e as Três Mensagens", ref: "Ap 14:1-20", devotional: "Cultivar uma adoração exclusiva e íntegra ao Criador." },
      { title: "As Sete Taças da Justiça de Deus", ref: "Ap 15:1–16:21", devotional: "Reverência diante da santidade de Deus e urgência evangelística." },
      { title: "A Queda da Grande Babilônia", ref: "Ap 17:1-18", devotional: "Não ancorar nossa segurança nos sistemas passageiros deste mundo." },
      { title: "O Lamento sobre Babilônia: Sai Dela, Povo Meu", ref: "Ap 18:1-24", devotional: "Exame de coração sobre materialismo e prioridades." },
      { title: "As Bodas do Cordeiro e a Volta Triunfante", ref: "Ap 19:1-21", devotional: "Preparar a vida hoje como Noiva que aguarda o encontro com Cristo." },
      { title: "O Milênio e o Juízo do Grande Trono Branco", ref: "Ap 20:1-15", devotional: "Viver com responsabilidade eterna e compaixão pelos perdidos." },
      { title: "Novos Céus e Nova Terra: O Fim das Lágrimas", ref: "Ap 21:1-8", devotional: "Consolo e esperança ativa para os que enfrentam dores hoje." },
      { title: "A Nova Jerusalém: Comunhão Plena com Deus", ref: "Ap 21:9–22:5", devotional: "Desejar a presença de Deus acima de todas as bênçãos." },
      { title: "Epílogo: Ora, Vem, Senhor Jesus!", ref: "Ap 22:6-21", devotional: "Síntese devocional do livro e celebração da Páscoa." }
    ]
  },
  panorama_at: {
    name: "Panorama do Antigo Testamento: Aliança e Reino",
    lessons: [
      { title: "Criação, Queda e a Promessa Redentora", ref: "Gn 1–11", devotional: "Gratidão pela criação e dependência da graça desde o princípio." },
      { title: "Os Patriarcas: Chamado e Fé em Caminhada", ref: "Gn 12–50", devotional: "Obedecer a Deus mesmo sem enxergar todo o mapa à frente." },
      { title: "Êxodo e Lei: O Deus que Resgata e Habita", ref: "Êx 12; 19–20; Lv 19", devotional: "Santidade como resposta de amor à libertação recebida." },
      { title: "Conquista da Terra e os Ciclos de Juízes", ref: "Js 1; Jz 2:6-23", devotional: "Vigilância contra a acomodação espiritual no cotidiano." },
      { title: "Rute e 1 Samuel: Providência e Liderança", ref: "Rt 1–4; 1Sm 16", devotional: "Enxergar o cuidado fiel de Deus nos dias comuns da família." },
      { title: "O Reino Unido: Davi, Salomão e a Adoração", ref: "2Sm 7; 1Rs 3; 8", devotional: "Cultivar um coração ensinável e centrado na adoração." },
      { title: "Livros Poéticos: Sabedoria para Dias Bons e Maus", ref: "Jó 42; Sl 23; Pv 3", devotional: "Usar os Salmos como linguagem diária de oração." },
      { title: "O Reino Dividido: Crise Política e Espiritual", ref: "1Rs 12; 2Rs 17", devotional: "Fidelidade a Deus quando a maioria se desvia." },
      { title: "Profetas Pré-Exílicos: Justiça e Esperança", ref: "Is 6; 53; Am 5", devotional: "Unir devoção pessoal com prática de justiça e misericórdia." },
      { title: "Profetas do Juízo: Fé em Tempos de Crise", ref: "Jr 29:1-14; Hc 3:17-19", devotional: "Alegrar-se no Senhor mesmo quando as circunstâncias falham." },
      { title: "O Exílio Babilônico: Identidade em Terra Estranha", ref: "Dn 1; 6; Ez 36", devotional: "Manter hábitos firmes de oração e integridade no trabalho." },
      { title: "O Retorno do Exílio: Reconstrução e Avival", ref: "Ed 7; Ne 2; 8", devotional: "Centralizar a vida comunitária na leitura e prática da Palavra." },
      { title: "Malaquias e Síntese do Antigo Testamento", ref: "Ml 3–4", devotional: "Revisão panorâmica e expectativa pelo Messias prometido." }
    ]
  },
  nt_atos_missao: {
    name: "De Malaquias a Atos: Jesus, a Igreja e a Missão",
    lessons: [
      { title: "O Período Interbíblico: O Cenário do Messias", ref: "Gl 4:4; Mc 1:14-15", devotional: "Perceber a soberania de Deus preparando o tempo certo." },
      { title: "Panorama dos Quatro Evangelhos", ref: "Mt 1; Mc 1; Lc 1; Jo 1", devotional: "Contemplar Jesus sob os quatro retratos inspirados." },
      { title: "O Sermão do Monte: A Ética do Reino", ref: "Mt 5–7", devotional: "Autoexame das motivações do coração à luz das bem-aventuranças." },
      { title: "As Parábolas de Jesus e o Cotidiano", ref: "Mt 13; Lc 15", devotional: "Viver os valores do Reino nas pequenas decisões diárias." },
      { title: "A Cruz e a Ressurreição: O Centro da Fé", ref: "Lc 23–24; 1Co 15", devotional: "Renovar a gratidão pelo sacrifício e poder da ressurreição." },
      { title: "Ascensão, Pentecostes e o Nascimento da Igreja", ref: "At 1–2", devotional: "Dependência do Espírito Santo para a vida e testemunho da PIBJI." },
      { title: "Comunhão, Generosidade e Coragem em Jerusalém", ref: "At 3–7", devotional: "Praticar hospitalidade e generosidade entre os irmãos." },
      { title: "O Evangelho Rompe Fronteiras: Samaria a Cornélio", ref: "At 8–12", devotional: "Superar barreiras culturais e preconceitos para amar o próximo." },
      { title: "A Primeira Viagem Missionária e o Concílio", ref: "At 13–15", devotional: "Celebrar a salvação pela graça sem fardos legalistas." },
      { title: "Expansão na Europa e o Discipulado de Paulo", ref: "At 16–20", devotional: "Investir no discipulado intencional de outras pessoas." },
      { title: "As Cartas Paulinas no Contexto das Igrejas", ref: "Rm 12; Fp 2; 1Ts 5", devotional: "Ler as epístolas aplicando-as à realidade da nossa igreja." },
      { title: "As Cartas Gerais: Perseverança e Sã Doutrina", ref: "Hb 12; 1Pe 2; 1Jo 4", devotional: "Permanecer firme na fé e no amor fraternal." },
      { title: "46 Anos da PIBJI: Nossa Missão Hoje", ref: "At 28:28-31; Ef 4:1-16", devotional: "Celebração do aniversário da igreja e compromisso missionário." }
    ]
  },
  vida_crista_pratica: {
    name: "Fé que Funciona: Vida Cristã na Prática",
    lessons: [
      { title: "Fé Autêntica que se Expressa em Obras", ref: "Tg 1:19–2:26", devotional: "Transformar o ouvir a Palavra em atitudes concretas na semana." },
      { title: "O Domínio da Língua e a Sabedoria do Alto", ref: "Tg 3:1–4:12", devotional: "Jejum de críticas e prática intencional de palavras que edificam." },
      { title: "Casamento e Família à Luz de Efésios", ref: "Ef 5:22–6:4", devotional: "Orar pelo cônjuge, filhos e netos com foco em aliança e serviço." },
      { title: "Vida Devocional Consistente na Rotina Corrida", ref: "Sl 1; Mt 6:5-18", devotional: "Estruturar um horário diário realista de Bíblia e oração." },
      { title: "Mordomia Cristã, Finanças e Contentamento", ref: "Pv 3:9-10; Fp 4:11-13", devotional: "Entregar a vida financeira sob o senhorio de Cristo." },
      { title: "Dons Espirituais e Serviço na Igreja Local", ref: "1Co 12; Rm 12:3-8", devotional: "Identificar onde servir de forma ativa nos ministérios da PIBJI." },
      { title: "Perdão e Reconciliação nos Relacionamentos", ref: "Mt 18:21-35; Cl 3:12-17", devotional: "Dar passos práticos de reconciliação onde há mágoas." },
      { title: "Saúde Emocional, Ansiedade e Luto", ref: "Sl 42; Fp 4:4-9", devotional: "Entregar ansiedades em oração e apoiar irmãos enlutados." },
      { title: "Ética Cristã no Trabalho e na Sociedade", ref: "Cl 3:22-24; Mt 5:13-16", devotional: "Honrar a Deus pela excelência e integridade profissional." },
      { title: "Discernimento Digital e Sabedoria nas Redes", ref: "Pv 18:13; Ef 4:29", devotional: "Usar o celular e redes sociais com sobriedade e graça." },
      { title: "Evangelismo Relacional no Dia a Dia", ref: "Cl 4:2-6; 1Pe 3:15", devotional: "Orar por 3 pessoas próximas e criar oportunidades de conversa." },
      { title: "Natal e Encarnação: O Verbo Habitou Entre Nós", ref: "Jo 1:1-14; Lc 2:1-20", devotional: "Adoração natalina centrada em Cristo em meio à família." },
      { title: "Encerramento e Avaliação do Ano de 2027", ref: "Sl 103; Fp 3:12-14", devotional: "Ação de graças pelas bênçãos de 2027 e metas para 2028." }
    ]
  }
};


// Links Úteis e Documentos Oficiais da CBB & Apoio ao Professor PIBJI
const DEFAULT_USEFUL_LINKS = [
  {
    id: "link_compromisso_facilitador_1t2027",
    category: "Download Direto • Revista CBB 2027",
    title: "compromisso-facilitador-1t2027.pdf (Revista Compromisso Facilitador • 1º Trimestre 2027)",
    desc: "Material oficial de apoio ao professor/facilitador da Convenção Batista Brasileira (Convicção Editora) para o 1º Trimestre de 2027.",
    url: "https://convencaobatista.com.br/site/uploads/compromisso-facilitador-1t2027.pdf",
    altUrl: "https://www.conviccaoeditora.com.br/compromisso-facilitador-1t-2027",
    filename: "compromisso-facilitador-1t2027.pdf",
    isPdfDownload: true
  },
  {
    id: "link_matriz_curricular_cbb",
    category: "Download Direto • Documento Oficial CBB",
    title: "MATRIZ CURRICULAR DA CBB.pdf (Matriz Curricular Contínua de Educação Cristã)",
    desc: "Documento oficial da Convenção Batista Brasileira com a estrutura cíclica/contínua das revistas e faixas etárias da Escola Bíblica Dominical.",
    url: "https://convencaobatista.com.br/site/uploads/MATRIZ%20CURRICULAR%20DA%20CBB.pdf",
    altUrl: "https://convencaobatista.com.br/site/pagina.php?DOD_ID=1125",
    filename: "MATRIZ CURRICULAR DA CBB.pdf",
    isPdfDownload: true
  },
  {
    id: "link_cbb_portal",
    category: "Convenção Batista Brasileira",
    title: "Portal Oficial da Convenção Batista Brasileira (CBB) — Educação Cristã",
    desc: "Acesso à página institucional de Educação Cristã, documentos batistas, calendário 2027 e publicações oficiais.",
    url: "https://convencaobatista.com.br/site/pagina.php?DOD_ID=1125",
    isPdfDownload: false
  },
  {
    id: "link_conviccao_1t2027",
    category: "Editora Oficial CBB",
    title: "Convicção Editora — Catálogo EBD 1º Trimestre 2027",
    desc: "Catálogo completo das revistas do 1T 2027 (Compromisso, Atitude, Conectando, Diálogo & Ação, Vivendo, Crescendo e Aprendendo).",
    url: "https://www.conviccaoeditora.com.br/1t2027",
    isPdfDownload: false
  },
  {
    id: "link_buscador_pibji",
    category: "Ferramenta Bíblica PIBJI",
    title: "Buscador Bíblico 50+ (PIBJI)",
    desc: "Pesquisa rápida de versículos, palavras-chave e referências bíblicas para preparação das aulas.",
    url: "https://afesantos.github.io/Buscador-Biblico-50mais/",
    isPdfDownload: false
  },
  {
    id: "link_declaracao_fe",
    category: "Doutrina & Fé",
    title: "Minha Declaração de Fé",
    desc: "Guia de fundamentos doutrinários e princípios batistas para consulta dos professores e alunos.",
    url: "https://afesantos.github.io/Minha-Declaracao-de-Fe/#inicio",
    isPdfDownload: false
  }
];
