import { useEffect, useState } from "react";
import { urlLocalDoDocumento } from "../services/documentosService.js";

export function useImagemDoDocumento(idDocumento) {
  const [imagem, setImagem] = useState({ id: null, url: null });

  useEffect(() => {
    if (!idDocumento) return undefined;
    let ativo = true;
    let url = null;

    urlLocalDoDocumento(idDocumento)
      .then((local) => {
        url = local;
        if (ativo) setImagem({ id: idDocumento, url: local });
        else URL.revokeObjectURL(local);
      })
      .catch(() => {
        if (ativo) setImagem({ id: idDocumento, url: null });
      });

    return () => {
      ativo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [idDocumento]);

  const pronta = imagem.id === idDocumento;
  return {
    url: pronta ? imagem.url : null,
    carregando: Boolean(idDocumento) && !pronta,
  };
}

export default useImagemDoDocumento;
