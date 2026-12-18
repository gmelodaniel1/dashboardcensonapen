import type { NapenDataset } from '@/domain/schemas/entities';

/**
 * Dataset pequeno, escrito à mão, desenhado para exercitar cada regra do motor (SPEC §17.3).
 * Todos os testes do engine e dos serviços usam este fixture. Pessoas e laboratórios são
 * fictícios; contatos usam o domínio `.example.br`.
 *
 * Mapa dos cenários (o teste `mini-dataset.test.ts` confere cada marcador):
 *
 *  c1  LANA / UFPE · Recife PE · acadêmico público · verificado
 *      F6  rTMS só em pesquisa (s1) + tDCS no SUS (s2): NÃO casa rTMS+SUS
 *      S2  sigla "LANA" · S4 "UFPE" · S5 serviço com `avc` (alias "acidente vascular cerebral")
 *      K1  p2 (Carlos Silva) também atua em c2 · F10 tem médica (p1)
 *  c2  Clínica NeuroSP · São Paulo SP · clínica privada · não verificada
 *      S1  "São Paulo" · F8 parkinson + PARTICULAR no MESMO serviço (s4)
 *  c3  Hospital Campinas · Campinas SP · hospital filantrópico · verificado
 *      F7  serviço rTMS + SUS (s5) · F11 ENSINO só via serviço (s6, não declarado)
 *      F9  equipamento iTBS/cTBS com quantity 0 (e4): não conta em modalities(c3)
 *  c4  Laboratório Sul · Porto Alegre RS · acadêmico público · verificado
 *      F4/F5  Região Sul · rTMS SÓ em equipamento (e5), nenhum serviço usa rTMS
 *      K2  e6 "NeuroStim DC-1"  (par com e7 de c5)
 *  c5  Hub NeuroTech · Salvador BA · hub de inovação privado · SEM coordenadas
 *      serviço sem accessTypes (s8) · K2 e7 "neurostim dc-1" (mesmo modelo de e6, outra grafia)
 *  c6  Hospital Planalto · Brasília DF · hospital público · SEM serviços
 *  c7  Clínica Palmas TO · Palmas TO   ┐ K3 cidades homônimas em UFs diferentes
 *  c8  Centro Palmas PR · Palmas PR    ┘ (códigos IBGE 1721000 e 4117602)
 *  c9  Clínica Esperança · Recife PE · clínica privada · não verificada
 *      F3  PE + PRIVATE_CLINIC · 2º centro em Recife (agregação por município, T17)
 *      F8  parkinson (s14) e PARTICULAR (s11) em serviços DIFERENTES: NÃO casa a correlação
 *
 *  Cobertura extra: PE e SP têm 2 centros cada (SP em 2 municípios) · p2 tem vínculos em PE e SP (D31)
 *  · p3 (Marina Silva Costa) é o 2º Silva (S3) · p4 médico em c2 · equipamento multimodal (e9)
 *  · profissional sem Lattes/ORCID · 3 naturezas jurídicas · membros verificados e não verificados.
 *
 * Os códigos IBGE dos municípios são os oficiais; o ticket T33 confere todos contra a tabela do IBGE.
 */
export const miniDataset: NapenDataset = {
  centers: [
    {
      id: 'c1',
      name: 'Laboratório de Neuromodulação e Reabilitação',
      acronym: 'LANA',
      institutionName: 'Universidade Federal de Pernambuco (UFPE)',
      type: 'PUBLIC_ACADEMIC',
      legalNature: 'PUBLICO',
      declaredPillars: ['PESQUISA', 'ENSINO'],
      location: {
        address: 'Av. Prof. Moraes Rego, 1235, Cidade Universitária',
        city: 'Recife',
        cityIbgeCode: '2611606',
        stateCode: 'PE',
        coordinates: { lat: -8.0476, lng: -34.9511 },
      },
      contact: { email: 'contato@lana.example.br', website: 'https://lana.example.br' },
      isVerifiedMember: true,
      joinedYear: 2019,
      updatedAt: '2026-10-01T12:00:00Z',
    },
    {
      id: 'c2',
      name: 'Clínica NeuroSP',
      institutionName: 'NeuroSP Saúde Ltda.',
      type: 'PRIVATE_CLINIC',
      legalNature: 'PRIVADO',
      declaredPillars: ['ASSISTENCIA'],
      location: {
        address: 'Rua Haddock Lobo, 400, Cerqueira César',
        city: 'São Paulo',
        cityIbgeCode: '3550308',
        stateCode: 'SP',
        coordinates: { lat: -23.5575, lng: -46.6616 },
      },
      contact: { email: 'atendimento@neurosp.example.br', instagram: '@neurosp' },
      isVerifiedMember: false,
      joinedYear: 2022,
      updatedAt: '2026-10-02T12:00:00Z',
    },
    {
      id: 'c3',
      name: 'Hospital de Neurociências de Campinas',
      institutionName: 'Fundação Hospitalar de Campinas',
      type: 'HOSPITAL',
      legalNature: 'FILANTROPICO',
      declaredPillars: ['ASSISTENCIA'],
      location: {
        address: 'Av. Brasil, 2000, Centro',
        city: 'Campinas',
        cityIbgeCode: '3509502',
        stateCode: 'SP',
        coordinates: { lat: -22.9056, lng: -47.0608 },
      },
      contact: { email: 'neuro@hospitalcampinas.example.br' },
      isVerifiedMember: true,
      joinedYear: 2020,
      updatedAt: '2026-10-03T12:00:00Z',
    },
    {
      id: 'c4',
      name: 'Laboratório de Estimulação Cerebral do Sul',
      acronym: 'LECS',
      institutionName: 'Universidade Federal do Rio Grande do Sul (UFRGS)',
      type: 'PUBLIC_ACADEMIC',
      legalNature: 'PUBLICO',
      declaredPillars: ['PESQUISA'],
      location: {
        address: 'Rua Ramiro Barcelos, 2600, Santa Cecília',
        city: 'Porto Alegre',
        cityIbgeCode: '4314902',
        stateCode: 'RS',
        coordinates: { lat: -30.0346, lng: -51.2177 },
      },
      contact: { email: 'lecs@ufrgs.example.br' },
      isVerifiedMember: true,
      joinedYear: 2021,
      updatedAt: '2026-10-04T12:00:00Z',
    },
    {
      id: 'c5',
      name: 'Hub NeuroTech Bahia',
      institutionName: 'NeuroTech Inovação S.A.',
      type: 'INNOVATION_HUB',
      legalNature: 'PRIVADO',
      declaredPillars: ['INOVACAO'],
      location: {
        address: 'Rua Chile, 10, Comércio',
        city: 'Salvador',
        cityIbgeCode: '2927408',
        stateCode: 'BA',
        // sem coordenadas (centro não geocodificado)
      },
      contact: { email: 'hub@neurotech.example.br' },
      isVerifiedMember: false,
      joinedYear: 2023,
      updatedAt: '2026-10-05T12:00:00Z',
    },
    {
      id: 'c6',
      name: 'Hospital Planalto de Reabilitação',
      institutionName: 'Secretaria de Saúde do Distrito Federal',
      type: 'HOSPITAL',
      legalNature: 'PUBLICO',
      declaredPillars: ['ASSISTENCIA'],
      location: {
        address: 'SMHS Quadra 101, Asa Sul',
        city: 'Brasília',
        cityIbgeCode: '5300108',
        stateCode: 'DF',
        coordinates: { lat: -15.7942, lng: -47.8825 },
      },
      contact: { email: 'reabilitacao@planalto.example.br' },
      isVerifiedMember: true,
      joinedYear: 2020,
      updatedAt: '2026-10-06T12:00:00Z',
    },
    {
      id: 'c7',
      name: 'Clínica Palmas Neuro',
      institutionName: 'Palmas Neuro Ltda.',
      type: 'PRIVATE_CLINIC',
      legalNature: 'PRIVADO',
      declaredPillars: ['ASSISTENCIA'],
      location: {
        address: 'Quadra 104 Sul, Alameda 3',
        city: 'Palmas',
        cityIbgeCode: '1721000',
        stateCode: 'TO',
        coordinates: { lat: -10.1844, lng: -48.3336 },
      },
      contact: { email: 'contato@palmasneuro.example.br' },
      isVerifiedMember: false,
      joinedYear: 2024,
      updatedAt: '2026-10-07T12:00:00Z',
    },
    {
      id: 'c8',
      name: 'Centro Paranaense de Neuropediatria',
      institutionName: 'Prefeitura Municipal de Palmas',
      type: 'PUBLIC_ACADEMIC',
      legalNature: 'PUBLICO',
      declaredPillars: ['ASSISTENCIA', 'PESQUISA'],
      location: {
        address: 'Rua Pinheiro, 55, Centro',
        city: 'Palmas',
        cityIbgeCode: '4117602',
        stateCode: 'PR',
        coordinates: { lat: -26.4839, lng: -51.9905 },
      },
      contact: { email: 'neuropediatria@palmaspr.example.br' },
      isVerifiedMember: true,
      joinedYear: 2022,
      updatedAt: '2026-10-08T12:00:00Z',
    },
    {
      id: 'c9',
      name: 'Clínica Esperança',
      institutionName: 'Esperança Saúde Ltda.',
      type: 'PRIVATE_CLINIC',
      legalNature: 'PRIVADO',
      declaredPillars: ['ASSISTENCIA'],
      location: {
        address: 'Rua da Aurora, 700, Boa Vista',
        city: 'Recife',
        cityIbgeCode: '2611606',
        stateCode: 'PE',
        coordinates: { lat: -8.0578, lng: -34.8829 },
      },
      contact: { email: 'recepcao@esperanca.example.br' },
      isVerifiedMember: false,
      joinedYear: 2021,
      updatedAt: '2026-10-09T12:00:00Z',
    },
  ],

  professionals: [
    {
      id: 'p1',
      fullName: 'Ana Beatriz Souza',
      title: 'Doutor',
      profession: 'Médico',
      specialties: ['Neurologia', 'Neuromodulação'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000001',
      orcid: '0000-0001-0000-0001',
    },
    {
      // K1 / D31: vínculos em c1 (PE) e c2 (SP). Um dos "Silva" (S3).
      id: 'p2',
      fullName: 'Carlos Eduardo Silva',
      title: 'Mestre',
      profession: 'Fisioterapeuta',
      specialties: ['Neurofuncional'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000002',
    },
    {
      // O outro "Silva" (S3), só em c9.
      id: 'p3',
      fullName: 'Marina Silva Costa',
      title: 'Especialista',
      profession: 'Psicólogo',
      specialties: ['Neuropsicologia'],
      orcid: '0000-0002-0000-0003',
    },
    {
      id: 'p4',
      fullName: 'Paulo Roberto Mendes',
      title: 'Doutor',
      profession: 'Médico',
      specialties: ['Psiquiatria'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000004',
    },
    {
      id: 'p5',
      fullName: 'Beatriz Lima Andrade',
      title: 'Especialista',
      profession: 'Fonoaudiólogo',
      specialties: ['Disfagia', 'Afasia'],
    },
    {
      id: 'p6',
      fullName: 'Rafael Costa Nogueira',
      title: 'Pós-Doutor',
      profession: 'Biomédico/Neurocientista',
      specialties: ['Neurofisiologia'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000006',
      orcid: '0000-0003-0000-0006',
    },
    {
      id: 'p7',
      fullName: 'Juliana Rocha Pereira',
      title: 'Doutor',
      profession: 'Terapeuta Ocupacional',
      specialties: ['Reabilitação de membro superior'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000007',
    },
    {
      id: 'p8',
      fullName: 'Lucas Ferreira Barros',
      title: 'Mestre',
      profession: 'Engenheiro',
      specialties: ['Instrumentação biomédica'],
    },
    {
      // Sem Lattes nem ORCID (ícones ausentes na UI).
      id: 'p9',
      fullName: 'Helena Duarte Campos',
      title: 'Graduado',
      profession: 'Psicólogo',
      specialties: [],
    },
    {
      id: 'p10',
      fullName: 'Tiago Almeida Pinto',
      title: 'Doutor',
      profession: 'Médico',
      specialties: ['Neurologia'],
      orcid: '0000-0004-0000-001X',
    },
    {
      id: 'p11',
      fullName: 'Camila Nunes Teixeira',
      title: 'Mestre',
      profession: 'Fisioterapeuta',
      specialties: ['Neuropediatria'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000011',
    },
    {
      id: 'p12',
      fullName: 'Álvaro Teixeira Gomes',
      title: 'Doutor',
      profession: 'Fisioterapeuta',
      specialties: ['Dor crônica'],
      lattesUrl: 'http://lattes.cnpq.br/1000000000000012',
    },
  ],

  affiliations: [
    { centerId: 'c1', professionalId: 'p1', role: 'Coordenador' },
    { centerId: 'c1', professionalId: 'p2', role: 'Pesquisador' },
    { centerId: 'c2', professionalId: 'p2', role: 'Clínico Associado' },
    { centerId: 'c1', professionalId: 'p12', role: 'Clínico Associado' },
    { centerId: 'c9', professionalId: 'p3', role: 'Coordenador' },
    { centerId: 'c2', professionalId: 'p4', role: 'Coordenador' },
    { centerId: 'c3', professionalId: 'p5', role: 'Coordenador' },
    { centerId: 'c3', professionalId: 'p6', role: 'Pesquisador' },
    { centerId: 'c4', professionalId: 'p7', role: 'Coordenador' },
    { centerId: 'c5', professionalId: 'p8', role: 'Coordenador' },
    { centerId: 'c6', professionalId: 'p9', role: 'Coordenador' },
    { centerId: 'c7', professionalId: 'p10', role: 'Coordenador' },
    { centerId: 'c8', professionalId: 'p11', role: 'Coordenador' },
  ],

  equipments: [
    {
      id: 'e1',
      centerId: 'c1',
      name: 'Estimulador Neuro A1',
      manufacturer: 'Fabricante Alfa',
      modalities: ['tDCS'],
      quantity: 2,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
    {
      id: 'e2',
      centerId: 'c1',
      name: 'Magneto Pesquisa M1',
      manufacturer: 'Fabricante Beta',
      modalities: ['rTMS'],
      quantity: 1,
      anvisaStatus: 'USO_PESQUISA',
      purposes: ['RESEARCH'],
    },
    {
      id: 'e3',
      centerId: 'c2',
      name: 'Magneto R200',
      manufacturer: 'Fabricante Beta',
      modalities: ['rTMS'],
      quantity: 1,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
    {
      // F9: quantity 0, em modalidade que c3 não usa de outra forma.
      id: 'e4',
      centerId: 'c3',
      name: 'TBS Pro',
      manufacturer: 'Fabricante Gama',
      modalities: ['iTBS_cTBS'],
      quantity: 0,
      anvisaStatus: 'NAO_REGISTRADO',
      purposes: ['CLINICAL'],
    },
    {
      // F5: rTMS só em equipamento (c4 não tem serviço com rTMS).
      id: 'e5',
      centerId: 'c4',
      name: 'Bobina Sul R1',
      manufacturer: 'Fabricante Beta',
      modalities: ['rTMS'],
      quantity: 1,
      anvisaStatus: 'USO_PESQUISA',
      purposes: ['RESEARCH'],
    },
    {
      // K2: mesmo modelo de e7, só muda caixa/acento.
      id: 'e6',
      centerId: 'c4',
      name: 'NeuroStim DC-1',
      manufacturer: 'Fabricante Álfa',
      modalities: ['tDCS'],
      quantity: 3,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL', 'RESEARCH'],
    },
    {
      id: 'e7',
      centerId: 'c5',
      name: 'neurostim dc-1',
      manufacturer: 'fabricante alfa',
      modalities: ['tDCS'],
      quantity: 1,
      anvisaStatus: 'REGISTRADO',
      purposes: ['RESEARCH'],
    },
    {
      id: 'e8',
      centerId: 'c6',
      name: 'FES Move',
      manufacturer: 'Fabricante Delta',
      modalities: ['FES'],
      quantity: 1,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
    {
      // Equipamento multimodal (D6).
      id: 'e9',
      centerId: 'c7',
      name: 'MultiStim 2',
      manufacturer: 'Fabricante Delta',
      modalities: ['tDCS', 'tACS'],
      quantity: 1,
      anvisaStatus: 'NAO_INFORMADO',
      purposes: ['CLINICAL'],
    },
    {
      id: 'e10',
      centerId: 'c9',
      name: 'EEG Neuro 32',
      manufacturer: 'Fabricante Gama',
      modalities: ['Neurofeedback_EEG'],
      quantity: 1,
      anvisaStatus: 'REGISTRADO',
      purposes: ['CLINICAL'],
    },
  ],

  services: [
    {
      // F6: rTMS só em pesquisa.
      id: 's1',
      centerId: 'c1',
      name: 'Protocolo de rTMS em depressão (pesquisa)',
      pillar: 'PESQUISA',
      conditionIds: ['depressao-refrataria'],
      modalitiesUsed: ['rTMS'],
      accessTypes: ['PESQUISA_VOLUNTARIOS'],
    },
    {
      // F6: tDCS no SUS. S5: condição `avc`.
      id: 's2',
      centerId: 'c1',
      name: 'Reabilitação pós-AVC com tDCS',
      pillar: 'ASSISTENCIA',
      conditionIds: ['avc'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['SUS_GRATUITO'],
    },
    {
      id: 's3',
      centerId: 'c2',
      name: 'rTMS para depressão refratária',
      pillar: 'ASSISTENCIA',
      conditionIds: ['depressao-refrataria'],
      modalitiesUsed: ['rTMS'],
      accessTypes: ['PARTICULAR', 'CONVENIO'],
    },
    {
      // F8: parkinson + PARTICULAR no mesmo serviço.
      id: 's4',
      centerId: 'c2',
      name: 'tDCS na doença de Parkinson',
      pillar: 'ASSISTENCIA',
      conditionIds: ['parkinson'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['PARTICULAR'],
    },
    {
      // F7: rTMS + SUS.
      id: 's5',
      centerId: 'c3',
      name: 'rTMS pelo SUS',
      pillar: 'ASSISTENCIA',
      conditionIds: ['depressao-refrataria', 'ansiedade'],
      modalitiesUsed: ['rTMS'],
      accessTypes: ['SUS_GRATUITO'],
    },
    {
      // F11: ENSINO só via serviço. Sem accessTypes.
      id: 's6',
      centerId: 'c3',
      name: 'Curso de formação em neuromodulação',
      pillar: 'ENSINO',
      conditionIds: [],
      modalitiesUsed: [],
      accessTypes: [],
    },
    {
      id: 's7',
      centerId: 'c4',
      name: 'Estudo de tDCS em fibromialgia',
      pillar: 'PESQUISA',
      conditionIds: ['fibromialgia'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['PESQUISA_VOLUNTARIOS'],
    },
    {
      // Hub: serviço de INOVACAO sem accessTypes.
      id: 's8',
      centerId: 'c5',
      name: 'Desenvolvimento de dispositivos de neuromodulação',
      pillar: 'INOVACAO',
      conditionIds: [],
      modalitiesUsed: [],
      accessTypes: [],
    },
    {
      id: 's9',
      centerId: 'c7',
      name: 'tDCS para afasia e disfagia',
      pillar: 'ASSISTENCIA',
      conditionIds: ['afasia', 'disfagia'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['PARTICULAR', 'CONVENIO'],
    },
    {
      id: 's10',
      centerId: 'c8',
      name: 'Neuromodulação pediátrica',
      pillar: 'ASSISTENCIA',
      conditionIds: ['tea', 'tdah'],
      modalitiesUsed: ['tDCS', 'tACS'],
      accessTypes: ['SUS_GRATUITO', 'CONVENIO'],
    },
    {
      // F8: PARTICULAR em c9...
      id: 's11',
      centerId: 'c9',
      name: 'Neurofeedback para TDAH',
      pillar: 'ASSISTENCIA',
      conditionIds: ['tdah'],
      modalitiesUsed: ['Neurofeedback_EEG'],
      accessTypes: ['PARTICULAR'],
    },
    {
      id: 's12',
      centerId: 'c9',
      name: 'rTMS para ansiedade',
      pillar: 'ASSISTENCIA',
      conditionIds: ['ansiedade'],
      modalitiesUsed: ['rTMS'],
      accessTypes: ['PARTICULAR'],
    },
    {
      id: 's13',
      centerId: 'c2',
      name: 'Estimulação para enxaqueca',
      pillar: 'ASSISTENCIA',
      conditionIds: ['migranea'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['CONVENIO'],
    },
    {
      // F8: ...e parkinson em c9, mas só no SUS (serviço diferente do PARTICULAR).
      id: 's14',
      centerId: 'c9',
      name: 'Reabilitação em Parkinson',
      pillar: 'ASSISTENCIA',
      conditionIds: ['parkinson'],
      modalitiesUsed: ['tDCS'],
      accessTypes: ['SUS_GRATUITO'],
    },
  ],
};
