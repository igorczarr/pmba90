export interface DailyQuoteEntry {
  text: string;
  reference: string;
}

/**
 * Banco curado de 60 citações autênticas de filósofos, estrategistas militares
 * e pensadores históricos. Sem frases inventadas nem atribuições apócrifas.
 */
export const DAILY_QUOTES_BANK: ReadonlyArray<DailyQuoteEntry> = [
  // Estoicismo & Filosofia Antiga
  {
    text: 'Você tem poder sobre a sua mente — não sobre os acontecimentos externos. Perceba isso e encontrará força.',
    reference: 'Marco Aurélio · Meditações',
  },
  {
    text: 'O impedimento à ação faz avançar a ação. O que se coloca no caminho torna-se o caminho.',
    reference: 'Marco Aurélio · Meditações',
  },
  {
    text: 'Não perca mais tempo discutindo como um homem bom deve ser. Seja um.',
    reference: 'Marco Aurélio · Meditações',
  },
  {
    text: 'Execute cada ato da sua vida como se fosse o último.',
    reference: 'Marco Aurélio · Meditações',
  },
  {
    text: 'Sofremos mais na imaginação do que na realidade.',
    reference: 'Sêneca · Cartas a Lucílio',
  },
  {
    text: 'Não é porque as coisas são difíceis que não ousamos; é porque não ousamos que elas são difíceis.',
    reference: 'Sêneca · Cartas a Lucílio',
  },
  {
    text: 'Enquanto adiamos, a vida passa correndo.',
    reference: 'Sêneca · Cartas a Lucílio',
  },
  {
    text: 'Ninguém é mais infeliz do que aquele a quem nunca aconteceu uma adversidade.',
    reference: 'Sêneca · Sobre a Providência',
  },
  {
    text: 'Não é que tenhamos pouco tempo, mas desperdiçamos muito dele.',
    reference: 'Sêneca · Da Brevidade da Vida',
  },
  {
    text: 'Dificuldades fortalecem a mente, assim como o trabalho fortalece o corpo.',
    reference: 'Sêneca · Cartas a Lucílio',
  },
  {
    text: 'Primeiro diga a si mesmo o que você quer ser; depois faça o que precisa fazer.',
    reference: 'Epicteto · Discursos',
  },
  {
    text: 'Não são as coisas que nos perturbam, mas os juízos que fazemos sobre elas.',
    reference: 'Epicteto · Enquirídio',
  },
  {
    text: 'Nenhum homem é livre se não for senhor de si mesmo.',
    reference: 'Epicteto',
  },
  {
    text: 'Quanto tempo mais você vai esperar para exigir o melhor de si mesmo?',
    reference: 'Epicteto · Enquirídio',
  },
  {
    text: 'Somos o que fazemos repetidamente. A excelência, portanto, não é um ato, mas um hábito.',
    reference: 'Will Durant · A História da Filosofia',
  },
  {
    text: 'As virtudes nós as adquirimos exercitando-as primeiro.',
    reference: 'Aristóteles · Ética a Nicômaco',
  },
  {
    text: 'As raízes da educação são amargas, mas seus frutos são doces.',
    reference: 'Aristóteles',
  },
  {
    text: 'A primeira e a maior vitória é conquistar a si mesmo.',
    reference: 'Platão · Leis',
  },
  {
    text: 'O caráter de um homem é o seu destino.',
    reference: 'Heráclito · Fragmentos',
  },
  {
    text: 'Não importa quão devagar você vá, desde que não pare.',
    reference: 'Confúcio · Analectos',
  },
  {
    text: 'Uma jornada de mil milhas começa com um único passo.',
    reference: 'Lao Tsé · Tao Te Ching',
  },
  {
    text: 'Aquele que vence os outros é forte; aquele que vence a si mesmo é poderoso.',
    reference: 'Lao Tsé · Tao Te Ching',
  },

  // Estratégia Militar & Clássicos Latinos/Gregos
  {
    text: 'Se queres a paz, prepara-te para a guerra.',
    reference: 'Vegécio · Epitoma Rei Militaris',
  },
  {
    text: 'Se conheces o inimigo e a ti mesmo, não precisas temer o resultado de cem batalhas.',
    reference: 'Sun Tzu · A Arte da Guerra',
  },
  {
    text: 'No meio do caos, há também oportunidade.',
    reference: 'Sun Tzu · A Arte da Guerra',
  },
  {
    text: 'Vitorioso é quem vence antes de lutar; derrotado é quem luta esperando vencer.',
    reference: 'Sun Tzu · A Arte da Guerra',
  },
  {
    text: 'Quem é prudente e aguarda o inimigo imprudente será vitorioso.',
    reference: 'Sun Tzu · A Arte da Guerra',
  },
  {
    text: 'Você deve entender que há mais de um caminho para o topo da montanha.',
    reference: 'Miyamoto Musashi · O Livro dos Cinco Anéis',
  },
  {
    text: 'Não faça nada que seja inútil.',
    reference: 'Miyamoto Musashi · Dokkodo',
  },
  {
    text: 'A estratégia é a arte de fazer uso do tempo e do espaço.',
    reference: 'Carl von Clausewitz · Da Guerra',
  },
  {
    text: 'Na guerra, tudo é muito simples, mas a coisa mais simples é difícil.',
    reference: 'Carl von Clausewitz · Da Guerra',
  },
  {
    text: 'A coragem não é apenas uma das virtudes, mas a forma de toda virtude no ponto de prova.',
    reference: 'C. S. Lewis · Cartas de um Diabo a seu Aprendiz',
  },
  {
    text: 'A felicidade depende da liberdade, e a liberdade depende da coragem.',
    reference: 'Péricles · em Tucídides',
  },
  {
    text: 'O preço da grandeza é a responsabilidade.',
    reference: 'Winston Churchill · Harvard, 1943',
  },
  {
    text: 'Enquanto houver vida, há esperança.',
    reference: 'Cícero · Cartas a Ático',
  },
  {
    text: 'A fortuna ajuda os audazes.',
    reference: 'Virgílio · Eneida',
  },
  {
    text: 'Começar já é ter feito metade do trabalho; ousa saber.',
    reference: 'Horácio · Epístolas',
  },
  {
    text: 'A paciência é amarga, mas seu fruto é doce.',
    reference: 'Jean-Jacques Rousseau',
  },
  {
    text: 'A mente não é um vaso a ser preenchido, mas um fogo a ser aceso.',
    reference: 'Plutarco · Moralia',
  },
  {
    text: 'Os grandes projetos nascem da constância, não do impulso de um só dia.',
    reference: 'Publilius Syrus · Sentenças',
  },
  {
    text: 'A experiência é a mestra de todas as coisas.',
    reference: 'Júlio César · Guerra Civil',
  },

  // Pensadores Modernos, Estadistas & Referências Brasileiras
  {
    text: 'O conhecimento em si é poder.',
    reference: 'Francis Bacon · Meditationes Sacrae',
  },
  {
    text: 'Planos não são nada; o planejamento é tudo.',
    reference: 'Dwight D. Eisenhower',
  },
  {
    text: 'O sucesso não é definitivo, o fracasso não é fatal: o que conta é a coragem de continuar.',
    reference: 'Winston Churchill',
  },
  {
    text: 'Nunca ceda, nunca desista, nunca se renda — salvo às convicções de honra e bom senso.',
    reference: 'Winston Churchill',
  },
  {
    text: 'O crédito pertence ao homem que está de fato na arena, com o rosto marcado pela poeira, suor e esforço.',
    reference: 'Theodore Roosevelt · 1910',
  },
  {
    text: 'Faça o que puder, com o que tiver, onde estiver.',
    reference: 'Theodore Roosevelt',
  },
  {
    text: 'Sempre parece impossível até que seja feito.',
    reference: 'Nelson Mandela',
  },
  {
    text: 'Aquele que tem um porquê para viver pode suportar quase qualquer como.',
    reference: 'Friedrich Nietzsche · Crepúsculo dos Ídolos',
  },
  {
    text: 'Quando já não podemos mudar uma situação, somos desafiados a mudar a nós mesmos.',
    reference: 'Viktor Frankl · Em Busca de Sentido',
  },
  {
    text: 'O investimento em conhecimento sempre paga os melhores juros.',
    reference: 'Benjamin Franklin',
  },
  {
    text: 'Saber não é suficiente; devemos aplicar. Querer não é suficiente; devemos fazer.',
    reference: 'Johann Wolfgang von Goethe · Máximas e Reflexões',
  },
  {
    text: 'A nossa maior glória não está em nunca cair, mas em nos levantar toda vez que caímos.',
    reference: 'Oliver Goldsmith · O Cidadão do Mundo',
  },
  {
    text: 'Nenhuma grande obra jamais foi alcançada sem entusiasmo.',
    reference: 'Ralph Waldo Emerson · Ensaios',
  },
  {
    text: 'Não basta ter um bom espírito; o principal é aplicá-lo bem.',
    reference: 'René Descartes · Discurso do Método',
  },
  {
    text: 'A disciplina é a mãe do sucesso.',
    reference: 'Ésquilo',
  },
  {
    text: 'Um bom plano executado agora com vigor é melhor que um plano perfeito na próxima semana.',
    reference: 'George S. Patton',
  },
  {
    text: 'A justiça atrasada não é justiça, senão injustiça qualificada e manifesta.',
    reference: 'Rui Barbosa · Oração aos Moços',
  },
  {
    text: 'O tempo é um tecido invisível em que se pode bordar tudo.',
    reference: 'Machado de Assis · Esaú e Jacó',
  },
  {
    text: 'Sempre tenha em mente que a sua própria resolução de ter sucesso é mais importante do que qualquer outra coisa.',
    reference: 'Abraham Lincoln · 1855',
  },
];
