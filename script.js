const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzxmEGUxSuI5m6Nof2t2vtPcr4iVFt2sNG_USBdsaNh4yAF4xOKuC5NqM4B_vTgDbQh/exec";

const form = document.getElementById("form-gasto");
const campoData = document.getElementById("data");
const campoMapa = document.getElementById("mapa");
const campoNotaFiscal = document.getElementById("notaFiscal");
const campoValor = document.getElementById("valor");
const campoDescricao = document.getElementById("descricao");
const mensagem = document.getElementById("mensagem");
const botaoSalvar = document.getElementById("btn-salvar");

function preencherDataAtual() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  campoData.value = `${ano}-${mes}-${dia}`;
}

function mostrarMensagem(texto, tipo = "info") {
  mensagem.textContent = texto;
  mensagem.className = `mensagem ${tipo}`;
}

function obterCategoriaSelecionada() {
  const categoria = document.querySelector('input[name="categoria"]:checked');
  return categoria ? categoria.value : "";
}

function obterLocalizacaoAtual() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocalizacao nao suportada neste navegador."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const link = `https://www.google.com/maps?q=${lat},${lng}`;

        campoMapa.value = link;
        resolve(link);
      },
      () => reject(new Error("Permita o uso da localizacao para registrar o gasto.")),
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  });
}

function arquivoParaBase64(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo) {
      resolve(null);
      return;
    }

    const leitor = new FileReader();

    leitor.onload = () => {
      const resultado = leitor.result;
      const base64 = resultado.split(",")[1];

      resolve({
        nome: arquivo.name,
        tipo: arquivo.type,
        base64,
      });
    };

    leitor.onerror = () => reject(new Error("Erro ao ler a nota fiscal."));
    leitor.readAsDataURL(arquivo);
  });
}

function validarValor() {
  const valor = Number(campoValor.value);

  if (!Number.isFinite(valor)) {
    throw new Error("Informe um valor numerico.");
  }

  if (valor > 1000) {
    throw new Error("O valor nao pode ser maior que 1000.");
  }

  if (valor < 0) {
    throw new Error("O valor nao pode ser negativo.");
  }
}

async function enviarGasto(evento) {
  evento.preventDefault();

  if (!APPS_SCRIPT_URL.startsWith("https://script.google.com/macros/s/")) {
    mostrarMensagem("Cole a URL do seu Apps Script no arquivo script.js.", "erro");
    return;
  }

  botaoSalvar.disabled = true;
  botaoSalvar.textContent = "Enviando...";
  mostrarMensagem("Registrando gasto...");

  try {
    validarValor();

    mostrarMensagem("Obtendo localizacao...");
    const mapa = await obterLocalizacaoAtual();
    const notaFiscal = await arquivoParaBase64(campoNotaFiscal.files[0]);
    const categoria = obterCategoriaSelecionada();
    const descricao = campoDescricao.value.trim();
    const descricaoComCategoria = `[${categoria}] ${descricao}`.trim();

    const gasto = {
      data: campoData.value,
      mapa,
      descricao: descricaoComCategoria,
      valor: campoValor.value,
      imagem: notaFiscal ? notaFiscal.base64 : "",
      tipo: notaFiscal ? notaFiscal.tipo : "",
      nome: notaFiscal ? notaFiscal.nome : "",
    };

    const resposta = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify(gasto),
    });

    const textoResposta = await resposta.text();

    if (!textoResposta) {
      throw new Error("O Apps Script respondeu vazio. Verifique se o Web App foi publicado como /exec e se a funcao doPost retorna JSON.");
    }

    let retorno;

    try {
      retorno = JSON.parse(textoResposta);
    } catch {
      throw new Error("O Apps Script nao retornou JSON valido. Resposta recebida: " + textoResposta.slice(0, 120));
    }

    if (retorno.status !== "ok") {
      throw new Error(retorno.mensagem || retorno.erro || "O Apps Script nao confirmou o registro.");
    }

    form.reset();
    preencherDataAtual();
    mostrarMensagem("Gasto registrado com sucesso.", "sucesso");
  } catch (erro) {
    mostrarMensagem(erro.message || "Erro ao registrar gasto.", "erro");
  } finally {
    botaoSalvar.disabled = false;
    botaoSalvar.textContent = "Registrar gasto";
  }
}

form.addEventListener("submit", enviarGasto);
preencherDataAtual();
