import { useEffect, useRef, useState } from "react";

interface Props {
  id: string;
  titulo: string;
}

/** Miniatura do tour; o player do YouTube só carrega no clique, em janela escura. */
export default function TourYoutube({ id, titulo }: Props) {
  const [aberto, setAberto] = useState(false);
  const fecharRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    fecharRef.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <>
      <button type="button" className="site-tour" onClick={() => setAberto(true)} aria-label={`Assistir: ${titulo}`}>
        <div className="site-tour-foto">
          <img
            src={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`}
            onError={(e) => {
              const img = e.currentTarget;
              if (img.src.includes("maxresdefault")) img.src = img.src.replace("maxresdefault", "hqdefault");
            }}
            alt=""
            loading="lazy"
          />
          <span className="site-play" />
        </div>
        <p>{titulo}</p>
      </button>

      {aberto && (
        <div
          className="site-video site-tipo"
          role="dialog"
          aria-modal="true"
          aria-label={titulo}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAberto(false);
          }}
        >
          <a
            className="site-video-abrir"
            href={`https://www.youtube.com/watch?v=${id}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            abrir no YouTube
          </a>
          <button
            ref={fecharRef}
            type="button"
            className="site-fechar"
            onClick={() => setAberto(false)}
            aria-label="Fechar vídeo"
          />
          <div className="site-video-quadro">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
              title={titulo}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      )}
    </>
  );
}
