// Mesmo limite do backend (spring.servlet.multipart.max-file-size).
export const TAMANHO_MAXIMO_ARQUIVO = 10 * 1024 * 1024;

export const MENSAGEM_ARQUIVO_GRANDE =
  "O arquivo passa de 10 MB. Reduza o tamanho (ou tire uma foto com menos resolução) e envie de novo.";

export function arquivoGrandeDemais(arquivo) {
  return Boolean(arquivo) && arquivo.size > TAMANHO_MAXIMO_ARQUIVO;
}
