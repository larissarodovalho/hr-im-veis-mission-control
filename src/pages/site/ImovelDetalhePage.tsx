import { useParams, Link } from "react-router-dom";
import { imagemOtimizada, srcSetOtimizado, IMG_THUMB, IMG_HERO } from "@/lib/imagemOtimizada";
import { useRef, useEffect, useState } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { MapPin, BedDouble, Bath, Car, Maximize2, ArrowLeft, ArrowUpRight, Home, Phone, MessageCircle, ChevronLeft, ChevronRight, X, Images } from "lucide-react";

import { createWhatsAppUrl, openWhatsApp } from "@/lib/whatsapp";
import { ScrollSection } from "@/components/site/MotionSections";
import { supabase } from "@/integrations/supabase/client";

function mapImovelFromDb(row: any) {
  const areaTotal = row.area_total != null ? `${Number(row.area_total).toLocaleString("pt-BR")} m²` : null;
  const areaConstruida = row.area_construida != null ? `${Number(row.area_construida).toLocaleString("pt-BR")} m²` : null;
  const areaUtil = row.area_util != null ? `${Number(row.area_util).toLocaleString("pt-BR")} m²` : null;
  return {
    id: row.id,
    codigo: row.codigo || `HR-${String(row.id).slice(0, 6).toUpperCase()}`,
    nome: row.titulo,
    tipo: row.tipo,
    status: row.status,
    valor: Number(row.valor ?? 0),
    quartos: row.quartos ?? 0,
    banheiros: row.banheiros ?? 0,
    vagas: row.vagas ?? 0,
    area: areaUtil ?? areaConstruida ?? areaTotal ?? "—",
    area_total: areaTotal,
    area_construida: areaConstruida,
    descricao: row.descricao ?? "",
    caracteristicas: Array.isArray(row.caracteristicas) ? row.caracteristicas : [],
    fotos: row.fotos ?? [],
    imagem: row.fotos?.[0] ?? null,
    endereco: {
      bairro: row.bairro ?? "",
      condominio: row.complemento ?? "",
      cidade: row.cidade ?? "",
      estado: row.estado ?? "",
    },
  };
}

import casaLuxo1 from "@/assets/imoveis/casa-luxo-1.jpg";
import casaLuxo2 from "@/assets/imoveis/casa-luxo-2.jpg";
import casaLuxo3 from "@/assets/imoveis/casa-luxo-3.jpg";
import terreno1 from "@/assets/imoveis/terreno-1.jpg";
import terreno2 from "@/assets/imoveis/terreno-2.jpg";
import cobertura1 from "@/assets/imoveis/cobertura-1.jpg";
import sobrado1 from "@/assets/imoveis/sobrado-1.jpg";
import mansao1 from "@/assets/imoveis/mansao-1.jpg";

const casaImages = [casaLuxo1, casaLuxo2, casaLuxo3, mansao1];
const terrenoImages = [terreno1, terreno2];

function getImageForImovel(id: string, tipo: string): string {
  const numId = parseInt(id) || 0;
  if (tipo === "Terreno") return terrenoImages[numId % terrenoImages.length];
  if (tipo === "Cobertura") return cobertura1;
  if (tipo === "Sobrado") return sobrado1;
  return casaImages[numId % casaImages.length];
}

import { formatBRL } from "@/lib/format";
function formatPrice(valor: number) {
  return formatBRL(valor, { dash: false });
}

const ease = [0.16, 1, 0.3, 1] as [number, number, number, number];
const smoothEase = [0.25, 0.4, 0.25, 1] as [number, number, number, number];

export default function ImovelDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const [imovel, setImovel] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const heroRef = useRef(null);
  // A foto de capa só existe depois de o imóvel carregar; antes disso não há o que acompanhar na rolagem.
  const { scrollYProgress: heroScroll } = useScroll({
    target: !loading && imovel ? heroRef : undefined,
    offset: ["start start", "end start"],
  });
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const heroOpacity = useTransform(heroScroll, [0, 0.5], [1, 0]);
  const heroScale = useTransform(heroScroll, [0, 0.5], [1, 1.08]);
  const heroTextY = useTransform(heroScroll, [0, 0.5], [0, 80]);


  useEffect(() => {
    if (!id) { setLoading(false); return; }
    const load = () => {
      (supabase.from("imoveis_public" as any).select("*").eq("id", id).maybeSingle() as any).then(({ data }: { data: any }) => {
        setImovel(data ? mapImovelFromDb(data) : null);
        setLoading(false);
      });
    };
    load();
    const channel = supabase
      .channel(`imovel-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "imoveis", filter: `id=eq.${id}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActivePhoto((i) => {
        const n = Array.isArray(imovel?.fotos) ? imovel.fotos.length : 1;
        return n > 0 ? (i + 1) % n : 0;
      });
      if (e.key === "ArrowLeft") setActivePhoto((i) => {
        const n = Array.isArray(imovel?.fotos) ? imovel.fotos.length : 1;
        return n > 0 ? (i - 1 + n) % n : 0;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, imovel]);

  if (loading) {
    return <div className="min-h-screen bg-[#050505] flex items-center justify-center text-white/40 text-sm">Carregando…</div>;
  }

  if (!imovel) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-extralight text-white/80 mb-6"
          >
            Imóvel não encontrado
          </motion.h1>
          <Link to="/imoveis" className="text-sm text-white/40 hover:text-white/70 transition-colors underline underline-offset-4">
            Voltar para imóveis
          </Link>
        </div>
      </div>
    );
  }

  const fotos: string[] = Array.isArray(imovel.fotos) && imovel.fotos.length > 0
    ? imovel.fotos
    : [getImageForImovel(imovel.id, imovel.tipo)];
  const safeIdx = Math.min(activePhoto, fotos.length - 1);
  const image = fotos[safeIdx];
  const imageGaleria = imagemOtimizada(image, IMG_HERO);
  const prevPhoto = () => setActivePhoto((i) => (i - 1 + fotos.length) % fotos.length);
  const nextPhoto = () => setActivePhoto((i) => (i + 1) % fotos.length);
  const specs = [
    ...(imovel.area_total ? [{ icon: Maximize2, label: "Área total", value: imovel.area_total }] : []),
    ...(imovel.area_construida ? [{ icon: Maximize2, label: "Área construída", value: imovel.area_construida }] : []),
    ...(imovel.quartos > 0 ? [{ icon: BedDouble, label: "Quartos", value: `${imovel.quartos}` }] : []),
    ...(imovel.banheiros > 0 ? [{ icon: Bath, label: "Banheiros", value: `${imovel.banheiros}` }] : []),
    ...(imovel.vagas > 0 ? [{ icon: Car, label: "Vagas", value: `${imovel.vagas}` }] : []),
  ];

  const enderecoCompleto = [
    imovel.endereco.condominio || imovel.endereco.bairro,
    `${imovel.endereco.cidade} - ${imovel.endereco.estado}`,
  ].filter(Boolean).join(" · ");

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* ─── Hero — main photo with gallery controls ─── */}
      <section ref={heroRef} className="relative h-[60vh] overflow-hidden mt-20 group">
        <motion.div className="absolute inset-0" style={{ scale: heroScale }}>
          <AnimatePresence mode="wait">
            <motion.img
              key={image}
              src={imageGaleria}
              srcSet={srcSetOtimizado(image, [1280, 1920, 2500])}
              sizes="100vw"
              alt={imovel.nome}
              decoding="async"
              className="w-full h-full object-cover cursor-zoom-in"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              onClick={() => setLightboxOpen(true)}
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/30 to-black/10 pointer-events-none" />
        </motion.div>

        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 119px, rgba(255,255,255,0.15) 120px)" }}
        />

        {/* Back link */}
        <motion.div
          style={{ opacity: heroOpacity }}
          className="absolute top-24 left-6 z-10"
        >
          <Link
            to="/imoveis"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-white/80 hover:text-white transition-all duration-300 backdrop-blur-md bg-black/40 px-5 py-2.5 rounded-full border border-white/20 hover:border-white/40 hover:bg-black/60 shadow-lg"
          >
            <ArrowLeft className="h-3 w-3" />
            Voltar
          </Link>
        </motion.div>

        {/* Gallery controls — only when 2+ photos */}
        {fotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              aria-label="Foto anterior"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/40 hover:bg-black/70 border border-white/15 backdrop-blur-md flex items-center justify-center text-white/80 hover:text-white transition opacity-0 group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              aria-label="Próxima foto"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 h-11 w-11 rounded-full bg-black/40 hover:bg-black/70 border border-white/15 backdrop-blur-md flex items-center justify-center text-white/80 hover:text-white transition opacity-0 group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-6 right-6 z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.18em] bg-black/50 hover:bg-black/70 border border-white/15 backdrop-blur-md text-white/85 hover:text-white transition"
            >
              <Images className="h-3.5 w-3.5" />
              {safeIdx + 1} / {fotos.length}
            </button>
          </>
        )}
      </section>

      {/* ─── Thumbnails strip ─── */}
      {fotos.length > 1 && (
        <div className="border-t border-white/[0.04] bg-black/40">
          <div className="max-w-7xl mx-auto px-6 py-4 overflow-x-auto scrollbar-hide">
            <div className="flex gap-2">
              {fotos.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => setActivePhoto(i)}
                  className={`relative shrink-0 h-16 w-24 rounded-md overflow-hidden border transition-all ${
                    i === safeIdx
                      ? "border-white/70 ring-2 ring-white/30"
                      : "border-white/10 opacity-60 hover:opacity-100"
                  }`}
                  aria-label={`Ver foto ${i + 1}`}
                >
                  <img src={imagemOtimizada(src, IMG_THUMB)} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Lightbox ─── */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setLightboxOpen(false); }}
              className="absolute top-6 right-6 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
            {fotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                  className="absolute left-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                  className="absolute right-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white transition"
                  aria-label="Próxima foto"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.2em] text-white/60">
                  {safeIdx + 1} / {fotos.length}
                </div>
              </>
            )}
            <AnimatePresence mode="wait">
              <motion.img
                key={image}
                src={image}
                alt={imovel.nome}
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="max-h-[88vh] max-w-[92vw] object-contain"
              />
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>


      {/* ─── Info Section: Title, Price, Specs, Description, Location ─── */}
      <ScrollSection className="py-6 sm:py-8" index={1}>
        <div className="max-w-7xl mx-auto px-6 relative z-20">
          {/* Badges */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease }}
            className="flex items-center gap-2 mb-4"
          >
            <span className="px-2.5 py-1 rounded-lg text-[9px] font-semibold uppercase tracking-wider bg-white/10 text-white/60 border border-white/10">
              {imovel.tipo}
            </span>
            <span className={`px-2.5 py-1 rounded-lg text-[9px] font-semibold uppercase tracking-wider ${
              imovel.status === "Disponível"
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/20"
                : "bg-amber-500/15 text-amber-300 border border-amber-400/20"
            }`}>
              {imovel.status}
            </span>
            <span className="px-2 py-1 rounded-lg text-[9px] font-mono text-white/60 bg-black/30 border border-white/[0.06]">
              {imovel.codigo}
            </span>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.1, ease }}
            className="text-2xl sm:text-3xl lg:text-4xl font-extralight tracking-[-0.02em] leading-[1.15] mb-2"
          >
            {imovel.nome}
          </motion.h1>

          {/* Location inline */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex items-center gap-1.5 text-white/50 mb-8"
          >
            <MapPin className="h-4 w-4" />
            <span className="text-base font-normal">{enderecoCompleto}</span>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left column */}
            <div className="lg:col-span-2">
              {/* Price */}
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                whileInView={{ opacity: 1, width: 36 }}
                viewport={{ margin: "-40px" }}
                transition={{ duration: 1, ease }}
                className="h-[1px] bg-gradient-to-r from-amber-300/40 to-transparent mb-4"
              />
              <p className="text-xs uppercase tracking-[0.4em] text-white/60 font-normal mb-2">Valor</p>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ margin: "-40px" }}
                transition={{ duration: 0.8, ease }}
                className="text-3xl sm:text-4xl font-extralight tracking-[-0.02em] mb-8"
              >
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200/90 to-amber-100/70">
                  {formatPrice(imovel.valor)}
                </span>
              </motion.h2>

              {/* Specs grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-[1px] bg-white/[0.04] rounded-xl overflow-hidden mb-8">
                {specs.map((spec, i) => (
                  <motion.div
                    key={spec.label}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08, duration: 0.5, ease }}
                    className="flex flex-col items-center gap-2 py-6 bg-[#050505] hover:bg-white/[0.02] transition-all duration-500"
                  >
                    <spec.icon className="h-5 w-5 text-amber-300/50" />
                    <span className="text-2xl font-light text-white/90">{spec.value}</span>
                    <span className="text-xs uppercase tracking-[0.3em] text-white/60">{spec.label}</span>
                  </motion.div>
                ))}
              </div>

              {/* Description */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-1 h-3 bg-gradient-to-b from-amber-300/40 to-transparent rounded-full" />
                  <p className="text-xs uppercase tracking-[0.4em] text-white/60 font-normal">Sobre o imóvel</p>
                </div>
                <motion.p
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ margin: "-40px" }}
                  transition={{ duration: 0.6, ease: smoothEase }}
                  className="text-lg text-white/70 leading-[1.8] font-normal"
                >
                  {imovel.descricao}
                </motion.p>
              </div>

              {/* Características */}
              {imovel.caracteristicas.length > 0 && (
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1 h-3 bg-gradient-to-b from-amber-300/40 to-transparent rounded-full" />
                    <p className="text-xs uppercase tracking-[0.4em] text-white/60 font-normal">Características</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {imovel.caracteristicas.map((c: string, i: number) => (
                      <motion.span
                        key={c}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.03, duration: 0.4, ease }}
                        className="text-sm font-normal text-white/80 border border-white/15 rounded-full px-3 py-1.5 bg-white/[0.03]"
                      >
                        {c}
                      </motion.span>
                    ))}
                  </div>
                </div>
              )}

              {/* Location */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-1 h-3 bg-gradient-to-b from-amber-300/40 to-transparent rounded-full" />
                  <p className="text-xs uppercase tracking-[0.4em] text-white/60 font-normal">Localização</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { label: "Bairro", value: imovel.endereco.bairro },
                    ...(imovel.endereco.condominio ? [{ label: "Condomínio", value: imovel.endereco.condominio }] : []),
                    { label: "Cidade", value: `${imovel.endereco.cidade} - ${imovel.endereco.estado}` },
                  ].map((item, i) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.08, duration: 0.5, ease }}
                    >
                      <span className="text-xs uppercase tracking-[0.3em] text-white/30 block mb-1">{item.label}</span>
                      <p className="text-lg font-normal text-white/70">{item.value}</p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right — CTA sidebar */}
            <div className="space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.15, ease }}
                className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-6 space-y-5 hover:border-white/[0.1] transition-all duration-500"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300/20 to-amber-500/10 flex items-center justify-center border border-amber-300/10">
                    <Home className="h-4 w-4 text-amber-300/60" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white/60">Interessado?</p>
                    <p className="text-[10px] text-white/50 font-light">Fale com nosso consultor</p>
                  </div>
                </div>

                <motion.a
                  href={createWhatsAppUrl(`Olá! Tenho interesse no imóvel ${imovel.codigo} - ${imovel.nome}`)}
                  onClick={(event) => openWhatsApp(event, `Olá! Tenho interesse no imóvel ${imovel.codigo} - ${imovel.nome}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="group flex items-center justify-center gap-2 w-full py-3 rounded-full text-[10px] font-medium tracking-[0.15em] uppercase bg-white text-black hover:bg-amber-50 transition-all duration-500"
                >
                  Solicitar visita
                  <ArrowUpRight className="h-3 w-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
                </motion.a>

                <motion.a
                  href={createWhatsAppUrl(`Olá, tudo bem? Quero falar com um corretor de imóveis sobre o imóvel ${imovel.codigo}.`)}
                  onClick={(event) => openWhatsApp(event, `Olá, tudo bem? Quero falar com um corretor de imóveis sobre o imóvel ${imovel.codigo}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center justify-center gap-2 w-full py-3 rounded-full text-[10px] font-medium tracking-[0.1em] uppercase bg-white/[0.04] border border-white/[0.08] text-white/60 hover:bg-white/[0.08] hover:text-white/60 hover:border-white/15 transition-all duration-500"
                >
                  <MessageCircle className="h-3 w-3" />
                  Pedir informações
                </motion.a>
              </motion.div>

              {/* Quick details */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2, ease }}
                className="rounded-2xl bg-white/[0.02] border border-white/[0.06] p-6 hover:border-white/[0.1] transition-all duration-500"
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-3 bg-gradient-to-b from-amber-300/40 to-transparent rounded-full" />
                  <h3 className="text-xs font-medium text-white/60 uppercase tracking-[0.3em]">Detalhes</h3>
                </div>
                {[
                  { label: "Código", value: imovel.codigo },
                  { label: "Tipo", value: imovel.tipo },
                  { label: "Status", value: imovel.status },
                  ...(imovel.area_total ? [{ label: "Área total", value: imovel.area_total }] : []),
                  ...(imovel.area_construida ? [{ label: "Área construída", value: imovel.area_construida }] : []),
                  ...(imovel.quartos > 0 ? [{ label: "Quartos", value: `${imovel.quartos}` }] : []),
                  ...(imovel.banheiros > 0 ? [{ label: "Banheiros", value: `${imovel.banheiros}` }] : []),
                  ...(imovel.vagas > 0 ? [{ label: "Vagas", value: `${imovel.vagas}` }] : []),
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04, duration: 0.3 }}
                    className="flex items-center justify-between py-2.5 border-b border-white/[0.04] last:border-0"
                  >
                    <span className="text-xs text-white/50 font-normal">{item.label}</span>
                    <span className="text-xs text-white/70 font-medium">{item.value}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      </ScrollSection>

      {/* ─── Bottom CTA ─── */}
      <ScrollSection className="py-8 sm:py-12 md:-mt-8" index={2}>
        <div className="max-w-7xl mx-auto px-6 relative z-20 text-center">
          <motion.div
            initial={{ opacity: 0, width: 0 }}
            whileInView={{ opacity: 1, width: 48 }}
            viewport={{ margin: "-40px" }}
            transition={{ duration: 1.2, ease }}
            className="h-[1px] bg-gradient-to-r from-transparent via-amber-300/40 to-transparent mx-auto mb-8"
          />

          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.2em" }}
            whileInView={{ opacity: 1, letterSpacing: "0.5em" }}
            viewport={{ margin: "-40px" }}
            transition={{ duration: 1.2, ease }}
            className="text-[11px] uppercase text-white/45 font-light mb-8"
          >
            Agende uma visita
          </motion.p>

          <motion.h2
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ margin: "-80px" }}
            transition={{ duration: 1.2, delay: 0.1, ease }}
            className="text-3xl sm:text-4xl lg:text-5xl font-extralight leading-[1.12] tracking-[-0.02em] mb-4"
          >
            Este imóvel chamou sua{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200/90 to-amber-100/70 font-light italic inline-block pr-[0.15em]">
              atenção?
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ margin: "-40px" }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-base text-white/60 font-light mb-10 max-w-md mx-auto leading-[1.8]"
          >
            Entre em contato e agende uma visita exclusiva com nosso consultor.
          </motion.p>

          <motion.a
            href={createWhatsAppUrl(`Olá! Gostaria de agendar uma visita ao imóvel ${imovel.codigo} - ${imovel.nome}`)}
            onClick={(event) => openWhatsApp(event, `Olá! Gostaria de agendar uma visita ao imóvel ${imovel.codigo} - ${imovel.nome}`)}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ margin: "-40px" }}
            transition={{ duration: 0.8, delay: 0.5 }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="group inline-flex items-center gap-3 px-9 py-3.5 rounded-full bg-white text-black text-[11px] font-medium tracking-[0.15em] uppercase hover:bg-amber-50 transition-all duration-500"
          >
            Falar com consultor
            <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-1 group-hover:-translate-y-0.5 transition-transform duration-300" />
          </motion.a>
        </div>
      </ScrollSection>

      {/* Bottom spacer */}
      <div className="h-24" />
    </div>
  );
}
