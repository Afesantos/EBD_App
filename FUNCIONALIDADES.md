# Funcionalidades e regras de negócio — Planejador Curricular EBD 2027 • PIBJI

**Primeira Igreja Batista em Jardim das Imbuias (PIBJI)**

## 1. Objetivo do aplicativo

Ajudar a turma de EBD a transformar um calendário anual em uma grade de aulas utilizável: primeiro identificar quem ensina e em qual sala; depois confirmar quais domingos terão aula; em seguida organizar os estudos e associar temas às datas; por fim revisar, validar, salvar e compartilhar o planejamento.

O sistema é um organizador e assistente de distribuição. A decisão sobre o conteúdo bíblico, a sequência didática e a realização de aulas em datas especiais continua sob responsabilidade do professor e da coordenação.

## 2. Fluxo funcional atual

A interface apresenta cinco etapas principais de planejamento, além da tela inicial, da tela final de materiais e de uma tela/subtela dedicada à equipe de professores.

### Tela inicial

- Apresenta o Planejador EBD 2027 e inicia o fluxo.
- Disponibiliza a instalação do aplicativo quando o navegador oferece suporte à instalação PWA.

### Etapa 1 — Professor e Sala

- Registra nome do professor titular e classe/sala.
- Permite escolher a atuação/regime do professor titular.
- Permite importar registros/grades JSON e acessar registros guardados localmente.
- Permite gerenciar nomes de classes.

### Tela de Demais Professores

- Cadastra, edita e remove professores adicionais da mesma sala.
- Permite indicar regimes de revezamento/funções, como semanal, quinzenal, mensal, por trimestre/bloco, substituto e auxiliar.
- A equipe cadastrada alimenta as opções de atribuição de professor nas aulas.

### Etapa 2 — Calendário PIBJI: datas, eventos e feriados

- Define a primeira e a última data do período letivo.
- Exibe a quantidade de domingos/aulas e referências de eventos e feriados.
- Permite alterar a data e o título de eventos internos da PIBJI, incluir eventos e remover eventos editáveis.
- Para eventos, permite indicar se haverá aula EBD ou se o evento ocupará o horário.
- Solicita confirmação de aula/recesso nos domingos próximos a feriados.
- O estado `hasClass` é decisivo: `true` significa que o domingo conta como aula; `false` significa que aparece como recesso/sem aula e não recebe conteúdo letivo.

### Etapa 3 — Configuração do Planejamento

**Período**
- Ano completo: considera os domingos de 2027 no escopo anual.
- Período personalizado: permite escolher atalhos trimestrais/semestrais ou um intervalo específico de domingos.
- Feriados e eventos não são excluídos apenas por terem essa classificação. Eles contam como aula se estiverem confirmados como “com aula” no calendário; caso contrário, aparecem como “sem aula”.

**Organização dos estudos**
- Bimestres, trimestres ou semestres.
- A divisão organiza os ciclos do planejamento. Não limita o conteúdo a um tipo de livro: é possível estudar livros bíblicos completos, trechos ou séries temáticas em qualquer uma dessas divisões.

**Continuidade do ano anterior (opcional)**
- Uma caixa de seleção habilita os campos de continuidade.
- O professor informa o livro/série em andamento e a quantidade de domingos de aula a reservar em 2027.
- A reserva é aplicada aos primeiros domingos letivos disponíveis dentro do escopo, antes dos novos temas. Os domingos sem aula não consomem a quantidade reservada.
- Na grade final, as aulas reservadas recebem título de continuidade e podem ser identificadas visualmente para edição do professor.

### Etapa 4 — Definição da Grade e Temas

O professor escolhe um dos modos:

**Associação Livre (manual)**
- Lista os domingos do escopo, agrupados conforme a divisão manual selecionada.
- Permite preencher tema/conteúdo, texto bíblico, foco devocional e professor em cada data.
- Permite selecionar um tema já cadastrado para preencher uma data.
- Exibe indicadores de datas disponíveis, datas associadas, pendências e percentual de conclusão.
- Mantém recessos/eventos sem aula visíveis, mas fora da contagem de lições.

**Associação Automática**
- Distribui proporcionalmente temas personalizados flexíveis (`auto_divide`) pelas aulas disponíveis.
- Temas vinculados a domingo específico (`sunday`) são associados àquela data; se a data estiver fora do escopo ou marcada sem aula, a situação é registrada para validação.
- Temas destinados a um trimestre (`quarter`) entram na sequência-base daquele trimestre.
- Os eixos temáticos selecionados por trimestre fornecem a sequência curricular-base e conteúdo complementar quando necessário.
- A sequência gerada pode ser editada na etapa de revisão.

**Cadastro de temas personalizados**
- Permite informar título, referência bíblica, foco devocional e modo de alocação: divisão automática, trimestre específico ou domingo/data fixa.
- Os temas cadastrados podem ser reutilizados no modo manual ou automático, conforme a forma de alocação.

### Etapa 5 — Revisão, validação e exportação

- Exibe a grade agrupada por trimestre e permite filtrar o escopo.
- Permite editar título/tema, texto bíblico, foco devocional, data e professor, conforme o campo disponível na tabela.
- Permite revisar o status de domingos próximos a feriados.
- Exibe um calendário anual de apoio e um resumo do número de aulas.
- Valida formato e existência das datas, duplicidade de datas e múltiplos temas fixos na mesma data, além de temas agendados em domingos sem aula ou fora do escopo.
- Permite salvar o registro do professor/planejamento, exportar JSON, compartilhar resumo via WhatsApp e gerar relatórios/PDF.
- Os quatro comandos principais são apresentados como botões compactos de ícone, para ocupar menos espaço e manter as ações acessíveis: salvar, WhatsApp, relatórios/PDF e limpar tudo. Em telas largas, ficam alinhados lado a lado; em telas menores, o layout pode se adaptar.
- O resumo final identifica a organização escolhida com o rótulo **Tipo de Grade**.
- O quadro visual **Temas Reforçados (Radar)** e o painel visual de **Validação** foram removidos da apresentação final para simplificar a leitura. A retirada do painel não dispensa a revisão cuidadosa da grade antes de salvá-la.

### Tela final — Materiais e Links Úteis

- Reúne documentos e portais de apoio para consulta do professor.
- Links externos e downloads hospedados fora do aplicativo dependem de conexão com a internet.

## 3. Estratégia para resolver a montagem da grade

A regra central é **contar primeiro as aulas reais e distribuir conteúdo depois**. Isso evita montar uma sequência de temas sobre domingos que a igreja já definiu como recesso.

### 3.1 Formar o calendário elegível

1. Carregar os domingos de 2027 e suas informações de data, mês, trimestre, evento e feriado.
2. Aplicar a primeira e a última data do período letivo.
3. Aplicar as decisões da coordenação para eventos e domingos próximos a feriados.
4. Considerar como vaga letiva apenas a data dentro do escopo com `hasClass === true`.
5. Manter os domingos sem aula na visualização para transparência, mas não numerá-los como lições.

### 3.2 Reservar a continuidade

Se a continuidade estiver habilitada, reservar os primeiros `N` domingos elegíveis para o estudo informado. `N` é a quantidade definida pelo professor. Os domingos sem aula não entram nessa contagem. Depois dessa reserva, a sequência de novos temas ocupa as demais vagas.

### 3.3 Preencher as vagas

- **Manual:** o professor decide qual tema pertence a cada domingo e pode deixar datas pendentes para completar depois.
- **Automático:** temas flexíveis são distribuídos proporcionalmente pelas vagas; temas de data fixa têm precedência na data correspondente; temas de trimestre alimentam a sequência do ciclo; os modelos/eixos trimestrais completam a estrutura quando necessário.
- A equipe docente é usada para sugerir/atribuir o professor de cada aula de acordo com os regimes cadastrados, com possibilidade de ajuste individual.

### 3.4 Conferir o resultado

A grade só deve ser considerada pronta depois de conferir: quantidade de aulas, continuidade reservada, eventos com aula, recessos, sequência dos temas, referências bíblicas e professor responsável por cada encontro. A validação técnica de datas ajuda a encontrar conflitos, mas não avalia a qualidade teológica ou didática do conteúdo.

## 4. Regras importantes e limites observados

- **Feriado/evento não equivale automaticamente a recesso.** A decisão “com aula/sem aula” no calendário é que determina a inclusão na contagem.
- **Ano completo não significa necessariamente 52 aulas.** O escopo anual contém os domingos do ano, mas a quantidade de aulas é a soma dos domingos elegíveis após o calendário letivo ser confirmado.
- **A divisão bimestral/trimestral/semestral é organizacional.** Ela não determina qual livro bíblico pode ser estudado.
- **A distribuição automática precisa de revisão humana.** A proporção de temas é uma regra de alocação, não uma garantia de equilíbrio exegético, teológico ou pedagógico.
- **Continuidade e associação automática:** a ordem de montagem prevista é reservar primeiro as `N` vagas letivas iniciais para a continuidade e, em seguida, distribuir os temas flexíveis proporcionalmente apenas pelas vagas letivas restantes. Domingos sem aula não consomem a reserva. Temas de data fixa, temas por trimestre e eixos trimestrais mantêm suas regras de precedência.
- **Validação parcial:** a rotina de validação verifica datas, colisões e temas fixos fora do escopo/sem aula. Ela não exige que todos os campos de tema/referência estejam preenchidos e não avalia a progressão do currículo.
- **Contêineres do modo manual:** o painel da etapa e o modal devem usar identificadores distintos para que a renderização atualize os dois alvos de forma explícita. Ao revisar uma nova versão do HTML, confirme que não há IDs duplicados e que os seletores do JavaScript apontam para o contêiner correto.
- **Cache PWA:** a versão de cache deve ser incrementada a cada publicação que altere arquivos armazenados pelo service worker. A revisão técnica anterior atualizou o identificador para `ebd-pibji-2027-v3`; confirme esse valor no `sw.js` da versão efetivamente publicada.
- **Eventos e feriados de referência:** os dados de 2027 são uma base inicial. A coordenação deve confirmar a agenda oficial da igreja e eventuais alterações locais.
- **Armazenamento local:** dados do navegador são locais ao perfil/dispositivo. Exportar JSON é importante para backup e migração.
- **PDF/PWA:** instalação e acesso a arquivos dependem das APIs do navegador; a biblioteca de PDF é carregada por CDN, podendo exigir internet. A operação offline completa de exportação PDF depende de disponibilizar essa dependência localmente e incluí-la no cache do service worker.

## 5. Estrutura técnica

| Arquivo | Papel |
|---|---|
| `index.html` | Telas, formulários, tabelas, modais e pontos de entrada da interface. |
| `styles.css` | Estilos responsivos, estados de controles, tabelas e impressão. |
| `data.js` | Domingos, eventos, feriados, modelos curriculares e tópicos de apoio. |
| `app.js` | Estado da aplicação, navegação, calendário, equipe, montagem/validação da grade, persistência, importação/exportação e relatórios. |
| `manifest.json` / `sw.js` | Instalação PWA e cache de recursos. |
| `README.md` | Visão geral e instruções rápidas. |
| `FUNCIONALIDADES.md` | Este inventário funcional e as regras de negócio. |

## 6. Interface da tela final

- Os botões de salvar, compartilhar pelo WhatsApp, relatórios/PDF e limpar tudo foram compactados para dimensões próximas às de ícones, mantendo os ícones em tamanho suficiente para preservar a legibilidade.
- Os comandos ficam lado a lado quando há largura disponível e podem se reorganizar em telas estreitas.
- O texto **Horizonte & Aulas** foi substituído por **Tipo de Grade** no resumo.
- O quadro **Temas Reforçados (Radar)** e a informação visual de **Validação** foram retirados da última página. As rotinas de validação e as ações funcionais não devem ser confundidas com a exibição desses painéis.
- Os seletores de datas inicial e final mantêm o tratamento visual aplicado aos controles de data (fundo, tipografia, bordas e estados de interação).

## 7. Verificações realizadas nesta revisão

- Leitura das etapas e dos controles presentes em `index.html`.
- Leitura das rotinas de calendário, continuidade, montagem manual/automática, revisão, validação e persistência em `app.js`.
- Conferência da base de domingos, feriados, eventos e modelos curriculares em `data.js`.
- Verificação estática de sintaxe dos arquivos JavaScript.
- Conferência dos arquivos carregados pelo HTML e dos documentos do projeto.

**Limite da revisão:** esta atualização é documental e consolida as alterações de interface relatadas nas versões recentes. Não foi executado um novo teste completo de interação em navegador real; a documentação não representa certificação funcional em todos os dispositivos.
