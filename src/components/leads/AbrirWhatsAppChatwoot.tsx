import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ExternalLink } from "lucide-react";
import { chatwootConversaUrl } from "@/lib/chatwoot";

/** Abre a conversa do lead no Chatwoot; desativado enquanto o lead não tem conversa. */
export default function AbrirWhatsAppChatwoot({ conversationId }: { conversationId: number | null | undefined }) {
  const url = chatwootConversaUrl(conversationId);
  if (url) {
    return (
      <Button asChild variant="outline" className="w-full">
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4 mr-2" /> Abrir WhatsApp
        </a>
      </Button>
    );
  }
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="block w-full cursor-not-allowed">
            <Button variant="outline" className="w-full pointer-events-none" disabled>
              <ExternalLink className="h-4 w-4 mr-2" /> Abrir WhatsApp
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>Sem conversa no WhatsApp ainda</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
