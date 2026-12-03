import { type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { SITE_CONTATOS, montarLeadDoSite, type DadosContato } from "@/lib/siteConfig";

const esquema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome.").max(100),
  telefone: z.string().trim().min(8, "Informe um telefone válido.").max(20),
  email: z.union([z.literal(""), z.string().trim().email("Confira o e-mail informado.").max(160)]),
  mensagem: z.string().trim().max(1000),
});

interface Props {
  /** Nome da página de origem, anotado no lead (ex.: "página inicial"). */
  pagina: string;
}

/** Formulário do site: grava o contato como lead no CRM para a equipe retornar. */
export default function FormularioContato({ pagina }: Props) {
  const envio = useMutation({
    mutationFn: async (dados: DadosContato) => {
      const validado = esquema.safeParse(dados);
      if (!validado.success) throw new Error(validado.error.errors[0]?.message ?? "Confira os campos.");
      const { error } = await supabase.from("leads").insert(montarLeadDoSite(validado.data as DadosContato, pagina) as any);
      if (error) throw new Error("Não foi possível enviar agora. Tente novamente em instantes.");
    },
  });

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    envio.mutate({
      nome: String(d.get("nome") ?? ""),
      telefone: String(d.get("telefone") ?? ""),
      email: String(d.get("email") ?? ""),
      mensagem: String(d.get("mensagem") ?? ""),
    });
  };

  if (envio.isSuccess) {
    return (
      <p className="site-vazio" role="status">
        Mensagem enviada. Nossa equipe entra em contato em breve.
      </p>
    );
  }

  return (
    <form className="site-form" onSubmit={enviar}>
      <div className="site-form-linha">
        <input name="nome" type="text" placeholder="nome" aria-label="nome" autoComplete="name" maxLength={100} required />
        <input name="email" type="email" placeholder="e-mail" aria-label="e-mail" autoComplete="email" maxLength={160} />
        <input
          name="telefone"
          type="tel"
          placeholder="telefone"
          aria-label="telefone"
          autoComplete="tel"
          maxLength={20}
          required
        />
      </div>
      <textarea name="mensagem" placeholder="mensagem" aria-label="mensagem" maxLength={1000} />
      <label className="site-politica">
        <input type="checkbox" required />
        <span>
          Li e concordo com a{" "}
          <a href={SITE_CONTATOS.privacidadeUrl} target="_blank" rel="noopener noreferrer">
            política de privacidade
          </a>
        </span>
      </label>
      {envio.isError && (
        <p className="site-form-aviso" role="alert">
          {(envio.error as Error).message}
        </p>
      )}
      <div className="site-mais">
        <button type="submit" className="site-link" disabled={envio.isPending}>
          {envio.isPending ? "enviando" : "enviar"}
        </button>
      </div>
    </form>
  );
}
