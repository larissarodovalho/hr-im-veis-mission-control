import { useCallback, useEffect, useRef, useState } from "react";
import { imagemOtimizada, IMG_HERO } from "@/lib/imagemOtimizada";
import ControleFotos from "@/components/site/ControleFotos";

interface Props {
  fotos: string[];
  indice: number;
  descricao: string;
  aoMudar: (indice: number) => void;
  aoFechar: () => void;
}

/** Foto ampliada em janela escura, com setas, contador e teclado (Esc, ← e →). */
export default function FotosAmpliadas({ fotos, indice, descricao, aoMudar, aoFechar }: Props) {
  const fecharRef = useRef<HTMLButtonElement>(null);
  const total = fotos.length;
  const [reproduzindo, setReproduzindo] = useState(false);
  const avancar = useCallback(() => {
    if (total > 1) aoMudar((indice + 1) % total);
  }, [indice, total, aoMudar]);

  useEffect(() => {
    fecharRef.current?.focus();
  }, []);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
      if (e.key === "ArrowRight") aoMudar((indice + 1) % total);
      if (e.key === "ArrowLeft") aoMudar((indice - 1 + total) % total);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [indice, total, aoMudar, aoFechar]);

  return (
    <div
      className="site-ampliada site-tipo"
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos de ${descricao}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <p className="site-ampliada-conta" aria-live="polite">
        {indice + 1} de {total}
      </p>
      <button ref={fecharRef} type="button" className="site-fechar" onClick={aoFechar} aria-label="Fechar fotos" />
      {total > 1 && (
        <ControleFotos reproduzindo={reproduzindo} aoAlternar={() => setReproduzindo((valor) => !valor)}
          aoAvancar={avancar} />
      )}
      {total > 1 && (
        <button
          type="button"
          className="site-seta site-seta-anterior"
          onClick={() => aoMudar((indice - 1 + total) % total)}
          aria-label="Foto anterior"
        />
      )}
      <img src={imagemOtimizada(fotos[indice], IMG_HERO)} alt={`${descricao}, foto ${indice + 1}`} />
      {total > 1 && (
        <button
          type="button"
          className="site-seta site-seta-proxima"
          onClick={() => aoMudar((indice + 1) % total)}
          aria-label="Próxima foto"
        />
      )}
    </div>
  );
}
