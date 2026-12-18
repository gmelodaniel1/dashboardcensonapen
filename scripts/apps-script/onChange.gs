/**
 * Avisa o dashboard NAPeN sempre que a planilha é editada (SPEC §16A.4).
 *
 * Como usar (o passo a passo completo está no guia de configuração):
 *  1. Na planilha: Extensões → Apps Script. Cole este arquivo.
 *  2. Em Configurações do projeto → Propriedades do script, crie:
 *       NAPEN_WEBHOOK_URL     = endereço completo do webhook do dashboard
 *       NAPEN_WEBHOOK_SECRET  = o mesmo valor de NAPEN_WEBHOOK_SECRET do servidor
 *  3. Execute a função instalarGatilho() uma vez e autorize o acesso.
 *
 * A URL e o segredo ficam nas Propriedades do script, NUNCA no código.
 */

/** Gatilho instalável "ao alterar": chamado pelo Google a cada edição da planilha. */
function onChange(e) {
  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('NAPEN_WEBHOOK_URL');
  const secret = props.getProperty('NAPEN_WEBHOOK_SECRET');

  if (!url || !secret) {
    console.error(
      'Defina NAPEN_WEBHOOK_URL e NAPEN_WEBHOOK_SECRET nas Propriedades do script.',
    );
    return;
  }

  try {
    const response = UrlFetchApp.fetch(url, {
      method: 'post',
      headers: { 'x-napen-webhook-secret': secret },
      muteHttpExceptions: true,
    });
    const status = response.getResponseCode();
    if (status !== 200) {
      // Só o código: nunca registre a URL nem o segredo.
      console.error('O dashboard respondeu HTTP ' + status + ' ao aviso de atualização.');
    }
  } catch (error) {
    console.error('Não foi possível avisar o dashboard: ' + error);
  }
}

/** Execute UMA vez: cria o gatilho "ao alterar" desta planilha (e remove duplicatas antigas). */
function instalarGatilho() {
  ScriptApp.getProjectTriggers()
    .filter((trigger) => trigger.getHandlerFunction() === 'onChange')
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));

  ScriptApp.newTrigger('onChange')
    .forSpreadsheet(SpreadsheetApp.getActive())
    .onChange()
    .create();
}
