import { useEffect } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  reproduzindo: boolean;
  aoAlternar: () => void;
  aoAvancar: () => void;
  suspenso?: boolean;
}

export default function ControleFotos({ reproduzindo, aoAlternar, aoAvancar, suspenso = false }: Props) {
  useEffect(() => {
    if (!reproduzindo || suspenso) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) aoAvancar();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [reproduzindo, suspenso, aoAvancar]);

  const rotulo = reproduzindo ? "Pausar fotos" : "Reproduzir fotos";
  return (
    <Button type="button" variant="ghost" size="icon" className="site-fotos-play"
      onClick={aoAlternar} aria-label={rotulo} title={rotulo} aria-pressed={reproduzindo}>
      {reproduzindo ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
    </Button>
  );
}