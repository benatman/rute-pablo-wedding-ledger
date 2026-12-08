import type { ImportInvitation } from "./guest-import";

/**
 * Lista oficial de convidados (Rute & Pablo, 21.05.2027): 49 convites, 134 pessoas.
 * Origem: estrutura extraída e conferida pelos noivos a partir de "Convidados - RUTE e PABLO.pdf".
 * Contém apenas o vínculo nome-convite. Categoria/idade e mesa não vieram na estrutura e
 * ficam em branco; para importá-las depois, acrescente `category` e `table_label` na pessoa
 * (ou no convite) e rode a importação de novo: só campos vazios são preenchidos.
 * As 8 confirmações do relatório antigo NÃO fazem parte destes dados.
 * Nomes e grafias estão exatamente como no original. Não corrigir aqui sem pedido dos noivos.
 */
// prettier-ignore
export const OFFICIAL_GUEST_LIST: readonly ImportInvitation[] = [
  { number: 1, group_name: "MARCOS E ADRIANA", members: [{ full_name: "ADRIANA" }, { full_name: "MARCOS" }] },
  { number: 2, group_name: "BRUNO E FAMÍLIA", members: [{ full_name: "AGHATA" }, { full_name: "BRUNO" }, { full_name: "STELLA" }, { full_name: "YASMIN" }] },
  { number: 3, group_name: "MARCILENE E ALEX", members: [{ full_name: "ALEX" }, { full_name: "MARCILENE" }] },
  { number: 4, group_name: "ALINE E FAMÍLIA", members: [{ full_name: "ALINE" }, { full_name: "BIANCA ROCHA" }, { full_name: "DANIELY" }, { full_name: "FÁBIO" }, { full_name: "IGOR" }, { full_name: "RAFAEL ROCHA" }] },
  { number: 5, group_name: "ANA PAULA E FAMÍLIA", members: [{ full_name: "ANA PAULA" }, { full_name: "CRISCIA LAURA" }, { full_name: "EMILY" }, { full_name: "LUCAS" }, { full_name: "RODRIGO" }] },
  { number: 6, group_name: "JANINHA E FAMILIA", members: [{ full_name: "ANALICE" }, { full_name: "GABRIEL" }, { full_name: "JANITA JANE" }] },
  { number: 7, group_name: "ANDREIA", members: [{ full_name: "ANDREIA" }, { full_name: "Diogines" }] },
  { number: 8, group_name: "ANGELA CRISTINA", members: [{ full_name: "ANGELA CRISTINA" }, { full_name: "MAURO" }] },
  { number: 9, group_name: "ARTHUR E GABRIELLA", members: [{ full_name: "Arthur Vinicius de Oliveira Tavares" }, { full_name: "Gabriella de Azevedo Lima" }] },
  { number: 10, group_name: "BARBARA E VINICIUS", members: [{ full_name: "BARBARA" }, { full_name: "VINICIUS" }] },
  { number: 11, group_name: "BENAMI(VÔ) E GISELE", members: [{ full_name: "BENAMI" }, { full_name: "GISELE" }] },
  { number: 12, group_name: "BENAMI E FAMÍLIA", members: [{ full_name: "BENAMI TAVARES" }, { full_name: "Julia" }, { full_name: "JULIANA TAVARES" }, { full_name: "PIETRO" }] },
  { number: 13, group_name: "BENJAMIM E DIVA", members: [{ full_name: "BENJAMIM" }, { full_name: "DIVA" }] },
  { number: 14, group_name: "LEONARDO E CAMILA", members: [{ full_name: "CAMILA" }, { full_name: "LEONARDO" }] },
  { number: 15, group_name: "CHARLES E FAMILIA", members: [{ full_name: "CHARLLES" }, { full_name: "JOSI" }, { full_name: "MARIA EDUARDA" }] },
  { number: 16, group_name: "JAQUELINE E FAMILIA", members: [{ full_name: "CHLOÉ" }, { full_name: "CRISTIANO" }, { full_name: "JAQUELINE" }] },
  { number: 17, group_name: "DAGMAR E RUBENS", members: [{ full_name: "DAGMAR" }, { full_name: "RUBENS" }] },
  { number: 18, group_name: "DANIEL E FAMÍLIA", members: [{ full_name: "DANIEL" }, { full_name: "NICOLE" }, { full_name: "VICENTE" }] },
  { number: 19, group_name: "DANILO VAZ E LUIZ", members: [{ full_name: "DANILO" }, { full_name: "LUIZ" }] },
  { number: 20, group_name: "DENISE E JOSÉ AILTON", members: [{ full_name: "DENISE" }, { full_name: "JOSÉ AILTON" }] },
  { number: 21, group_name: "ELAINE E FAMILIA", members: [{ full_name: "ELAINE" }, { full_name: "HEITOR" }, { full_name: "PAULO VICTOR" }] },
  { number: 22, group_name: "ISAQUE", members: [{ full_name: "ELISABETE" }, { full_name: "ISAQUE" }] },
  { number: 23, group_name: "FELIPE SOUZA E FAMILIA", members: [{ full_name: "EMILLE" }, { full_name: "FELIPE SOUZA" }, { full_name: "HELENA" }, { full_name: "ISIS" }] },
  { number: 24, group_name: "RONALDO JÚNIOR E FAMÍLIA", members: [{ full_name: "EMILLY" }, { full_name: "LORENZO" }, { full_name: "RONALDO JR" }] },
  { number: 25, group_name: "EMILLY E RICARDO", members: [{ full_name: "EMILLY" }, { full_name: "EMMANUELLY" }, { full_name: "KALEB" }, { full_name: "RICARDO" }] },
  { number: 26, group_name: "ERLANGE E FAMILIA", members: [{ full_name: "ERLANGE" }, { full_name: "KLEBER" }, { full_name: "RODRIGO" }] },
  { number: 27, group_name: "CORONEL CASPIRRO", members: [{ full_name: "ESPOSA CASPIRRO" }, { full_name: "SAMUEL MENDES CASPIRRO" }] },
  { number: 28, group_name: "MAYARA E FABRICIO", members: [{ full_name: "FABRICIO" }, { full_name: "MAYARA" }] },
  { number: 29, group_name: "FATIMA E FERNANDA", members: [{ full_name: "FATIMA" }, { full_name: "FERNANDA" }] },
  { number: 30, group_name: "THIAGO E FAMÍLIA", members: [{ full_name: "FELIPE" }, { full_name: "FLAVIA" }, { full_name: "SANTIAGO" }, { full_name: "THIAGO" }] },
  { number: 31, group_name: "FELIPE E FAMÍLIA", members: [{ full_name: "FELIPE ROCHA TAVARES" }, { full_name: "MICHELE TAVARES" }] },
  { number: 32, group_name: "GABRIELLA E KEVIM", members: [{ full_name: "GABI" }, { full_name: "KEVIN" }] },
  { number: 33, group_name: "GABRIEL FELIPE", members: [{ full_name: "GABRIEL FELIPE" }] },
  { number: 34, group_name: "TAINAH E GLAUCO", members: [{ full_name: "GLAUCO" }, { full_name: "TAINAH" }] },
  { number: 35, group_name: "RICARDO E FAMÍLIA", members: [{ full_name: "HELOÁ" }, { full_name: "KELLY" }, { full_name: "RICARDO" }] },
  { number: 36, group_name: "JEUS E FAMILIA", members: [{ full_name: "HELOISA" }, { full_name: "IZABEL" }, { full_name: "JEUS" }] },
  { number: 37, group_name: "KAIQUE E FAMILIA", members: [{ full_name: "ISAQUE" }, { full_name: "KAIQUE" }, { full_name: "SARA" }, { full_name: "STELLA" }] },
  { number: 38, group_name: "JESSICA E FAMILIA", members: [{ full_name: "JESSICA" }, { full_name: "JONATAS" }, { full_name: "LARA" }, { full_name: "STELLA" }] },
  { number: 39, group_name: "FAMÍLIA JHOW CAR", members: [{ full_name: "JÉSSICA MEIRA" }, { full_name: "JHONATAS MEIRA" }] },
  { number: 40, group_name: "TAYS E FAMILIA", members: [{ full_name: "JOAO OTAVIO" }, { full_name: "LUIZA" }, { full_name: "NICOLLE" }, { full_name: "RENATO" }, { full_name: "TAYS" }] },
  { number: 41, group_name: "JOICE E SURIEL", members: [{ full_name: "JOICE" }, { full_name: "SURIEL" }] },
  { number: 42, group_name: "JOSÉ E TERESA", members: [{ full_name: "JOSE" }, { full_name: "TERESA" }] },
  { number: 43, group_name: "LUCAS HENRIQUE E LAIS", members: [{ full_name: "LAIS" }, { full_name: "LUCAS HENRIQUE" }] },
  { number: 44, group_name: "LEANDRO E FAMÍLIA", members: [{ full_name: "LEANDRO" }, { full_name: "LIGIA" }, { full_name: "LORENZO" }, { full_name: "LUAN" }, { full_name: "LUIGI" }, { full_name: "MARIA EDUARDA" }] },
  { number: 45, group_name: "MATHEUS E FAMILIA", members: [{ full_name: "MATHEUS" }, { full_name: "THAMIRES" }, { full_name: "VICENTE" }] },
  { number: 46, group_name: "NATALIA MOLINA E VICTOR", members: [{ full_name: "NATALIA MOLINA" }, { full_name: "VICTOR" }] },
  { number: 47, group_name: "NOIVOS", members: [{ full_name: "PABLO" }, { full_name: "RUTE" }] },
  { number: 48, group_name: "YAGO E RAQUEL", members: [{ full_name: "RAQUEL" }, { full_name: "YAGO" }] },
  { number: 49, group_name: "SUELI", members: [{ full_name: "SUELI" }] },
];
