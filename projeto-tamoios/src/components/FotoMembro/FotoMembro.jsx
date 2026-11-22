import { Avatar } from "../Avatar/Avatar.jsx";
import { FotoEnquadrada } from "../FotoEnquadrada/FotoEnquadrada.jsx";
import { useImagemDoDocumento } from "../../hooks/useImagemDoDocumento.js";

export function FotoMembro({ membro, documento, tamanho = 32 }) {
  const { url } = useImagemDoDocumento(documento?.idDocumento ?? null);

  if (!url) {
    return (
      <Avatar nome={membro.nome} tamanho={tamanho} inativo={!membro.ativo} />
    );
  }

  return (
    <FotoEnquadrada
      url={url}
      alt={`Foto de ${membro.nome}`}
      enquadramento={documento}
      tamanho={tamanho}
    />
  );
}

export default FotoMembro;
