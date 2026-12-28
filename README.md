# PRUMO Radar

Radar de oportunidades de compras públicas no PNCP para o Maranhão, com alertas pelo Telegram e uma página web para consultar editais abertos.

## Como funciona

- `radar.js` consulta a API do PNCP e filtra oportunidades conforme os termos e o limite de valor configurados no código.
- O workflow `.github/workflows/radar.yml` executa o radar em horários programados (07:17, 12:17 e 17:17 no horário de Brasília) ou manualmente pela aba **Actions**.
- `oportunidades.json` e `estado.json` são gerados/atualizados pelo radar e salvos no repositório pelo workflow.
- `index.html`, `app.js` e `style.css` mostram as oportunidades abertas.

## Configuração

1. Em **Settings → Secrets and variables → Actions**, crie os secrets `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID` para o bot e o chat que receberão os avisos.
2. Em **Settings → Actions → General → Workflow permissions**, permita que os workflows gravem no repositório (**Read and write permissions**).
3. Execute **Actions → Radar de licitacoes → Run workflow** para a primeira coleta. O radar também roda automaticamente nos horários definidos.
4. Para publicar a página, abra **Settings → Pages** e configure a publicação a partir da branch `main`, pasta `/ (root)`. Depois de publicada, a página estará disponível pelo endereço fornecido pelo GitHub Pages.

O painel avisa quando os dados têm mais de 24 horas. Se ainda não houver uma coleta, ele informa que o radar precisa ser executado.

## Execução local

Requer Node.js 18 ou superior. Para rodar o coletor com notificações, defina `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID` no ambiente e execute:

```sh
node radar.js
```

A página pode ser servida localmente com qualquer servidor HTTP estático na raiz do projeto.
