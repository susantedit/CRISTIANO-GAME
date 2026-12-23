/* Life story data, 5 February 1985 to August 2003. Owner: early-life historian.
   Evidence, confidence and disagreements between sources: context/research/early-life.md. Checked 23 December 2026. */
(function () {
  'use strict';
  window.G = window.G || {};
  var L = G.life = G.life || { chapters: {}, timeline: [], people: [], narration: {} };

  // Sources used more than once
  var CAIOLI = 'https://www.litres.ru/book/luka-kayoli/krishtianu-ronaldu-oderzhimyy-sovershenstvom-8683844/chitat-onlayn/'; // free official sample of Luca Caioli's biography, chapters 1 to 6, in Russian
  var CAIOLI_BIRTH = 'https://klaxi.blogspot.com/2012/03/?m=0'; // copy of the first extract that Goal.com printed in March 2012
  var CAIOLI_TRIAL = 'https://www.goal.com/en/news/he-was-courageous-mentally-he-was-indestructible-why/blte6eb415b5974edd5';
  var TPT = 'https://www.theplayerstribune.com/articles/cristiano-ronaldo-madrid-english';
  var BEE = 'https://www.goal.com/en/news/the-little-bee-who-always-cried-the-story-of-young-ronaldos-path-/blt35da2b47b64c9fe4';
  var MAKING = 'https://www.thepapare.com/?p=2924'; // Goal, January 2014, reprinted
  var DN_DOLORES = 'https://www.dn.pt/arquivo/diario-de-noticias/maria-dolores-aveiro-a-mao-de-deus-9740922.html';
  var OBS_FAMILY = 'https://observador.pt/especiais/genealogia-ronaldo/';
  var AFP = 'https://worldsoccertalk.com/news/cristiano-ronaldo-the-skinny-kid-who-brought-fame-to-funchal-20160528-CMS-173336.html';
  var UNIVERSO = 'https://www.eluniverso.com/2009/06/30/1/1372/ronaldo-un-nio-especial-ansia-ganadora.html';
  var UEFA_PEREIRA = 'https://www.uefa.com/uefachampionsleague/news/01d5-0e70b99b2621-f1be4ca7f744-1000--experience-told-me-he-was-destined-to-be-great';
  var PEREIRA_DEBT = 'https://www.noticiasaominuto.com/desporto/652109/a-divida-de-5-mil-contos-que-fez-ronaldo-chegar-ao-sporting';
  var PEREIRA_CRIED = 'https://www.goal.com/en-us/news/ronaldo-cried-for-days-after-joining-sporting-reveals-the/blt8ebfd0d319862364';
  var OBS_SWEEP = 'https://observador.pt/programas/atualidade/miudo-cristiano-ronaldo-varrer-rua/';
  var OBS_FANTRAU = 'https://observador.pt/factchecks/fact-check-cristiano-ronaldo-confessou-que-deve-tudo-a-antigo-colega-do-sporting-a-albert-fantrau/';
  var MALDITA = 'https://maldita.es/malditobulo/20231006/cristiano-ronaldo-exito-albert-fantrau/';
  var SEMEDO = 'https://inside.fifa.com/news/growing-up-with-cristiano-2756156-x1858';
  var SEMEDO_CM = 'https://www.cmjornal.pt/desporto/futebol/detalhe/cr7_mudou_a_minha_vida';
  var PONTES = 'https://leonino.pt/leonel-pontes-fala-de-castigo-dado-a-cristiano-ronaldo-nos-tempos-do-sporting-ate-a-mim-me-custou';
  var CART = 'https://bleacherreport.com/articles/2788140-ronaldos-ex-best-friend-and-teammate-fabio-ferreira-portugals-lost-talent';
  var ITV = 'https://observador.pt/2019/09/18/a-senhora-do-mcdonalds-a-festa-de-peruca-e-a-confissao-de-ronaldo-acho-que-mereco-ser-o-jogador-com-mais-bolas-de-ouro/';
  var LECA = 'https://www.dn.pt/desportos/interior/paula-leca-o-meu-filho-achava-que-nunca-na-vida-poderia-ter-dado-um-hamburguer-ao-ronaldo-11318852.html';
  var HEART = 'https://thelist.com/628692/the-truth-behind-cristiano-ronaldos-heart-condition';
  var HEART_FR = 'https://www.maxifoot.fr/football/article-6604.htm';
  var WIKI = 'https://en.wikipedia.org/wiki/Cristiano_Ronaldo';
  var UEFA_DEBUT = 'https://www.uefa.com/uefachampionsleague/news/023c-0e976af10937-6aed2a57b183-1000--memories-of-ronaldo-s-debut-on-this-day-in-2002/';
  var DN_2003 = 'https://www.dn.pt/edicao-do-dia/06-ago-2018/ha-15-anos-ronaldo-convenceu-ferguson-a-assinar-o-casamento-perfeito-9681633.html';
  var OSHEA = 'https://www.planetfootball.com/nostalgia/remembering-when-ronaldos-man-utd-audition-gave-oshea-a-migraine';
  var BUTT = 'https://www.record.pt/internacional/paises/inglaterra/man--united/amp/quando-o-plantel-do-united-ficou-retido-em-alvalade-por-causa-de-ronaldo-tres-horas-no-estacionamento';
  var CARD = 'https://www.sportsjoe.ie/football/21-years-on-cristiano-ronaldos-first-ever-club-licence-discovered-30146';
  var HOUSE = 'https://www.noticiasaominuto.com/fama/3060105/katia-revela-foto-unica-da-casa-onde-viveu-a-familia-aveiro-na-madeira';
  var KATIA = 'https://www.noticiasaominuto.com/fama/1610234/sou-o-exemplo-de-que-nao-sao-precisos-cursos-de-letras-para-ser-alguem';
  var EU = 'https://european-union.europa.eu/principles-countries-history/country-profiles/portugal_en';

  L.chapters.home = {
    id: 'home',
    title: 'The house on the hill',
    place: 'Quinta do Falcão, Santo António, Funchal',
    years: '1985 to 1991',
    intro: [
      'Madeira is a steep green island in the Atlantic. Tourists stay by the sea.',
      'Higher up, in the parish of Santo António, a family of six shares a small house.',
      'Walk through the rooms. Everything he became starts here.'
    ],
    outro: [
      'There was little money, but there was a ball, and there were people who kept him going.',
      'Next, the street outside the door.'
    ],
    memories: [
      { id: 'home-birth', date: '5 February 1985', title: 'Two names',
        text: 'He was born at 10.20 on a Tuesday morning in Funchal, the fourth child of Dolores and Dinis Aveiro. An aunt who worked in an orphanage suggested Cristiano. His parents added Ronaldo, after Ronald Reagan, the actor who had become president of the United States.',
        src: [CAIOLI_BIRTH, DN_DOLORES, OBS_FAMILY] },
      { id: 'home-baptism', date: '1985', title: 'Late for his own baptism',
        text: 'The baptism was at six, but his father\'s club, Andorinha, had a match at four. Dinis was the kit man. The godfather, Fernão Barros Sousa, was playing. Both men reached the church of Santo António half an hour late, and the priest had to be persuaded to go ahead.',
        src: [BEE, CAIOLI_BIRTH] },
      { id: 'home-house', date: 'Late 1980s', title: 'A roof that leaked',
        text: 'Home was number 27A, Quinta do Falcão, a small concrete house for six people. The children shared a room. In a storm the roof leaked in many places. Dolores carried bricks and mortar home from the town hall to patch it. The house was pulled down in 2007.',
        src: [CAIOLI_BIRTH, CAIOLI, WIKI, HOUSE] },
      { id: 'home-mother', date: 'His mother\'s story', title: 'What Dolores carried',
        text: 'Dolores lost her mother at about six and spent part of her childhood in an orphanage. At 13 she left school to weave baskets. At 20 she went to France to clean houses, then came home to her children. In Funchal she worked long days as a cook and cleaner to feed the family.',
        src: [DN_DOLORES, CAIOLI_BIRTH, OBS_FAMILY] },
      { id: 'home-father', date: 'His father\'s story', title: 'The gardener who had been to war',
        text: 'Dinis Aveiro was sent to Angola as a young soldier in 1974 and 1975, at the end of Portugal\'s colonial war. The family say he came back a changed man, and he later drank heavily. He worked as a council gardener and looked after the kit at Andorinha.',
        src: [OBS_FAMILY, DN_DOLORES, BEE] },
      { id: 'home-siblings', date: '1980s', title: 'Elma, Hugo and Katia',
        text: 'Three older children were already in the house. Cristiano played in old boots handed down by his brother Hugo or by cousins. Katia said later that in their home you either studied or went out to work. At 20 she moved to England, where she worked in a hotel and cleaned houses.',
        src: [TPT, KATIA, OBS_FAMILY] },
      { id: 'home-ball', date: 'About 1988', title: 'He slept with the ball',
        text: 'His family say he found the ball at two or three, playing in the yard. One Christmas his godfather gave him a radio-controlled car, hoping it might interest him. He went back to the ball. It was under his arm wherever he went, and at night it was in his bed.',
        src: [CAIOLI_BIRTH, CAIOLI] }
    ]
  };

  L.chapters.madeira = {
    id: 'madeira',
    title: 'The street was the pitch',
    place: 'Quinta do Falcão, Funchal',
    years: '1989 to 1992',
    intro: [
      'There was no football ground near the house, so the children used the road.',
      'Cars, buses and motorbikes came through the middle of every match.',
      'Find your friends and play until somebody\'s mother calls.'
    ],
    outro: [
      'He learned to dribble between kerbs, cars and bigger boys.',
      'One man kept telling him to try a real team. It was his father.'
    ],
    memories: [
      { id: 'madeira-street', date: 'About 1990', title: 'Stop for the car',
        text: 'The first pitch was the road itself. Two stones made a goal. When a car or a bus came, the children picked up the stones, waited, and put them back. He later wrote that he was completely happy doing that every day. Teams were made of friends, cousins and neighbours, many of them older.',
        src: [TPT, CAIOLI, AFP] },
      { id: 'madeira-garden', date: 'About 1990', title: 'The garden of Senhor Agostinho',
        text: 'The street game had one natural break: the ball flying into somebody\'s garden. The worst place for it to land belonged to an old neighbour, Senhor Agostinho. According to a biography of Ronaldo, he would threaten to burst the ball and complain to Dolores and the other mothers.',
        src: [CAIOLI] },
      { id: 'madeira-window', date: 'About 1991', title: 'Out of the window',
        text: 'Dolores would send him to his room to do his homework. He always said there was none. When she went to cook, he climbed out of the window with a yogurt or some fruit and the ball. She says he sometimes stayed out playing until half past nine at night.',
        src: [CAIOLI] },
      { id: 'madeira-socks', date: 'About 1991', title: 'A ball made of socks',
        text: 'One of his teachers, Maria dos Santos, remembered a cheerful, well-behaved boy who took part in everything. But as soon as he left the classroom there was only football. Often there was no real ball at school. So he made one out of socks, and the game in the playground went on.',
        src: [CAIOLI] },
      { id: 'madeira-bakery', date: 'About 1991', title: 'Cakes at closing time',
        text: 'His childhood friend Rui Alves tried to interest him in other games, without success. At the end of the day the boys would go to the bakery and wait for the cakes that had not been sold. That was their treat. Even there, Rui said, Cristiano had the ball with him.',
        src: [MAKING] },
      { id: 'madeira-neighbour', date: 'About 1991', title: 'It never touched the ground',
        text: 'Adelino Andrade lived near the Aveiro family. He remembered a boy of six in front of the house, alone, keeping the ball in the air again and again without letting it drop. Another neighbour recalled him running everywhere with bare feet, a child like all the others.',
        src: [AFP, UNIVERSO] },
      { id: 'madeira-broom', date: 'Date not known', title: 'The boy with the broom', label: 'Often told, not confirmed',
        text: 'A 2015 film about his life includes old video of him as a smiling boy, sweeping a road with a broom. That much is real. Many websites say he swept streets for money. We found no interview or record that supports it. The clean-up you play here is our own scene.',
        src: [OBS_SWEEP, 'https://x.com/bestgug/status/1225825207924867072', 'https://gulfnews.com/sport/football/from-cleaning-streets-to-football-icon-revisiting-cristiano-ronaldos-inspiring-journey-1.500181197'] }
    ]
  };

  L.chapters.andorinha = {
    id: 'andorinha',
    title: 'The little bee',
    place: 'CF Andorinha, Santo António',
    years: '1992 to 1995',
    intro: [
      'Andorinha means swallow. It was a small club with a rough pitch on the hillside.',
      'His father looked after the kit. His cousin was already in the team.',
      'Put on the shirt. This is his first club.'
    ],
    outro: [
      'Andorinha lost often. He hated it, cried about it, and came back the next week.',
      'By now the two biggest clubs on the island had heard about him.'
    ],
    memories: [
      { id: 'andorinha-first', date: '1992', title: 'A shirt and some rules',
        text: 'He was about seven. His cousin Nuno played for Andorinha, and his father kept asking him to try it too. He went because it would make his father proud. On the first day he did not understand all the rules. He loved it anyway, and above all he loved to win.',
        src: [TPT, MAKING, CAIOLI] },
      { id: 'andorinha-coach', date: '1992', title: 'The first coach',
        text: 'Francisco Afonso was a primary school teacher and Ronaldo\'s first coach. He remembered a small, determined boy, quick and good with both feet. He began in defence but soon moved up the pitch, because he wanted to be involved in everything. If he could not play, he was distraught.',
        src: [MAKING, CAIOLI] },
      { id: 'andorinha-kit', date: 'Early 1990s', title: 'Dinis and the kit bags',
        text: 'After his job in the council gardens, Dinis looked after the shirts and the balls at Andorinha. The boy went with him. He always had a ball in his hands or at his feet, and he tried to copy the dribbles of the older players. The groundsman, Rui, said it was not easy to get it off him.',
        src: [BEE, OBS_FAMILY] },
      { id: 'andorinha-wave', date: 'About 1992', title: 'The day they came to watch',
        text: 'His father stood at every match in his work trousers, usually alone, and reported the goals at dinner. Then one day, warming up, the boy looked across and saw his mother and sisters sitting close together. They did not cheer. They waved. He wrote that he felt protected and loved.',
        src: [TPT] },
      { id: 'andorinha-bee', date: '1993', title: 'Crybaby and little bee',
        text: 'He had two nicknames. One was abelhinha, little bee, because he was small, quick and never still. The other was crybaby. His team-mate Ricardo Santos said he cried when he did not get the ball and he cried when they lost. He was also almost always their best scorer.',
        src: [BEE] },
      { id: 'andorinha-camacha', date: '1993-94 season', title: 'Two down at half-time',
        text: 'Against Camacha, one of the best teams on the island, Andorinha were losing 2-0 at the break. The club president, Rui Santos, said the boy was sobbing. He went back out, scored twice, and they won 3-2. Before games he expected to lose, his father had to talk him into playing.',
        src: [CAIOLI] },
      { id: 'andorinha-head', date: 'About 1994', title: 'The match that got away',
        text: 'Andorinha were leading 3-0 when he had to go off injured. They lost 4-3 without him. People at the club still tell the story, and the details change. In one version he had scored all three goals, was taken to hospital with a blow to the head, and came back bandaged to find the game lost.',
        src: [BEE, MAKING, AFP] }
    ]
  };

  L.chapters.nacional = {
    id: 'nacional',
    title: 'Black and white',
    place: 'CD Nacional, Funchal',
    years: '1995 to 1997',
    intro: [
      'Nacional and Marítimo are the two big clubs of Madeira. Both wanted him.',
      'He was ten, thin, and faster than boys three years older.',
      'Here he has to learn the hardest thing for him: to pass.'
    ],
    outro: [
      'At Nacional they thought he was the best young player on the island.',
      'His godfather picked up the telephone and called a man who knew people in Lisbon.'
    ],
    memories: [
      { id: 'nacional-choice', date: '1995', title: 'The missed meeting',
        text: 'His father wanted him to join Marítimo. The boy supported them, and their old ground was close to home. His godfather was at Nacional. Andorinha\'s president called both clubs to a meeting. The man from Marítimo did not come. So Cristiano went to Nacional.',
        src: [CAIOLI] },
      { id: 'nacional-price', date: '1995', title: 'Twenty footballs',
        text: 'His first transfer cost twenty footballs and two sets of junior kit. That was what Nacional gave Andorinha for him. A later report says Nacional also promised to pay for his travel and to give him 5,000 escudos a month, about 25 euros. Years later Andorinha became famous for that deal.',
        src: [CAIOLI, UNIVERSO] },
      { id: 'nacional-mother', date: '1995', title: 'Too quick to catch',
        text: 'Dolores was worried. He was only ten, very thin, and playing against bigger boys who could break his leg. Dinis was not worried at all. She remembers his answer: they would never catch him, because he ran too fast. The coaches had a simpler worry. They told him to eat more.',
        src: [CAIOLI] },
      { id: 'nacional-pass', date: '1995-96', title: 'Learning to pass',
        text: 'He could take the ball from one end to the other without giving it to anyone. His coach António Mendonça had to teach him that football is a team game. He got angry and cried when things went wrong. His team-mates put up with it, because they were winning 9-0 and 10-0.',
        src: [CAIOLI, UNIVERSO] },
      { id: 'nacional-title', date: '1996', title: 'The first title',
        text: 'In the 1995-96 season Nacional won their league for boys of ten to twelve. It was his first championship. His coach said the road had taught him to avoid kicks and stand up to bigger boys, and it had made him brave. Clubs on the mainland, Porto and Boavista among them, began to take an interest.',
        src: [CAIOLI] },
      { id: 'nacional-captain', date: '1996-97', title: 'Captain',
        text: 'In his second year Pedro Talhinhas was his coach and Cristiano was captain. He was often picked against boys three years older, and he often stood out. Talhinhas remembered that he hated losing even in training. If they were behind during a match, he played on in tears.',
        src: [BEE, UNIVERSO] },
      { id: 'nacional-call', date: 'Early 1997', title: 'The phone call',
        text: 'His godfather took him to meet João Marques de Freitas, a magistrate who led the Sporting supporters in Madeira. He had never seen the boy play. He rang Aurélio Pereira, who found young players for Sporting in Lisbon, and then asked Dolores for permission. She said yes the same day.',
        src: [BEE, MAKING, PEREIRA_DEBT] }
    ]
  };

  L.chapters.leaving = {
    id: 'leaving',
    title: 'Leaving the island',
    place: 'Funchal airport and Lisbon',
    years: '1997',
    intro: [
      'He is 12. Until this spring he had never been on a plane.',
      'Lisbon is almost a thousand kilometres away, across the sea.',
      'Say goodbye. Then walk to the gate.'
    ],
    outro: [
      'He had a bed, a few new friends and a phone card.',
      'Now he had to stay.'
    ],
    memories: [
      { id: 'leaving-trial', date: 'Easter 1997', title: 'The first flight',
        text: 'His godfather travelled with him to a trial at Sporting. He was so nervous that he did not sleep the night before. The coaches Paulo Cardoso and Osvaldo Silva saw a thin boy, until he had the ball. Cardoso turned and said this one was different. The other boys crowded round him.',
        src: [CAIOLI_TRIAL, PEREIRA_DEBT] },
      { id: 'leaving-debt', date: 'April to June 1997', title: 'A boy for a debt',
        text: 'Nacional owed Sporting 4,500 contos, about 22,500 euros, over a player called Franco. They offered the boy instead. Nobody paid that much for a 12-year-old. On 28 June Aurélio Pereira wrote to his directors that it might seem absurd, but it would be a great investment. They agreed.',
        src: [CAIOLI_TRIAL, UEFA_PEREIRA, PEREIRA_DEBT] },
      { id: 'leaving-farewell', date: 'Last week of August 1997', title: 'The airport',
        text: 'He left Madeira at the end of August. His mother and sisters were crying, and so was he. He has said that even when the plane was in the air he thought of them still crying behind him, and that made him cry again. He was 12 years old.',
        src: [CAIOLI] },
      { id: 'leaving-room', date: 'Autumn 1997', title: 'Under the stadium',
        text: 'Sporting housed the boys from far away in rooms at the old Alvalade stadium. He was the youngest there. He shared with Fábio Ferreira, José Semedo and Miguel Paixão. Others came from the Algarve, the north and Mozambique. The day was fixed: school until five, then training.',
        src: [CAIOLI, BEE, LECA] },
      { id: 'leaving-phone', date: 'Autumn 1997', title: 'Fifty units',
        text: 'He bought phone cards of fifty units and called home two or three times a week. Hearing his mother made it harder, and he often cried. Dolores told him to ignore the boys who laughed at him. When he said he could not go on, she took a plane to Lisbon.',
        src: [CAIOLI] },
      { id: 'leaving-visits', date: '1997 to 1998', title: 'Every four months',
        text: 'He has called it the most difficult time in his life. The accent sounded like another language, everything was different, and he knew nobody. The family could only afford to visit about every four months. He wrote: "I cried almost every day." Football, he said, kept him going.',
        src: [TPT, PEREIRA_CRIED] },
      { id: 'leaving-fantrau', date: 'Shared online since about 2012', title: 'The friend who passed the ball', label: 'A popular story that is not true',
        text: 'The famous story says a boy named Albert Fantrau gave him the ball so that Sporting would choose him. Sporting told a Portuguese newspaper that no player of that name existed. The boy in the photo is João Oliveira, a real team-mate. Sporting took Ronaldo after a trial, not a goal contest.',
        src: [OBS_FANTRAU, MALDITA, CAIOLI_TRIAL] }
    ]
  };

  L.chapters.sporting = {
    id: 'sporting',
    title: 'Homesick in Lisbon',
    place: 'Sporting CP, Lisbon',
    years: '1997 to 2002',
    intro: [
      'Sporting had trained Figo and Futre. Now they had a boy from the islands who cried almost every day.',
      'On the pitch he knew what to do. In the classroom he did not.',
      'These are the years that made him hard to beat.'
    ],
    outro: [
      'He had survived the teasing, the punishments and an operation on his heart.',
      'The first team was training on the next pitch.'
    ],
    memories: [
      { id: 'sporting-accent', date: '1997 to 1999', title: 'They laughed at his voice',
        text: 'On his first day at school in Lisbon he arrived late, said his name, and heard the others laugh at his Madeiran accent. In his second year the club sent him home because he was so unhappy. His godfather told the family that his future was in Lisbon, and he went back.',
        src: [CAIOLI, BEE, UNIVERSO] },
      { id: 'sporting-rules', date: 'About 1998', title: 'Not on the list',
        text: 'Sporting were going to Madeira to play Marítimo, and his family and friends planned to cheer. That week he behaved badly towards a member of staff. The club left him behind. He read the team list four times and cried. His tutor, Leonel Pontes, said it hurt him too.',
        src: [PONTES, CAIOLI] },
      { id: 'sporting-burgers', date: 'About 1997 to 1999', title: 'Burgers at closing time',
        text: 'At about eleven at night the hungry boys went to a McDonald\'s by the stadium and asked for burgers left over. In 2019 he told British television about Edna and two other women who gave them food, and asked to find them. Within two days Portuguese radio found Paula Leça, who remembered a shy boy.',
        src: [ITV, LECA] },
      { id: 'sporting-semedo', date: 'About 1999', title: 'One more bed',
        text: 'José Semedo came from a poor and dangerous part of Setúbal. After about two years the club decided he could no longer live in. Ronaldo asked them to put another bed in his room and said they could share the wardrobe. Semedo stayed and became a professional. "He changed my life," he said.',
        src: [SEMEDO, SEMEDO_CM] },
      { id: 'sporting-night', date: '1997 to 2002', title: 'One o\'clock in the gym',
        text: 'People told him he was good but too small. So he left the dormitory at night to train. Staff found him in the gym at one in the morning. He ran with weights on his ankles, stayed after practice for free kicks, and ate two bowls of soup at every meal.',
        src: [TPT, CAIOLI, SEMEDO] },
      { id: 'sporting-heart', date: '2000', title: 'A heart that beat too fast',
        text: 'When he was 15 the club noticed that his heart raced even at rest. Dolores flew over to sign the papers. She said doctors used "a sort of laser" to treat the cause. By her account he went in one morning, came out that afternoon, and was training again within days.',
        src: [HEART, HEART_FR, CAIOLI, WIKI] }
    ]
  };

  L.chapters.debut = {
    id: 'debut',
    title: 'Number 28',
    place: 'José Alvalade stadium, Lisbon',
    years: '2002 to 2003',
    intro: [
      'He was 17, thin and very quick, with 28 on his back.',
      'The old stadium was in its last season. The new one was rising beside it.',
      'He had one year to show what he could do.'
    ],
    outro: [
      'He had played 31 games and scored five goals for Sporting.',
      'Six days after that friendly he belonged to Manchester United.'
    ],
    memories: [
      { id: 'debut-climb', date: 'August 2001', title: 'Up through the teams',
        text: 'At 16 he signed his first professional contract. In a single season he moved up through Sporting\'s under-16, under-17 and under-18 teams and beyond. The first-team coach, László Bölöni, sometimes let him train with the men. The doctors said it was too soon to play him there, because he was still growing.',
        src: [CAIOLI, WIKI] },
      { id: 'debut-betis', date: '3 August 2002', title: 'The goal nobody expected',
        text: 'Bölöni moved him from the centre to the left wing, where his speed counted. In a friendly against Real Betis he came on near the end. The score was 2-2. He beat the goalkeeper to the ball and curled it in from a very tight angle. Some broadcasters gave the goal to somebody else.',
        src: [CAIOLI, UEFA_DEBUT] },
      { id: 'debut-inter', date: '14 August 2002', title: 'The first real match',
        text: 'His official debut came against Inter Milan in Champions League qualifying. He was 17 and replaced Toñito just before the hour. The game ended 0-0. A reporter there remembered a couple of dribbles on the right and a fan telling his neighbour that this was the kid he had been talking about.',
        src: [UEFA_DEBUT, CAIOLI] },
      { id: 'debut-moreirense', date: '7 October 2002', title: 'Sixty metres',
        text: 'Against Moreirense he took the ball near halfway, ran about sixty metres past defenders and scored. Later he headed another in a 3-0 win. He was 17 years, eight months and two days old, then the youngest scorer in Sporting\'s history. In the stand, his mother fainted.',
        src: [CAIOLI, WIKI, TPT] },
      { id: 'debut-father', date: 'October 2002', title: 'Dinis and the radio',
        text: 'His father missed that night. Andorinha were playing at the same time, so he followed the Sporting match on the radio. Reporters found him in Madeira the next day. He had bought a ticket for the next game. It would be his first visit to Lisbon in six years.',
        src: [CAIOLI] },
      { id: 'debut-toulon', date: '21 June 2003', title: 'The youngest at Toulon',
        text: 'Portugal\'s under-20 team won the Toulon tournament in France, coming from behind to beat Italy 3-1 in a final where both sides had a player sent off. He was 18, the youngest player in the final. Scouts from big European clubs were watching. Arsenal invited him and his mother to visit London.',
        src: [CAIOLI] },
      { id: 'debut-united', date: '6 August 2003', title: 'The perfect night',
        text: 'Sporting opened their new stadium against Manchester United and won 3-1. He did not score, but he left the defender John O\'Shea dizzy. United\'s players told Alex Ferguson to sign him, and their bus waited while the clubs talked. One biography says a deal was already agreed the night before. It was announced on 12 August.',
        src: [DN_2003, OSHEA, BUTT, CAIOLI] }
    ]
  };

  var T = [
    { y: 1985, date: '5 February 1985', title: 'Born in Funchal', kind: 'life', src: [CAIOLI_BIRTH, DN_DOLORES],
      text: 'Cristiano Ronaldo dos Santos Aveiro is born at 10.20 in the morning, the fourth child of Dolores and Dinis.' },
    { y: 1985, date: '1985', title: 'Baptised in Santo António', kind: 'life', src: [BEE],
      text: 'His father and godfather arrive late because Andorinha have a match.' },
    { y: 1986, date: '1 January 1986', title: 'Portugal joins the European Community', kind: 'life', src: [EU, CAIOLI],
      text: 'He is ten months old. In the years that follow, European money begins to change poor districts like Quinta do Falcão.' },
    { y: 1987, date: 'About 1987', title: 'The first ball', kind: 'life', src: [CAIOLI_BIRTH],
      text: 'At two or three he starts to play with a ball in the yard and on Lombinho Street.' },
    { y: 1988, date: 'About 1988', title: 'The toy car', kind: 'life', src: [CAIOLI],
      text: 'His godfather gives him a radio-controlled car one Christmas. He prefers the ball. The year is not recorded.' },
    { y: 1989, date: 'About 1989', title: 'Nursery school', kind: 'life', src: [CAIOLI],
      text: 'He goes to the Externato de São João da Ribeira, a school run by Franciscan nuns. The exact year is not recorded.' },
    { y: 1990, date: 'About 1990', title: 'Football in the road', kind: 'life', src: [TPT, CAIOLI],
      text: 'Two stones for a goal. The match stops each time a car comes.' },
    { y: 1991, date: '1991', title: 'Primary school and first visits to Andorinha', kind: 'life', src: [CAIOLI, UNIVERSO, AFP],
      text: 'At six he starts school and goes with his father to the club. A neighbour sees him keep the ball up alone in front of the house.' },
    { y: 1992, date: '1992', title: 'Joins Andorinha', kind: 'club', src: [TPT, WIKI, MAKING],
      text: 'At about seven he joins his first club, where his cousin Nuno plays and his father looks after the kit.' },
    { y: 1993, date: '1993-94 season', title: 'From 2-0 down to 3-2', kind: 'club', src: [CAIOLI],
      text: 'He cries at half-time against Camacha, then scores twice as Andorinha turn the match round.' },
    { y: 1994, date: '1994-95 season', title: 'Player number 17,182', kind: 'club', src: [CARD, CAIOLI],
      text: 'The Funchal football association gives him his first player\'s card, for Andorinha.' },
    { y: 1995, date: '1995', title: 'Moves to Nacional', kind: 'club', src: [CAIOLI, BEE, WIKI],
      text: 'At ten he changes club for twenty footballs and two sets of kit.' },
    { y: 1996, date: '1995-96 season', title: 'First championship', kind: 'award', src: [CAIOLI],
      text: 'Nacional win their league for boys of ten to twelve.' },
    { y: 1997, date: '17 April 1997', title: 'Passes the trial at Sporting', kind: 'club', src: [CAIOLI_TRIAL],
      text: 'Two coaches sign his trial card: exceptional talent, excellent technique.' },
    { y: 1997, date: '28 June 1997', title: 'A debt is cancelled', kind: 'club', src: [CAIOLI_TRIAL, PEREIRA_DEBT],
      text: 'Aurélio Pereira asks Sporting to accept the boy instead of the money Nacional owes them.' },
    { y: 1997, date: 'Late August 1997', title: 'Leaves home at 12', kind: 'life', src: [CAIOLI, TPT],
      text: 'He flies to Lisbon to live and train at Sporting. His mother and sisters cry at the goodbye.' },
    { y: 1998, date: 'About 1998', title: 'Almost gives up', kind: 'setback', src: [BEE, UNIVERSO],
      text: 'In his second year he goes back to Madeira, unhappy. His godfather persuades the family that he must return.' },
    { y: 1999, date: 'About 1999', title: 'Leaves school', kind: 'life', src: [WIKI, CAIOLI],
      text: 'At 14 he agrees with his mother and his tutor to stop his lessons and give everything to football. He had been expelled after throwing a chair. He said the teacher had disrespected him.' },
    { y: 2000, date: '2000', title: 'Heart procedure', kind: 'setback', src: [HEART, HEART_FR, WIKI],
      text: 'At 15 he is treated for a racing heart. He is training again within days.' },
    { y: 2001, date: 'August 2001', title: 'First professional contract', kind: 'club', src: [CAIOLI],
      text: 'He is 16. The agreement is for four years. That season he plays for one Sporting age group after another.' },
    { y: 2002, date: '14 August 2002', title: 'First-team debut', kind: 'club', src: [UEFA_DEBUT],
      text: 'He comes on against Inter Milan in Champions League qualifying, aged 17. It ends 0-0.' },
    { y: 2002, date: '7 October 2002', title: 'First official goals', kind: 'club', src: [CAIOLI, WIKI],
      text: 'He scores twice in a 3-0 win over Moreirense.' },
    { y: 2003, date: '21 June 2003', title: 'Wins the Toulon tournament', kind: 'country', src: [CAIOLI],
      text: 'Portugal\'s under-20 team beat Italy 3-1 in the final.' },
    { y: 2003, date: '6 August 2003', title: 'The friendly against Manchester United', kind: 'club', src: [DN_2003, OSHEA],
      text: 'Sporting win 3-1 on the night their new stadium opens. Six days later his move to United is announced.' },
    { y: 2003, date: '12 August 2003', title: 'Signs for Manchester United', kind: 'club', src: [WIKI],
      text: 'The fee is about 12 million pounds, then a record in England for a teenager.' }
  ];
  T.forEach(function (t) { L.timeline.push(t); });

  var P = [
    { id: 'dolores', name: 'Maria Dolores dos Santos Aveiro', role: 'Mother', src: [DN_DOLORES, OBS_FAMILY, CAIOLI],
      text: 'Born in 1954. A cook and cleaner who lost her own mother as a small girl. She kept the family going, let him leave at 12, and flew to Lisbon when he needed her.' },
    { id: 'dinis', name: 'José Dinis Aveiro', role: 'Father', src: [OBS_FAMILY, TPT, DN_DOLORES],
      text: 'Born in 1953. A council gardener and kit man at Andorinha who had served in Angola. He watched every match his son played there. He died in September 2005.' },
    { id: 'elma', name: 'Elma Aveiro', role: 'Eldest sister', src: [DN_DOLORES, CAIOLI, TPT],
      text: 'The first child. She has said the family knew he was gifted but never dreamed how far he would go.' },
    { id: 'hugo', name: 'Hugo Aveiro', role: 'Brother', src: [DN_DOLORES, TPT, CAIOLI],
      text: 'Seven months old when their father came back from Angola. Like him, a Benfica supporter. His old boots went to his little brother.' },
    { id: 'katia', name: 'Katia Aveiro', role: 'Sister', src: [KATIA, HOUSE, OBS_FAMILY],
      text: 'The third child. She went to England at 20 to work in a hotel and clean houses. In 2026 she shared a photograph of the house where they grew up.' },
    { id: 'godfather', name: 'Fernão Barros Sousa', role: 'Godfather', src: [BEE, CAIOLI, CAIOLI_TRIAL],
      text: 'A player at Andorinha and later head of youth football at Nacional. He brought him to Nacional, took him to Lisbon and talked him into going back.' },
    { id: 'nuno', name: 'Nuno Viveiros', role: 'Cousin', src: [MAKING, AFP, CAIOLI],
      text: 'He played for Andorinha first and invited his cousin to join. He later looked after the CR7 Museum in Funchal.' },
    { id: 'rui-alves', name: 'Rui Alves', role: 'Childhood friend', src: [MAKING],
      text: 'He played in the streets with him and waited with him at the bakery for unsold cakes.' },
    { id: 'ricardo', name: 'Ricardo Santos', role: 'Team-mate at Andorinha', src: [BEE, AFP],
      text: 'He played beside him at eight and nine. He later coached the club.' },
    { id: 'afonso', name: 'Francisco Afonso', role: 'First coach, Andorinha', src: [MAKING, CAIOLI],
      text: 'A primary school teacher who had taught his sister Katia and coached young footballers in Madeira for 25 years.' },
    { id: 'mendonca', name: 'António Mendonça', role: 'Coach, Nacional', src: [CAIOLI, UNIVERSO],
      text: 'He taught him to use his team-mates. He said he had never seen such hunger to win.' },
    { id: 'talhinhas', name: 'Pedro Talhinhas', role: 'Coach, Nacional', src: [BEE, UNIVERSO],
      text: 'He made him captain in his second year and was his last coach in Madeira.' },
    { id: 'freitas', name: 'João Marques de Freitas', role: 'Sporting\'s man in Madeira', src: [BEE, MAKING, PEREIRA_DEBT],
      text: 'A magistrate who made the call to Lisbon that led to the trial.' },
    { id: 'pereira', name: 'Aurélio Pereira', role: 'Head of youth scouting, Sporting', src: [UEFA_PEREIRA, PEREIRA_CRIED, PEREIRA_DEBT],
      text: 'He persuaded Sporting to take the boy instead of the money. He and Ronaldo stayed in touch. He died in April 2025, aged 77.' },
    { id: 'cardoso', name: 'Paulo Cardoso', role: 'Coach, Sporting', src: [CAIOLI_TRIAL, CAIOLI],
      text: 'He watched the first trial session and saw at once that the boy was special.' },
    { id: 'silva', name: 'Osvaldo Silva', role: 'Coach, Sporting', src: [CAIOLI_TRIAL, BEE],
      text: 'He told the godfather that the boy was a diamond.' },
    { id: 'pontes', name: 'Leonel Pontes', role: 'Tutor, Sporting', src: [PONTES, CAIOLI],
      text: 'Also from Madeira. He was his guardian in Lisbon, went with him to school and training, and helped to punish him when he had to.' },
    { id: 'semedo', name: 'José Semedo', role: 'Room-mate and friend', src: [SEMEDO, SEMEDO_CM],
      text: 'He was the same age. Ronaldo asked the club to let him stay, and he went on to a career in England.' },
    { id: 'ferreira', name: 'Fábio Ferreira', role: 'Room-mate', src: [CART, CAIOLI],
      text: 'One of the great hopes of the same Sporting youth team, and a close friend in the dormitory years.' },
    { id: 'paixao', name: 'Miguel Paixão', role: 'Room-mate and friend', src: [CAIOLI, 'https://m.allfootballapp.com/news/EPL/Amazing-photos-of-Ronaldo-From-a-skinny-kid-to-his-football-registration-card/2222445'],
      text: 'He shared a room with him in Lisbon and remembers him racing cars away from the traffic lights. They are still friends.' },
    { id: 'oliveira', name: 'João Oliveira', role: 'Team-mate at Sporting', src: [OBS_FANTRAU, MALDITA],
      text: 'He is the boy in the 1998 photograph that the internet wrongly calls Albert Fantrau.' },
    { id: 'leca', name: 'Paula Leça', role: 'McDonald\'s worker, Lisbon', src: [LECA, 'https://observador.pt/2019/09/19/se-vier-o-convite-para-jantar-la-estarei-descoberta-uma-das-raparigas-dos-hamburgueres-de-cr7/'],
      text: 'She was 16 and had a part-time job by the stadium. With the manager\'s permission, she gave the boys burgers left at closing time.' },
    { id: 'boloni', name: 'László Bölöni', role: 'First-team coach, Sporting', src: [CAIOLI, WIKI],
      text: 'The Romanian coach who moved him to the wing and gave him his debut.' },
    { id: 'santos-coach', name: 'Fernando Santos', role: 'First-team coach, Sporting, 2003', src: [OSHEA, CAIOLI],
      text: 'He picked him against Manchester United. Thirteen years later he was his coach when Portugal won the European Championship.' }
  ];
  P.forEach(function (p) { L.people.push(p); });

  var N = L.narration;
  N['home-in'] = 'This is Funchal, on the island of Madeira, in the nineteen eighties. High above the hotels, in the parish of Santo António, six people live in a small house. The mother cooks and cleans for a living. The father looks after the public gardens. Their youngest child was born on the fifth of February, nineteen eighty-five. They called him Cristiano Ronaldo.';
  N['home-out'] = 'The roof leaked when it rained. The boots were second-hand. Nobody in this house could know what was coming. But a small boy went to sleep every night with a football beside him, and every morning he carried it out of the door and down into the street.';
  N['madeira-in'] = 'There was no pitch in Quinta do Falcão. There was only the road. The children put down two stones and called it a goal, and when a car came they picked them up again. He was the small one, playing against cousins and older boys. This is where he learned to keep the ball.';
  N['madeira-out'] = 'Some nights he was still out there at half past nine, and dinner had gone cold. The street taught him to dribble and to stay on his feet. It could not teach him to play in a team. His father worked with a small local club, and he had an idea.';
  N['andorinha-in'] = 'Nineteen ninety-two. He is seven years old, and he has a real shirt, a real pitch and real goals. The club is called Andorinha, the swallow. His father carries the bags and stands on the touchline in his work trousers. He does not miss a match. The boy does not like to lose.';
  N['andorinha-out'] = 'They called him the little bee, because he never stopped moving. They called him crybaby, because he could not bear to lose. Both names were true. Then, one day, his mother and sisters came to watch and waved from the side. He was ten when the bigger clubs came for him.';
  N['nacional-in'] = 'His new club wears black and white. It paid twenty footballs and two sets of kit for him. He is ten years old, thin as a stick, and often the best player on the field. His coaches have one lesson for him, and it is not about running or shooting. It is about passing.';
  N['nacional-out'] = 'By the spring of nineteen ninety-seven, everybody in Madeira football knew his name. His godfather believed the island was too small for him. A telephone rang in Lisbon. A ticket was bought. And a boy who had never been on a plane lay awake all night, waiting for the morning.';
  N['leaving-in'] = 'Sporting Lisbon have seen him play, and they want him. He is twelve years old. To follow football he must leave his mother, his father, his brother and his sisters, and live in a city he does not know. It is the last week of August, nineteen ninety-seven. The bags are packed. It is time to go.';
  N['leaving-out'] = 'That first night there was no sea outside the window and no family in the next room. There were other boys, and there was a public telephone. He would call home two or three times a week. He cried almost every day. And every day, he went to training.';
  N['sporting-in'] = 'In Lisbon they laughed when he spoke. His accent came from the islands, and so did his homesickness. He missed classes, he lost his temper, and he was punished for it. But late in the evening, when the building was quiet, somebody was in the gym. It was usually him.';
  N['sporting-out'] = 'At fifteen, doctors treated a heart that beat too fast. Within days he was running again. He had asked the club to let a friend stay. He had been fed by strangers at closing time. He had gone home once, and come back. He was nearly a man, and nearly ready.';
  N['debut-in'] = 'The summer of two thousand and two. Sporting are champions of Portugal, and their coach has invited a boy of seventeen to train with the first team. He is thin, he wears number twenty-eight, and he wants the ball all the time. In the stands, some people already know his name. The rest are about to learn it.';
  N['debut-out'] = 'It lasted one season. Thirty-one matches, five goals, and one night in August when a new stadium opened and Manchester United came to visit. Within a week everything had changed. Six years earlier he had flown to Lisbon in tears. Now there was another plane, and another country.';
})();
