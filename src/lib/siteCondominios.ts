import { linkWhatsApp } from "@/lib/siteConfig";
import carpe_diem_1 from "@/assets/condominios/carpe-diem-1.webp.asset.json";
import carpe_diem_2 from "@/assets/condominios/carpe-diem-2.webp.asset.json";
import carpe_diem_3 from "@/assets/condominios/carpe-diem-3.webp.asset.json";
import aquarela_da_mata_1 from "@/assets/condominios/aquarela-da-mata-1.webp.asset.json";
import aquarela_da_mata_2 from "@/assets/condominios/aquarela-da-mata-2.webp.asset.json";
import aquarela_da_mata_3 from "@/assets/condominios/aquarela-da-mata-3.webp.asset.json";
import aquarela_dos_poemas_1 from "@/assets/condominios/aquarela-dos-poemas-1.webp.asset.json";
import aquarela_dos_poemas_2 from "@/assets/condominios/aquarela-dos-poemas-2.webp.asset.json";
import aquarela_dos_poemas_3 from "@/assets/condominios/aquarela-dos-poemas-3.webp.asset.json";
import alameda_das_cores_1 from "@/assets/condominios/alameda-das-cores-1.webp.asset.json";
import alameda_das_cores_2 from "@/assets/condominios/alameda-das-cores-2.webp.asset.json";
import alameda_das_cores_3 from "@/assets/condominios/alameda-das-cores-3.webp.asset.json";
import portal_da_mata_1 from "@/assets/condominios/portal-da-mata-1.webp.asset.json";
import portal_da_mata_2 from "@/assets/condominios/portal-da-mata-2.webp.asset.json";
import portal_da_mata_3 from "@/assets/condominios/portal-da-mata-3.webp.asset.json";
import mondrian_1 from "@/assets/condominios/mondrian-1.webp.asset.json";
import mondrian_2 from "@/assets/condominios/mondrian-2.webp.asset.json";
import mondrian_3 from "@/assets/condominios/mondrian-3.webp.asset.json";
import aquarela_das_artes_1 from "@/assets/condominios/aquarela-das-artes-1.webp.asset.json";
import aquarela_das_artes_2 from "@/assets/condominios/aquarela-das-artes-2.webp.asset.json";
import aquarela_das_artes_3 from "@/assets/condominios/aquarela-das-artes-3.webp.asset.json";
import aquarela_brasil_1 from "@/assets/condominios/aquarela-brasil-1.webp.asset.json";
import aquarela_brasil_2 from "@/assets/condominios/aquarela-brasil-2.webp.asset.json";
import aquarela_brasil_3 from "@/assets/condominios/aquarela-brasil-3.webp.asset.json";

export const CONDOMINIOS_SINOP = [
  { nome: "Carpe Diem", cidade: "Sinop", estado: "MT", entregue: true, fotos: [carpe_diem_1.url, carpe_diem_2.url, carpe_diem_3.url] },
  { nome: "Aquarela da Mata", cidade: "Sinop", estado: "MT", entregue: true, fotos: [aquarela_da_mata_1.url, aquarela_da_mata_2.url, aquarela_da_mata_3.url] },
  { nome: "Aquarela dos Poemas", cidade: "Sinop", estado: "MT", entregue: true, fotos: [aquarela_dos_poemas_1.url, aquarela_dos_poemas_2.url, aquarela_dos_poemas_3.url] },
  { nome: "Alameda das Cores", cidade: "Sinop", estado: "MT", entregue: true, fotos: [alameda_das_cores_1.url, alameda_das_cores_2.url, alameda_das_cores_3.url] },
  { nome: "Portal da Mata", cidade: "Sinop", estado: "MT", entregue: true, fotos: [portal_da_mata_1.url, portal_da_mata_2.url, portal_da_mata_3.url] },
  { nome: "Mondrian", cidade: "Sinop", estado: "MT", entregue: true, fotos: [mondrian_1.url, mondrian_2.url, mondrian_3.url] },
  { nome: "Aquarela das Artes", cidade: "Sinop", estado: "MT", entregue: true, fotos: [aquarela_das_artes_1.url, aquarela_das_artes_2.url, aquarela_das_artes_3.url] },
  { nome: "Aquarela Brasil", cidade: "Sinop", estado: "MT", entregue: true, fotos: [aquarela_brasil_1.url, aquarela_brasil_2.url, aquarela_brasil_3.url] },
 ] as const;

export function contatoCondominio(nome: string): string {
  return linkWhatsApp(`Olá! Vi a galeria do ${nome}, em Sinop, na página Terrenos da HR Imóveis e gostaria de saber sobre terrenos nesse empreendimento.`);
}
