const SHEET_NAME = "saida";
const FOLDER_ID = "1-Sa7Y77211fx3FZ4gkLkPK9tN5a5WZcG";

function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      throw new Error('A aba "saida" nao foi encontrada.');
    }

    const dados = JSON.parse(e.postData.contents);

    let fileUrl = "";

    if (dados.imagem) {
      const blob = Utilities.newBlob(
        Utilities.base64Decode(dados.imagem),
        dados.tipo,
        dados.nome
      );

      const pasta = DriveApp.getFolderById(FOLDER_ID);
      const arquivo = pasta.createFile(blob);

      fileUrl = arquivo.getUrl();
    }

    sheet.appendRow([
      dados.data || "",
      dados.mapa || "",
      dados.descricao || "",
      dados.valor || "",
      fileUrl,
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (erro) {
    return ContentService
      .createTextOutput(JSON.stringify({
        status: "erro",
        mensagem: erro.message,
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
