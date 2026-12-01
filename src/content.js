// =====================================================================
//  CONTEÚDO DO SITE
//  Tudo o que aparece no site e não vem do painel admin fica neste arquivo.
//
//  ATENÇÃO: este é um site de DEMONSTRAÇÃO. Textos, telefones, endereço,
//  preços e produtos são EXEMPLOS. Troque pelos dados reais antes de publicar.
//
//  Fotos e logotipo: coloque os arquivos na pasta public/img/ e use o
//  caminho aqui, por exemplo '/img/logo.webp'. Onde estiver null (ou a lista
//  estiver vazia), o site mostra um espaço reservado elegante.
//
//  Nome e WhatsApp: o valor oficial vem do painel admin (Configurações).
//  Os valores daqui só são usados se o banco estiver fora do ar.
// =====================================================================

export const content = {
  shopName: 'Thaynna Almeida',
  tagline: 'Cabeleireira',
  logo: '/img/logo-mark.webp', // só o ícone (secador); o nome é escrito pelo site
  logoFull: '/img/logo.webp', // logotipo completo, usado no rodapé

  whatsapp: '5541912345678', // 55 + DDD + número, só dígitos
  phone: '(41) 91234-5678',
  email: 'contato@seudominio.com.br',
  address: 'Rua Exemplo, 123, Bairro',
  city: 'Cidade, UF',
  instagram: 'seuinstagram', // só o usuário, sem @

  hours: [
    { days: 'Terça a sexta', time: '9h às 19h' },
    { days: 'Sábado', time: '9h às 17h' },
    { days: 'Domingo e segunda', time: 'Fechado' },
  ],

  // Liga ou desliga seções inteiras
  show: { team: true, products: true, gallery: true, testimonials: false },

  // Banner principal. Com foto, ela aparece dentro do círculo; sem foto, o ícone da marca.
  hero: {
    title: 'Seu cabelo, sua assinatura.',
    lead: 'Cortes, coloração e tratamentos com hora marcada e atenção ao detalhe. Agende em menos de um minuto.',
    image: null,
  },

  // Frase de apresentação (cada trecho é uma linha de texto)
  manifesto: [
    { text: 'Cortes que desenham o seu rosto,' },
    { text: 'coloração que acende o seu tom,' },
    { text: 'tratamentos que devolvem vida aos fios' },
    { text: 'e escovas que duram até a próxima ocasião.' },
  ],

  texts: {
    services: 'Toque no serviço que você quer e escolha o melhor horário.',
    team: 'Atendimento individual, do primeiro café à finalização. Cada cliente recebe o tempo e a atenção que o cabelo merece.',
    teamBio: [
      'Sou apaixonada por transformar cabelos e levantar a autoestima de quem senta na minha cadeira. Antes de qualquer tesoura, converso com você para entender o que combina com o seu rosto, a sua rotina e o seu jeito.',
      'Trabalho com produtos de qualidade e muito carinho em cada detalhe, para você sair daqui se sentindo ainda mais você.',
    ],
    products:
      'Os mesmos produtos que uso no salão, para você manter o cabelo bonito em casa. Peça pelo WhatsApp e retire aqui.',
    about: [
      'Um espaço pensado para você relaxar. Aqui o atendimento é com hora marcada, sem correria e sem fila de espera, com café, boa música e tempo para ouvir o que você quer.',
      'Cada detalhe, da recepção à finalização, foi pensado para que você saia com o cabelo dos sonhos e a certeza de que foi muito bem cuidada. Agende pelo site e venha conhecer.',
    ],
    gallery: 'Um pouco do nosso espaço e do nosso trabalho. Venha conhecer de perto.',
    footer: 'Cabelo bonito começa com cuidado. Agende pelo site e venha viver uma experiência feita para você.',
  },

  team: {
    role: 'Cabeleireira',
    // Fotos por nome (igual ao cadastrado no painel admin), ex.: { 'Thaynna Almeida': '/img/thaynna.jpg' }
    // Retrato na proporção 4:5.
    photos: {},
  },

  // kind define o desenho enquanto não houver foto: 'tin' (pote), 'bottle' (frasco) ou 'dropper' (óleo)
  products: [
    {
      name: 'Shampoo hidratante',
      description: 'Limpa com suavidade e mantém a hidratação dos fios, para todos os tipos de cabelo.',
      price: 58,
      kind: 'bottle',
      image: null,
    },
    {
      name: 'Máscara de tratamento',
      description: 'Nutrição profunda para cabelos ressecados, com brilho e maciez desde a primeira aplicação.',
      price: 79,
      kind: 'tin',
      image: null,
    },
    {
      name: 'Óleo finalizador',
      description: 'Controla o frizz e dá brilho sem pesar. Use nas pontas depois da escova.',
      price: 49,
      kind: 'dropper',
      image: null,
    },
    {
      name: 'Leave-in protetor',
      description: 'Protege do calor do secador e da chapinha e facilita o pentear.',
      price: 54,
      kind: 'bottle',
      image: null,
    },
  ],

  // Galeria. Cada foto: { src, label, alt }. Lista vazia = espaços reservados.
  gallery: [],

  // Só preencha com avaliações reais: [{ name: 'Maria', text: 'Texto da avaliação.' }]
  testimonials: [],

  // Rodapé de demonstração. Ao entregar para o cliente, troque por '' para remover "Site demo".
  credit: 'Guilherme Souza Nodari',
  demo: true,
}
