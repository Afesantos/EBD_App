# Planejador Curricular EBD 2027 — PIBJI

Aplicação web responsiva para apoiar professores e coordenação da Escola Bíblica Dominical da **Primeira Igreja Batista em Jardim das Imbuias (PIBJI)** na preparação, revisão, registro e compartilhamento da grade curricular de 2027.

O aplicativo não escolhe sozinho o que a igreja deve ensinar. Ele organiza o calendário real da turma, aplica as decisões pedagógicas do professor, distribui ou associa os temas às aulas disponíveis e apresenta uma grade editável para conferência antes do salvamento.

## Como a grade é construída

A geração da grade segue esta ordem:

1. **Identificar a turma e a equipe:** informar professor titular, classe/sala e demais professores, incluindo a regra de revezamento.
2. **Definir o calendário letivo:** selecionar a primeira e a última data do período, revisar eventos da PIBJI e confirmar se haverá aula nos domingos próximos a feriados. Cada domingo fica marcado como com aula ou sem aula.
3. **Definir o escopo:** escolher o ano completo ou um intervalo personalizado. No ano completo, o escopo considera os domingos de 2027; feriados e eventos entram como aulas somente quando o calendário estiver marcado como “com aula”. Domingos marcados como “sem aula” permanecem visíveis como recessos, mas não recebem número de aula nem tema.
4. **Definir a organização:** escolher ciclos bimestrais, trimestrais ou semestrais. Essa escolha organiza o planejamento; não impede o estudo de livros bíblicos inteiros, partes de livros ou séries temáticas.
5. **Decidir sobre continuidade:** opcionalmente informar o livro/série iniciado no ano anterior e quantos domingos letivos de 2027 serão reservados para concluí-lo. A reserva ocupa os primeiros domingos com aula dentro do escopo.
6. **Montar a grade:** escolher Associação Livre (manual) ou Associação Automática.
7. **Revisar e validar:** conferir datas, temas, textos bíblicos, professores e status de feriados antes de salvar, exportar ou compartilhar. Na tela final, os comandos de salvar, WhatsApp, relatórios/PDF e limpeza são apresentados como botões compactos de ícone, alinhados em uma barra de ações.

## Modos de montagem

### Associação Livre (manual)

O professor associa os conteúdos às datas disponíveis, sem precisar seguir uma sequência fixa. Pode preencher título/tema, referência bíblica, foco devocional e professor; também pode aplicar um tema previamente cadastrado. O painel apresenta quantidade de datas, aulas associadas, pendências e percentual de preenchimento. Datas sem aula aparecem separadas como recessos/eventos sem aula.

### Associação Automática

O aplicativo distribui os temas flexíveis cadastrados entre os domingos letivos disponíveis, em blocos proporcionais, respeitando temas vinculados a uma data específica. Temas destinados a um trimestre são incorporados à sequência daquele período. Os eixos temáticos trimestrais servem como conteúdo-base/complementar quando a lista de temas personalizados não ocupa todas as aulas.

A distribuição automática é uma proposta inicial de organização, não uma validação teológica ou pedagógica. O professor deve revisar a sequência e editar os campos na grade final.

## Revisão final e ações rápidas

Na tela final da grade, os comandos principais são apresentados em botões compactos, com ícones representativos e identificação acessível por dica/tooltip: salvar registro do professor, compartilhar a grade pelo WhatsApp, abrir relatórios/PDF e limpar os dados do planejamento. Em telas largas, os comandos ficam alinhados na mesma linha; em telas estreitas, a disposição pode se adaptar à largura disponível.

O resumo final utiliza o rótulo **Tipo de Grade** para identificar o formato de organização escolhido. O quadro **Temas Reforçados (Radar)** e o painel visual de **Validação** foram retirados dessa apresentação final para reduzir informações redundantes; isso não significa que o professor deva deixar de revisar o conteúdo e as datas antes de salvar.

## Arquivos do projeto

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura das telas, etapas, formulários, tabelas e janelas modais. |
| `styles.css` | Layout responsivo, componentes visuais, estados dos controles e estilos de impressão. |
| `data.js` | Domingos de 2027, eventos/feriados de referência, modelos de temas e tópicos de apoio. |
| `app.js` | Navegação, regras de calendário, cadastro de equipe, montagem e validação da grade, importação/exportação e relatórios. |
| `manifest.json` | Metadados para instalação como aplicativo web. |
| `sw.js` | Cache e suporte de uso como PWA, conforme os recursos disponíveis no navegador. |
| `sobre.html` | Página explicativa do aplicativo. |
| `FUNCIONALIDADES.md` | Inventário funcional, fluxo de trabalho e regras de negócio. |

## Como executar

1. Extraia todos os arquivos do projeto para a mesma pasta.
2. Abra `index.html` em um navegador moderno. Para recursos de instalação/PWA e algumas APIs de arquivos, é recomendável servir a pasta por `localhost` ou HTTPS.
3. Permita JavaScript e, para gerar PDF com a biblioteca externa configurada, mantenha acesso à internet. O restante do planejamento é executado no navegador.

Os registros de professores e configurações são mantidos no armazenamento local do navegador (`localStorage`) e podem ser exportados/importados em JSON. A tela final também oferece ações compactas para salvar o registro, compartilhar pelo WhatsApp, gerar relatórios/PDF e limpar o planejamento. Limpar os dados do navegador ou usar outro dispositivo/perfil não transfere automaticamente esses registros; mantenha cópias de segurança.

## Escopo e cuidados

- O calendário contém domingos e eventos de referência para 2027; a coordenação deve confirmar as datas e a ocorrência real dos eventos da igreja.
- Um feriado/evento não significa automaticamente ausência de aula. O estado “com aula/sem aula” definido no calendário é que determina se o domingo entra na contagem de aulas.
- A validação automática verifica principalmente datas inválidas, temas coincidentes na mesma data e temas fixos fora do escopo ou em domingos sem aula. Ela não substitui a revisão do conteúdo bíblico, da progressão pedagógica ou da adequação à classe.
- Antes de distribuir a grade, revise os domingos reservados para continuidade e a quantidade de aulas efetivamente disponíveis.

## Verificação técnica desta documentação

A revisão que originou esta documentação incluiu leitura das telas, regras de geração, calendário, edição manual, validação, importação/exportação e recursos PWA, além de verificações estáticas de sintaxe JavaScript. Isso não equivale a um teste completo de ponta a ponta em todos os navegadores ou dispositivos.
