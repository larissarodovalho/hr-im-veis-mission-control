import { linkWhatsApp } from "@/lib/siteConfig";

interface Props {
  /** Mensagem que já vai escrita na conversa, para a equipe saber de onde o contato veio. */
  mensagem: string;
}

/** Contato do site: um único link que abre a conversa no WhatsApp oficial. */
export default function ContatoWhatsapp({ mensagem }: Props) {
  return (
    <div className="site-mais">
      <a href={linkWhatsApp(mensagem)} target="_blank" rel="noopener noreferrer" className="site-link">
        chamar no whatsapp
      </a>
    </div>
  );
}
