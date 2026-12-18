import type { UF } from '@/domain/schemas/enums';

export interface InstitutionSeed {
  readonly acronym: string;
  readonly name: string;
  readonly uf: UF;
  /** Precisa existir em `cities.ts` (um teste confere). */
  readonly city: string;
}

const i = (acronym: string, name: string, uf: UF, city: string): InstitutionSeed => ({
  acronym,
  name,
  uf,
  city,
});

/**
 * Instituições públicas de ensino/pesquisa REAIS (D8), cobrindo as 27 UFs. Só o nome da
 * instituição é real: laboratórios, equipes e pessoas gerados sobre elas são fictícios.
 */
export const INSTITUTIONS: readonly InstitutionSeed[] = [
  i('UFPE', 'Universidade Federal de Pernambuco', 'PE', 'Recife'),
  i('UPE', 'Universidade de Pernambuco', 'PE', 'Recife'),
  i('USP', 'Universidade de São Paulo', 'SP', 'São Paulo'),
  i('UNIFESP', 'Universidade Federal de São Paulo', 'SP', 'São Paulo'),
  i('UNICAMP', 'Universidade Estadual de Campinas', 'SP', 'Campinas'),
  i('UFSCar', 'Universidade Federal de São Carlos', 'SP', 'São Carlos'),
  i('UFRJ', 'Universidade Federal do Rio de Janeiro', 'RJ', 'Rio de Janeiro'),
  i('UFF', 'Universidade Federal Fluminense', 'RJ', 'Niterói'),
  i('UFMG', 'Universidade Federal de Minas Gerais', 'MG', 'Belo Horizonte'),
  i('UFJF', 'Universidade Federal de Juiz de Fora', 'MG', 'Juiz de Fora'),
  i('UFU', 'Universidade Federal de Uberlândia', 'MG', 'Uberlândia'),
  i('UFES', 'Universidade Federal do Espírito Santo', 'ES', 'Vitória'),
  i('UFRGS', 'Universidade Federal do Rio Grande do Sul', 'RS', 'Porto Alegre'),
  i('UFCSPA', 'Universidade Federal de Ciências da Saúde de Porto Alegre', 'RS', 'Porto Alegre'),
  i('UFSM', 'Universidade Federal de Santa Maria', 'RS', 'Santa Maria'),
  i('UFSC', 'Universidade Federal de Santa Catarina', 'SC', 'Florianópolis'),
  i('UFPR', 'Universidade Federal do Paraná', 'PR', 'Curitiba'),
  i('UEL', 'Universidade Estadual de Londrina', 'PR', 'Londrina'),
  i('UFBA', 'Universidade Federal da Bahia', 'BA', 'Salvador'),
  i('UEFS', 'Universidade Estadual de Feira de Santana', 'BA', 'Feira de Santana'),
  i('UFC', 'Universidade Federal do Ceará', 'CE', 'Fortaleza'),
  i('UECE', 'Universidade Estadual do Ceará', 'CE', 'Fortaleza'),
  i('UFPB', 'Universidade Federal da Paraíba', 'PB', 'João Pessoa'),
  i('UFCG', 'Universidade Federal de Campina Grande', 'PB', 'Campina Grande'),
  i('UFRN', 'Universidade Federal do Rio Grande do Norte', 'RN', 'Natal'),
  i('UFAL', 'Universidade Federal de Alagoas', 'AL', 'Maceió'),
  i('UFS', 'Universidade Federal de Sergipe', 'SE', 'Aracaju'),
  i('UFPI', 'Universidade Federal do Piauí', 'PI', 'Teresina'),
  i('UFMA', 'Universidade Federal do Maranhão', 'MA', 'São Luís'),
  i('UnB', 'Universidade de Brasília', 'DF', 'Brasília'),
  i('UFG', 'Universidade Federal de Goiás', 'GO', 'Goiânia'),
  i('UFMS', 'Universidade Federal de Mato Grosso do Sul', 'MS', 'Campo Grande'),
  i('UFMT', 'Universidade Federal de Mato Grosso', 'MT', 'Cuiabá'),
  i('UFPA', 'Universidade Federal do Pará', 'PA', 'Belém'),
  i('UFAM', 'Universidade Federal do Amazonas', 'AM', 'Manaus'),
  i('UFT', 'Universidade Federal do Tocantins', 'TO', 'Palmas'),
  i('UNIR', 'Universidade Federal de Rondônia', 'RO', 'Porto Velho'),
  i('UFRR', 'Universidade Federal de Roraima', 'RR', 'Boa Vista'),
  i('UNIFAP', 'Universidade Federal do Amapá', 'AP', 'Macapá'),
  i('UFAC', 'Universidade Federal do Acre', 'AC', 'Rio Branco'),
];
