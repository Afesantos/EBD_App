# Plano e registro de testes — Reconstrução EBD PIBJI 2027

## Etapas de verificação

1. **Integridade estática:** sintaxe de `app.js`, `data.js` e `sw.js`; IDs duplicados; arquivos referenciados no HTML.
2. **Inicialização:** carga da base curricular, sete painéis, estado inicial e renderização das listas.
3. **Calendário:** 52 domingos, datas em domingo, escopo anual/personalizado e exclusão de domingos `hasClass=false` da contagem.
4. **Geração automática:** continuidade, temas fixos, temas trimestrais, distribuição espaçada de flexíveis e preenchimento da sequência-base.
5. **Geração manual:** criação de vagas sem preencher temas automaticamente e edição dos campos na revisão.
6. **Persistência e migração:** salvamento local, exportação/importação JSON e recuperação segura de snapshot com quantidade de domingos diferente.
7. **Revisão e saída:** alertas de completude, edição dos campos, WhatsApp e impressão/PDF.

## Como executar a suíte no navegador

Abra `index.html?test=1`. A suíte embutida testa as regras centrais e exibe um painel com o resultado. Os testes usam estado de demonstração e devem ser executados em perfil/navegador de teste, não no perfil que contém dados reais.

## Limites

A suíte automatizada não substitui testes manuais de impressão em diferentes navegadores, instalação PWA em HTTPS, importação de arquivos de diferentes versões nem validação dos links externos. Esses itens devem ser conferidos antes de publicar a aplicação para a equipe.

## Resultado da última execução

- `node --check app.js`, `data.js`, `sw.js`, `tests.js` e `run-tests-node.cjs`: todos aprovados.
- Testes funcionais com VM Node.js e DOM simulado: **23 aprovados / 0 falhas**.
- HTML: 75 IDs verificados, nenhum duplicado; todos os scripts locais referenciados existem.
- Integridade do pacote ZIP: verificada após a compactação.
- Não foi possível concluir automação em navegador gráfico real neste ambiente; a verificação visual/interativa final deve ser feita em Chrome/Edge/Firefox após extrair o pacote.
