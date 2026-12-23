# Especificação Completa: Planejador Curricular EBD 2027 • PIBJI

Crie uma aplicação web responsiva (PWA) em HTML5, CSS3 e JavaScript puro (Vanilla JS, sem frameworks ou build step) para apoiar professores e coordenação da Escola Bíblica Dominical da **Primeira Igreja Batista em Jardim das Imbuias (PIBJI)** no planejamento da grade curricular de 2027.

## 1. Estrutura de Arquivos
- `index.html`: Telas, etapas, formulários, tabelas, modais e pontos de entrada da interface.
- `styles.css`: Layout responsivo, variáveis de tema, estados de controles, tabelas e estilos de impressão (`@media print`).
- `data.js`: Base de dados de domingos de 2027, eventos internos da PIBJI e feriados de referência, modelos/eixos curriculares e tópicos de apoio.
- `app.js`: Estado global da aplicação, navegação entre etapas, regras de calendário, gestão de equipe, algoritmos de montagem e validação da grade, persistência (`localStorage`), importação/exportação JSON, compartilhamento WhatsApp e geração de PDF/relatórios.
- `manifest.json` e `sw.js`: Metadados PWA e Service Worker para cache offline (ex.: `ebd-pibji-2027-v3`).
- `icon-ebd.svg`: Ícone vetorial do aplicativo.
- `sobre.html`: Página explicativa sobre o aplicativo.

## 2. Regra Central de Negócio
**Contar primeiro as aulas reais e distribuir conteúdo depois.**
- Feriado ou evento não equivale automaticamente a recesso. O campo booleano `hasClass` de cada domingo é decisivo: `true` = conta como aula e recebe conteúdo; `false` = aparece como recesso/sem aula, não recebe número de lição nem conteúdo letivo, mas permanece visível para transparência.
- Ano completo não significa necessariamente 52 aulas; a quantidade real é a soma dos domingos dentro do escopo com `hasClass === true`.

## 3. Fluxo de Telas e Funcionalidades

### Tela Inicial
- Apresentação do Planejador EBD 2027 e botão para iniciar o fluxo.
- Botão de instalação PWA quando o navegador suportar `beforeinstallprompt`.

### Etapa 1 — Professor e Sala
- Campos para nome do professor titular, classe/sala e regime de atuação.
- Gerenciamento de nomes de classes.
- Acesso a registros salvos localmente (`localStorage`) e importação de planejamentos/grades via arquivo `.json`.

### Subtela — Demais Professores (Equipe)
- Cadastro, edição e remoção de professores adicionais da mesma sala.
- Regimes de revezamento/função: semanal, quinzenal, mensal, por trimestre/bloco, substituto e auxiliar.
- A equipe cadastrada alimenta a atribuição de professores nas aulas (automática por regime ou ajuste manual).

### Etapa 2 — Calendário PIBJI: datas, eventos e feriados
- Seleção da primeira e da última data do período letivo (comboboxes customizados responsivos com `max-width: 100%; min-width: 0; overflow: hidden` para não ultrapassar a largura da tela no celular).
- Exibição da contagem de domingos/aulas e lista de eventos/feriados.
- CRUD de eventos internos da PIBJI (alterar data/título, incluir e remover eventos editáveis).
- Para eventos e domingos próximos a feriados, controle explícito de `hasClass` (com aula EBD vs. evento/recesso ocupando o horário).

### Etapa 3 — Configuração do Planejamento
- **Período:** Ano completo (todos os domingos de 2027 no escopo) ou Período personalizado (atalhos trimestrais/semestrais ou intervalo específico).
- **Organização dos estudos:** Bimestres, Trimestres ou Semestres (organização visual/ciclos; não restringe o tipo de livro ou série).
- **Continuidade do ano anterior (opcional):** Checkbox que habilita os campos de "livro/série em andamento" e "quantidade `N` de domingos de aula a reservar em 2027".
  - Regra: reservar os primeiros `N` domingos elegíveis (`hasClass === true`) dentro do escopo. Domingos sem aula não consomem a reserva.

### Etapa 4 — Definição da Grade e Temas
- **Modo único visível na interface:** Apenas a **Associação Livre (Manual)** é exibida para o usuário (sem seletor visual entre modo manual e automático). A numeração da seção inicia em `1. Associe livremente as aulas às datas`, com o botão **Cadastrar / Gerenciar Temas** em destaque visual (gradiente, sombra e borda iluminada).
- **Cadastro de temas personalizados:** Título, referência bíblica, foco devocional e modo de alocação:
  - `auto_divide` (divisão automática proporcional)
  - `quarter` (trimestre específico)
  - `sunday` (domingo/data fixa)
- **Associação Livre (Manual):**
  - Lista domingos do escopo agrupados pela divisão escolhida.
  - Permite editar tema/conteúdo, texto bíblico, foco devocional e professor por data, ou aplicar um tema já cadastrado.
  - Mostra indicadores de datas disponíveis, associadas, pendências e percentual de conclusão.
  - Recessos ficam visíveis, mas fora da contagem de lições.
  - Atenção técnica: usar IDs distintos entre o painel da etapa e o modal de edição manual.
- **Modo 2 — Associação Automática:**
  - Ordem de montagem:
    1. Reservar primeiro as `N` vagas letivas iniciais para continuidade (se habilitada).
    2. Alocar temas de data fixa (`sunday`) nas respectivas datas (se fora do escopo ou sem aula, registrar para validação).
    3. Incorporar temas de trimestre (`quarter`) na sequência daquele ciclo.
    4. Distribuir proporcionalmente temas flexíveis (`auto_divide`) pelas vagas letivas restantes.
    5. Completar vagas restantes com os eixos temáticos/modelos curriculares por trimestre.
  - Sugerir/atribuir professores conforme os regimes da equipe cadastrada.

### Etapa 5 — Revisão, Validação e Exportação
- Exibe a grade agrupada por trimestre com filtro de escopo.
- Edição inline/direta na tabela de título/tema, texto bíblico, foco devocional, data e professor.
- Revisão de status de domingos próximos a feriados, calendário anual de apoio e resumo com o rótulo **Tipo de Grade** e contagem de aulas.
- **Validação automática:** verificar formato e existência de datas, duplicidade de datas, múltiplos temas fixos na mesma data e temas fixos agendados em domingos sem aula ou fora do escopo.
- **Barra de ações compacta (botões de ícone com tooltip, alinhados em telas largas e responsivos em telas menores):**
  1. Salvar registro do professor/planejamento no `localStorage`.
  2. Compartilhar resumo formatado via WhatsApp.
  3. Gerar relatórios / exportar PDF (via biblioteca externa por CDN ou impressão) e exportar JSON.
  4. Limpar tudo (resetar planejamento).

### Tela Final — Materiais e Links Úteis
- Lista de documentos e portais de apoio para consulta do professor.

## 4. Requisitos Técnicos e UX
- Layout mobile-first, limpo e acessível (português do Brasil `pt-BR`).
- Persistência automática e manual no `localStorage`, com backup/restauração completa via JSON.
- Funcionar offline para planejamento (PWA com `sw.js`), exceto geração de PDF se depender de CDN externa.
