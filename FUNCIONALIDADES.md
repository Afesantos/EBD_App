# Planejador Curricular EBD 2027 • PIBJI
**Primeira Igreja Batista em Jardim das Imbuias**

Aplicação web interativa desenvolvida para apoiar os professores e a coordenação da Escola Bíblica Dominical (EBD) na construção, validação, compartilhamento e arquivamento dos planejamentos curriculares de 2027.

---

## Arquitetura de Arquivos

| Arquivo | Função |
| :--- | :--- |
| `index.html` | Estrutura semântica das 9 etapas do assistente (wizard), incluindo tela específica para cadastro de outros professores da sala e modais de calendário anual, registros salvos e central de relatórios PDF. |
| `styles.css` | Estilização responsiva, temas visuais em degradê por etapa, cartões interativos e layout otimizado de impressão/PDF. |
| `data.js` | Base de dados com os 52 domingos de 2027, feriados nacionais/municipais (SP), eventos projetados da PIBJI, temas bíblicos e links oficiais da CBB. |
| `app.js` | Motor de geração da grade curricular, escala automática de revezamento docente por aula, validação de datas, persistência local (`localStorage`), exportação `.json` e integração com WhatsApp. |
| `FUNCIONALIDADES.md` | Documentação completa de todas as funcionalidades do sistema. |
| `LEIA-ME.txt` | Guia rápido de abertura e uso offline no navegador. |

---

## Fluxo das 9 Etapas

1. **Etapa 1 — Boas-Vindas:** Apresentação institucional do Planejador Curricular EBD 2027 da PIBJI.
2. **Etapa 2 — Professor Titular & Sala:** Identificação do(a) professor(a) responsável, escolha da classe/sala, regime de atuação principal e importação de grade salva (`.json`).
3. **Etapa 3 — Cadastro de Outros Professores da Sala (Tela Específica):** Tela dedicada exclusivamente ao cadastro dos demais professores da mesma classe e seus respectivos regimes de revezamento (*Semanal 1x1*, *Quinzenal 2x2*, *Mensal*, *Trimestral*, *Substituto* ou *Auxiliar*), sincronizando automaticamente a escala da sala.
4. **Etapa 4 — Escopo & Perfil Didático:** Definição do horizonte (Anual Completo ou Período Específico), blocos temáticos, profundidade e continuidade de estudos de 2026.
5. **Etapa 5 — Convenção & Eventos PIBJI:** Confirmação de domingos próximos a feriados e gestão de eventos internos da igreja.
6. **Etapa 6 — Estratégia Pedagógica & Devocional:** Seleção e criação personalizada de práticas devocionais e focos temáticos.
7. **Etapa 7 — Radar de Temas Esquecidos & Eixos Trimestrais:** Seleção de lacunas bíblicas e definição dos temas de cada trimestre.
8. **Etapa 8 — Grade Curricular 2027:** Revisão interativa com atribuição de professor por aula, validação de datas, envio direto via WhatsApp, geração de relatórios em PDF e salvamento em `.json`.
9. **Etapa 9 — Links Úteis & Downloads CBB:** Download direto dos documentos oficiais da Convenção Batista Brasileira (`compromisso-facilitador-1t2027.pdf` e `MATRIZ CURRICULAR DA CBB.pdf`).
