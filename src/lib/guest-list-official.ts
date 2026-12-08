import type { ImportInvitation } from "./guest-import";

/**
 * Lista oficial de convidados (Rute & Pablo, 21.05.2027): 50 convites, 137 pessoas.
 * Origem: arquivo convites.xlsx enviado pelos noivos, aba "Planilha de convidados".
 * Contém o vínculo nome-convite. Dados de RSVP, categoria, mesa e pagamentos não são
 * importados por esta lista; os registros existentes no painel permanecem preservados.
 * Nomes e grafias foram mantidos conforme a planilha, removendo apenas espaços excedentes
 * no início/fim dos campos.
 */
// prettier-ignore
export const OFFICIAL_GUEST_LIST: readonly ImportInvitation[] = [
  { number: 1, group_name: "Noivos", members: [{ full_name: "Pablo Ribeiro Tavares" }, { full_name: "Rute Alves dos Santos" }] },
  { number: 2, group_name: "Ricardo e Família", members: [{ full_name: "Ricardo Rocha Tavares" }, { full_name: "Kelly Cristina Oliveira Tavares" }, { full_name: "Heloá Oliveira Tavares" }] },
  { number: 3, group_name: "Arthur e Gabriella", members: [{ full_name: "Gabriella Azevedo Lima" }, { full_name: "Arthur Vinicius Oliveira Tavares" }] },
  { number: 4, group_name: "Benami e Família", members: [{ full_name: "Benami Oesias Rocha Tavares" }, { full_name: "Juliana Pietropoli Ribeiro Tavares" }, { full_name: "Pietro Ribeiro Tavares" }, { full_name: "Julia Dutra Lima" }] },
  { number: 5, group_name: "Leandro e Família", members: [{ full_name: "Leandro Oliveira Gonçalves" }, { full_name: "Ligia Pietropoli Ribeiro Gonçalves" }, { full_name: "Luan Ribeiro Gonçalves" }, { full_name: "Lorenzo Ribeiro Gonçalves" }, { full_name: "Luigi Ribeiro Gonçalves" }, { full_name: "Marya Eduarda Vieira Fernandes" }] },
  { number: 6, group_name: "Yago e Raquel", members: [{ full_name: "Yago Junqueira Amancio" }, { full_name: "Raquel Pereira do Nascimento Amancio" }] },
  { number: 7, group_name: "Aline e Família", members: [{ full_name: "Rafael Rocha de Jesus" }, { full_name: "Bianca Letícia Rocha de Jesus" }, { full_name: "Fábio Lilian de Jesus" }, { full_name: "Aline Rocha Tavares" }, { full_name: "Daniely Andrade do Nascimento" }, { full_name: "Igor Henrique do Nascimento" }] },
  { number: 8, group_name: "Gabriel Felipe", members: [{ full_name: "Ana Cristina da Silva" }, { full_name: "Gabriel Felipe da Silva" }] },
  { number: 9, group_name: "LUCAS HENRIQUE E LAIS", members: [{ full_name: "Lucas Herique Alves da Silva" }, { full_name: "Laís Canuto Leite" }] },
  { number: 10, group_name: "Bruno e Família", members: [{ full_name: "Bruno Rocha de Souza" }, { full_name: "Yasmin Maria da Conceição" }, { full_name: "Stella Maria Rocha de Souza" }, { full_name: "Agatha Maria Rocha de Souza" }] },
  { number: 11, group_name: "Charles e Família", members: [{ full_name: "Charles dias nascimento" }, { full_name: "Josiane Silva Cinquini" }, { full_name: "Maria Eduarda Silva dias nascimento" }] },
  { number: 12, group_name: "Coronel Caspirro", members: [{ full_name: "Samuel Mendes Caspirro" }, { full_name: "Sandra Gabriel Caspirro" }] },
  { number: 13, group_name: "Leonardo e Camila", members: [{ full_name: "Leonardo Chioqueti Tavares" }, { full_name: "Camila Albuquerque de Oliveira" }] },
  { number: 14, group_name: "Jonatas e Família", members: [{ full_name: "Jonatas Pietropoli Ribeiro" }, { full_name: "Jessica Alves Pietropoli Ribeiro" }, { full_name: "Stella Alves Pietropoli Ribeiro" }, { full_name: "Lara Alves Pietropoli Ribeiro" }] },
  { number: 15, group_name: "Sueli", members: [{ full_name: "Sueli Pietropoli Ribeiro" }] },
  { number: 16, group_name: "Daniel e Família", members: [{ full_name: "Nicole Ribeiro Soares Frazão" }, { full_name: "Daniel Rodrigues Souza Frazão" }, { full_name: "Vicente Ribeiro Frazão" }] },
  { number: 17, group_name: "Felipe Sousa e Família", members: [{ full_name: "Felipe Souza Santos" }, { full_name: "Emelly Cristiane da Silva" }, { full_name: "Helena Cipriano Santos" }, { full_name: "Isis Cipriano Santos" }] },
  { number: 18, group_name: "Fatima e Fernanda", members: [{ full_name: "Fátima Aparecida Faria de Souza" }, { full_name: "Fernanda Souza Santos" }] },
  { number: 19, group_name: "Jaqueline e Família", members: [{ full_name: "Jaqueline Souza Santos" }, { full_name: "Cristiano Marques Gama" }, { full_name: "Chloé Santos Gama" }] },
  { number: 20, group_name: "Ana Paula e Família", members: [{ full_name: "Rodrigo Rocha Tavares" }, { full_name: "Ana Paula Chioqueti Tavares" }, { full_name: "Lucas Chioqueti Tavares" }, { full_name: "Criscia Laura Chioqueti Tavares" }, { full_name: "Emelly Gomes de Sousa" }] },
  { number: 21, group_name: "Angela Cristina", members: [{ full_name: "Angela Cristina Rocha Nunes" }, { full_name: "Mauro Luiz mariano" }] },
  { number: 22, group_name: "Ronaldo Júnior e Família", members: [{ full_name: "Ronaldo da Silva Júnior" }, { full_name: "Emily Oliveira Silva Scholze" }, { full_name: "Lorenzo Oliveira Silva" }] },
  { number: 23, group_name: "Tays e Família", members: [{ full_name: "Renato Luiz Tezzei" }, { full_name: "Tays Alves Tezzei" }, { full_name: "Luíza Alves Tezzei" }, { full_name: "Nicolle Alves Tezzei" }, { full_name: "João Otavio Souza de Oliveira" }] },
  { number: 24, group_name: "Dagmar e Rubens", members: [{ full_name: "Rubens Petri Júnior" }, { full_name: "Dagmar Batista de Souza Petri" }] },
  { number: 25, group_name: "Família Jhow Car", members: [{ full_name: "Jhonatas Meira Tomaz" }, { full_name: "Jessica Meira Tomaz" }] },
  { number: 26, group_name: "Erlange e Família", members: [{ full_name: "Erlange Resende Silva" }, { full_name: "Kleber de Paula Silva" }, { full_name: "Rodrigo Gomes" }] },
  { number: 27, group_name: "Edson e Família", members: [{ full_name: "Edson Telles" }, { full_name: "Denise Telles" }] },
  { number: 28, group_name: "Denise e José Ailton", members: [{ full_name: "Denise Pietropoli Ribeiro" }, { full_name: "José Ailton dos Santos" }] },
  { number: 29, group_name: "José e Teresa", members: [{ full_name: "Teresa Maria da Silva" }, { full_name: "José Alves dos Santos Filho" }] },
  { number: 30, group_name: "BENAMI(VÔ) E GISELE", members: [{ full_name: "Benami Posso Tavares" }, { full_name: "Giselle Uliana Tavares" }] },
  { number: 31, group_name: "Benjamin e Diva", members: [{ full_name: "Benjamin Posso Tavares" }, { full_name: "Diva de Almeida Tavares" }] },
  { number: 32, group_name: "Jeus e Família", members: [{ full_name: "Jeus Pinheiro e Olanda" }, { full_name: "Izabel daRocha Olanda" }, { full_name: "Heoisa Rocha Olanda" }] },
  { number: 33, group_name: "Marcielene e Alex", members: [{ full_name: "Marcilene Pereira dos Santos Mercante" }, { full_name: "Alexandro de Almeida Mercante" }] },
  { number: 34, group_name: "Matheus e Família", members: [{ full_name: "Matheus Rocha de Olanda" }, { full_name: "Thamires Cotrim Reatto de Olanda" }, { full_name: "Vicente Reatto de Olanda" }] },
  { number: 35, group_name: "Marcos e Adriana", members: [{ full_name: "Marcos Martins de Araújo" }, { full_name: "Adriana Ferreira Rodrigues Araujo" }] },
  { number: 36, group_name: "EMILLY E RICARDO", members: [{ full_name: "Emmily Ferreira Rodrigues Araujo" }, { full_name: "Ricardo Elias" }, { full_name: "Kaleb Araújo" }, { full_name: "Emanuelly Araújo" }] },
  { number: 37, group_name: "Mayara e Fabricio", members: [{ full_name: "Mayara Ferreira Rodrigues de Araújo" }, { full_name: "Fabrício  dos Santos Gomes" }] },
  { number: 38, group_name: "Danilo Vaz e Luiz", members: [{ full_name: "Danilo Vaz" }, { full_name: "Luiz Henrique Ferreira" }] },
  { number: 39, group_name: "Andreia", members: [{ full_name: "Andreia Santos de Oliveira" }, { full_name: "Diógenes Jesuino de Brito" }] },
  { number: 40, group_name: "Janinha e Família", members: [{ full_name: "Gabriel Pinheiro de Brito" }, { full_name: "Genitajane Pinheiro de Olanda" }, { full_name: "Analicia Barbosa Vidal" }] },
  { number: 41, group_name: "Felipe e Família", members: [{ full_name: "Felipe Rocha Tavares" }, { full_name: "Michelle Santos Tavares" }] },
  { number: 42, group_name: "Gabriella e Kevim", members: [{ full_name: "GabrielleAparecida Santos Mariace" }, { full_name: "Kelvin Souza Dantas" }] },
  { number: 43, group_name: "Tainah e Glauco", members: [{ full_name: "Tainah Jokinen Nunes" }, { full_name: "Glauco Luiz Gomes Bronstein" }] },
  { number: 44, group_name: "Natalia Molina e Victor", members: [{ full_name: "Natalia Aparecida Valin Molina" }, { full_name: "Victor Monteiro da Silva" }] },
  { number: 45, group_name: "Barbara e Vinicius", members: [{ full_name: "Barbara Kurgonas" }, { full_name: "Vinicius Durval Badain de Abulquerque" }] },
  { number: 46, group_name: "Joice e Suriel", members: [{ full_name: "Joice Kely da Silva Ribeiro" }, { full_name: "Suriel Ribeiro dos Santos" }] },
  { number: 47, group_name: "Elaine e Família", members: [{ full_name: "Elaine Maria da Silva Ferreira" }, { full_name: "Paulo Vitor Ferreira" }, { full_name: "Heitor Ferreira da Silva" }] },
  { number: 48, group_name: "Isaque", members: [{ full_name: "Isaque da Silva Bezerra" }, { full_name: "Elizabete Maria da Silva Bezerra" }] },
  { number: 49, group_name: "Kaique e Família", members: [{ full_name: "Kaique da Silva Leal" }, { full_name: "Sara da Cruz Leal Silva" }, { full_name: "Isaac da Silva Leal" }, { full_name: "Stella da Silva Leal" }] },
  { number: 50, group_name: "Thiago e Família", members: [{ full_name: "Flavia D'Ecclesis" }, { full_name: "Thiago Gomez" }, { full_name: "Felipe Gomez" }, { full_name: "Santiago" }] },
];
