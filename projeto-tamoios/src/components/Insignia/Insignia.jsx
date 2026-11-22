import { useState } from "react";

import { useImagemDoDocumento } from "../../hooks/useImagemDoDocumento.js";
import styles from "../../styles/insignia.module.css";

export function Insignia({ idInsignia = null, link, alt, className }) {
  const { url, carregando: baixando } = useImagemDoDocumento(idInsignia);
  const src = url ?? (baixando ? null : link);
  const [carregada, setCarregada] = useState(null);
  const [semImagem, setSemImagem] = useState(null);

  const falhou = !baixando && (!src || semImagem === src);
  const carregando = baixando || (!falhou && carregada !== src);

  return (
    <div className={className}>
      {src && !falhou && (
        <img
          src={src}
          alt={alt}
          hidden={carregando}
          onLoad={() => setCarregada(src)}
          onError={() => setSemImagem(src)}
        />
      )}

      {carregando && (
        <span
          className={styles.carregando}
          role="status"
          aria-label="Carregando insígnia"
        />
      )}

      {falhou && <span>—</span>}
    </div>
  );
}

export default Insignia;
