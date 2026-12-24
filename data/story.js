//* Story text for the documentary. Sources: docs/SOURCES.md. Facts as of 23 December 2026. */
(function () {
  'use strict';
  window.G = window.G || {};

  G.story = {
    cutoff: '23 December 2026',

    chapters: [
      {
        id: 'madeira',
        title: 'The boy from the hill',
        place: 'Funchal, Madeira',
        years: '1985 to 1997',
        intro: [
          'Funchal is a steep city on a Portuguese island in the Atlantic. Cristiano Ronaldo was born here on 5 February 1985.',
          'He was the youngest of four children in a working family. Money was short.',
          'Walk the street, find the ball, and see how the story started.'
        ],
        memories: [
          { id: 'madeira-family', date: '5 February 1985', title: 'The youngest of four',
            text: 'Cristiano Ronaldo dos Santos Aveiro was born in Funchal. He had a brother, Hugo, and two sisters, Elma and Katia. His mother Dolores worked as a cook and cleaner. His father Dinis was a gardener for the local council. The family lived in the parish of Santo Antonio.' },
          { id: 'madeira-hardship', date: 'Late 1980s', title: 'A crowded home',
            text: 'The four children shared one room. Their father had come back from the war in Angola badly affected by it, and he drank heavily. Newspapers often add that Cristiano swept streets to help the family. They do not say where that story comes from, so treat it with care.' },
          { id: 'madeira-andorinha', date: '1992', title: 'First club: Andorinha',
            text: 'At about seven he joined Andorinha, a small local club. His father already helped there, looking after the kit in his spare time. It was his first organised football. He stayed for three years. His godfather later said that football always came before his school work.' },
          { id: 'madeira-nacional', date: '1995', title: 'A bigger club: Nacional',
            text: 'In 1995 he moved to Nacional, one of the biggest clubs on the island. His godfather, Fernao Barros Sousa, was the main person behind the move. He was ten years old, and he played in the Nacional youth teams for two years before a club from the mainland called.' },
          { id: 'madeira-leaving', date: '1997', title: 'Leaving at 12',
            text: 'Sporting, one of the biggest clubs in Portugal, invited him to Lisbon for a trial. In return, Sporting cancelled a debt that Nacional owed them, reported as about 22,500 euros. He was 12. He moved almost 1,000 kilometres from Madeira to live at the academy, without his parents.' }
        ],
        outro: 'The next stop is Lisbon, a city where he knew nobody.',
        stats: [
          { n: '4', label: 'children in the family, he was the youngest' },
          { n: '3', label: 'days on trial at Sporting' },
          { n: '12', label: 'years old when he left the island' }
        ]
      },

      {
        id: 'sporting',
        title: 'Homesick in Lisbon',
        place: 'Lisbon, Sporting CP',
        years: '1997 to 2003',
        intro: [
          'Sporting have one of the best known youth academies in Portugal. He arrived as a 12-year-old from the islands.',
          'The football came easily. Living away from home did not.',
          'In six years he went from the academy dormitory to the first team.'
        ],
        memories: [
          { id: 'sporting-homesick', date: '1997 to 1999', title: 'A long way from home',
            text: 'Other pupils laughed at his Madeiran accent. He was so unhappy that he went back to the island for a short time, and his godfather talked him into returning. He also struggled at school. He was expelled after throwing a chair at a teacher who, he said, had disrespected him.' },
          { id: 'sporting-heart', date: 'About 2000', title: 'A racing heart',
            text: 'Doctors found that his heart beat too fast, even when he was resting. The condition is called tachycardia, and it could have ended his career. At 15 he had a short procedure called an ablation to treat the cause. He left hospital a few hours later and was training again within days.' },
          { id: 'sporting-debut', date: '2002', title: 'First team at 17',
            text: 'He made his first-team debut on 14 August 2002, as a substitute against Inter Milan in Champions League qualifying. On 7 October he scored his first two league goals, in a 3-0 win over Moreirense. He was a thin, quick winger who liked to take defenders on.' },
          { id: 'sporting-friendly', date: '6 August 2003', title: 'The night United noticed',
            text: 'Sporting opened their new stadium with a friendly against Manchester United and won 3-1. Ronaldo was 18 and gave the United defence a very hard evening. United already knew about him, and their players praised him to Alex Ferguson afterwards. Six days later he was a Manchester United player.' }
        ],
        outro: 'He had played one season of senior football. Manchester United paid about 12 million pounds for him.',
        stats: [
          { n: '31', label: 'first-team games' },
          { n: '5', label: 'goals' },
          { n: '17', label: 'years old on his debut' }
        ]
      },

      {
        id: 'united',
        title: 'Number 7',
        place: 'Manchester, Manchester United',
        years: '2003 to 2009',
        intro: [
          'He was 18, spoke little English, and joined a club that expected to win every year.',
          'Alex Ferguson gave him the number 7 shirt and time to learn.',
          'Six seasons later he left with three league titles, a Champions League and a Ballon d\'Or.'
        ],
        memories: [
          { id: 'united-seven', date: 'August 2003', title: 'He asked for 28',
            text: 'Ronaldo asked for number 28, his number at Sporting. Ferguson gave him 7, worn before him by George Best, Eric Cantona and David Beckham. He came on as a substitute against Bolton on 16 August and the crowd at Old Trafford stood for him. United won 4-0.' },
          { id: 'united-facup', date: '22 May 2004', title: 'First trophy in England',
            text: 'In his first season he scored the opening goal of the FA Cup final, a header just before half-time against Millwall in Cardiff. United won 3-0. In the league he was still learning. Critics said he did too many stepovers and too often chose the wrong pass.' },
          { id: 'united-titles', date: '2007 to 2009', title: 'Three league titles in a row',
            text: 'United had not won the league since 2003. In 2006-07 Ronaldo scored 17 league goals and they took the title back. The players and the football writers both voted him best player in England. United then won the league again in 2008 and in 2009.' },
          { id: 'united-season', date: '2007-08', title: 'The 42-goal season',
            text: 'He was still mostly a winger, but he scored 42 goals in all competitions. Of those, 31 came in the Premier League. That won him the European Golden Shoe, given to the top league scorer in Europe. United finished the season as champions of England and of Europe.' },
          { id: 'united-moscow', date: '21 May 2008', title: 'Rain in Moscow',
            text: 'In the Champions League final he headed United in front, and Frank Lampard equalised for Chelsea. The match went to penalties. Petr Cech saved Ronaldo\'s kick. Then John Terry slipped and hit the post. Edwin van der Sar saved the last one, and United were European champions.' },
          { id: 'united-ballon', date: 'December 2008', title: 'The first Ballon d\'Or',
            text: 'At 23 he won the Ballon d\'Or, the award for the best player of the year. He was the first United player to win it since George Best in 1968. Lionel Messi came second. For the next nine years, one of those two would win it every time.' }
        ],
        outro: 'In June 2009 United accepted 80 million pounds from Real Madrid. At the time it was the highest fee ever paid for a player.',
        stats: [
          { n: '292', label: 'games in his first spell' },
          { n: '118', label: 'goals' },
          { n: '3', label: 'Premier League titles' },
          { n: '1', label: 'Champions League' }
        ]
      },

      {
        id: 'madrid',
        title: 'More goals than games',
        place: 'Madrid, Real Madrid',
        years: '2009 to 2018',
        intro: [
          'Real Madrid had not won the European Cup since 2002. They paid a world-record fee to change that.',
          'Barcelona had Pep Guardiola and Lionel Messi. The two clubs met again and again.',
          'Over nine seasons he scored 450 goals in 438 games.'
        ],
        memories: [
          { id: 'madrid-presentation', date: '6 July 2009', title: 'A full stadium for a hello',
            text: 'About 80,000 people came to the Bernabeu just to see him introduced. There was no match. He told them that playing for Real Madrid had been his childhood dream. His first shirt was number 9, because Raul had number 7. Raul left a year later and Ronaldo took the 7.' },
          { id: 'madrid-messi', date: '2009 to 2018', title: 'Two players, one league',
            text: 'For nine seasons Ronaldo and Messi played in the same league. Messi\'s Barcelona won it six times in that period and Ronaldo\'s Madrid twice. Madrid won the Champions League four times and Barcelona twice. Each pushed the scoring records up, and people still disagree about who was better.' },
          { id: 'madrid-cup', date: '20 April 2011', title: 'The header in Valencia',
            text: 'The Copa del Rey final against Barcelona was 0-0 after 90 minutes. In extra time Angel Di Maria crossed from the left and Ronaldo headed it in. It was the only goal. Madrid had not won the cup since 1993, and it was his first trophy with them.' },
          { id: 'madrid-decima', date: '24 May 2014', title: 'La Decima, the tenth',
            text: 'Madrid had waited 12 years for a tenth European Cup. In the Lisbon final Atletico led until Sergio Ramos equalised in the third minute of added time. Madrid won 4-1 after extra time, and Ronaldo scored the last goal from the spot. It was his 17th in that season\'s competition, a record.' },
          { id: 'madrid-three', date: '2016 to 2018', title: 'Three in a row',
            text: 'In Milan in 2016 he scored the winning penalty in the shoot-out against Atletico. In Cardiff in 2017 he scored twice as Madrid beat Juventus 4-1. In Kyiv in 2018 they beat Liverpool 3-1. No club had won three European Cups in a row since Bayern Munich in 1976.' },
          { id: 'madrid-overhead', date: '3 April 2018', title: 'The overhead kick',
            text: 'In a Champions League quarter-final in Turin he had already scored once. Then a cross came in slightly behind him. He jumped with his back to goal and hit it over his own head into the corner. Many Juventus supporters stood and applauded. Madrid won the match 3-0.' },
          { id: 'madrid-ballons', date: '2013 to 2017', title: 'Four more Ballons d\'Or',
            text: 'He won the Ballon d\'Or for 2013, 2014, 2016 and 2017. With the one from Manchester that made five, level with Messi at the time. Messi has since won three more and has eight. Nobody else has won more than three.' },
          { id: 'madrid-exit', date: '10 July 2018', title: 'Leaving Madrid',
            text: 'Straight after the Kyiv final he hinted that his time at Madrid was over. Six weeks later he was sold to Juventus for 100 million euros. He left as the club\'s record scorer, with 450 goals. In an open letter to supporters he said he had asked the club to let him go.' }
        ],
        outro: 'He was 33. Three months after the overhead kick in Turin, he moved to the club he had scored it against.',
        stats: [
          { n: '438', label: 'games' },
          { n: '450', label: 'goals, the club record' },
          { n: '4', label: 'Champions Leagues' },
          { n: '4', label: 'Ballons d\'Or' }
        ]
      },

      {
        id: 'juventus',
        title: 'A third country',
        place: 'Turin, Juventus',
        years: '2018 to 2021',
        intro: [
          'Juventus had won seven Italian titles in a row. They wanted the Champions League.',
          'They paid 100 million euros for a 33-year-old to help them win it.',
          'He scored in Italy as he had in England and Spain. The big prize did not come.'
        ],
        memories: [
          { id: 'juventus-transfer', date: '10 July 2018', title: '100 million euros at 33',
            text: 'It was the highest fee an Italian club had ever paid, and it went on a player most clubs would call old. Juventus had lost Champions League finals in 2015 and 2017, the second one to Ronaldo\'s Madrid. He signed for four years and was given number 7.' },
          { id: 'juventus-atletico', date: '12 March 2019', title: 'Three goals against Atletico',
            text: 'Juventus had lost the first leg 2-0 in Madrid. Going out in the last 16 looked likely. In Turin he scored two headers and then a late penalty. Juventus won 3-0 and went through 3-2 on aggregate. It was his eighth Champions League hat-trick.' },
          { id: 'juventus-titles', date: '2019 to 2021', title: 'Titles and top scorer',
            text: 'Juventus won the league in his first two seasons. In his third they finished fourth, but he was the league\'s top scorer with 29 goals. He had now finished top scorer in England, Spain and Italy. His last trophy there was the Italian Cup, in May 2021.' },
          { id: 'juventus-europe', date: '2019 to 2021', title: 'What did not work',
            text: 'Juventus bought him to win the Champions League, and they never got past the quarter-finals with him. Ajax knocked them out in 2019, Lyon in 2020 and Porto in 2021. The last two were in the round of 16. He scored in some of those ties, but the plan failed.' }
        ],
        outro: 'In August 2021 he asked to leave. An old club called.',
        stats: [
          { n: '134', label: 'games' },
          { n: '101', label: 'goals' },
          { n: '2', label: 'Serie A titles' },
          { n: '29', label: 'league goals in 2020-21, the most in Italy' }
        ]
      },

      {
        id: 'return',
        title: 'The second time at United',
        place: 'Manchester, Manchester United',
        years: '2021 to 2022',
        intro: [
          'Twelve years after he left, he went back to Old Trafford. He was 36.',
          'He scored often in the first season. The team finished sixth.',
          'It ended in the middle of a World Cup.'
        ],
        memories: [
          { id: 'return-newcastle', date: '11 September 2021', title: 'Two on his first day back',
            text: 'His second debut was at home to Newcastle. He scored from a rebound just before half-time, and again in the second half through the goalkeeper\'s legs. United won 4-1. It was his first United goal since May 2009, more than twelve years earlier.' },
          { id: 'return-spurs', date: '12 March 2022', title: 'A hat-trick at 37',
            text: 'Tottenham equalised twice at Old Trafford, and each time he put United back in front. He scored from long range, from close in and with a late header. United won 3-2. He finished the season with 24 goals in all competitions, but United came sixth and won nothing.' },
          { id: 'return-bench', date: '2022', title: 'Losing his place',
            text: 'He asked to leave in the summer of 2022 and missed most of pre-season. New manager Erik ten Hag often left him on the bench. On 19 October, against Tottenham, he refused to come on and walked down the tunnel before the end. The club left him out of the next match.' },
          { id: 'return-exit', date: 'November 2022', title: 'The interview and the exit',
            text: 'In a television interview with Piers Morgan he said he felt betrayed by the club and had no respect for Ten Hag. United began looking at legal steps. On 22 November, two days before Portugal\'s first World Cup match, both sides ended the contract by agreement.' }
        ],
        outro: 'He was 37 and had no club. But all through these years there was one more team, and that story began in 2003.',
        stats: [
          { n: '54', label: 'games in his second spell' },
          { n: '27', label: 'goals' },
          { n: '0', label: 'trophies' }
        ]
      },

      {
        id: 'portugal',
        title: 'The red shirt',
        place: 'Portugal',
        years: '2003 to 2026',
        intro: [
          'When he first played for Portugal, the men\'s team had never won a major trophy.',
          'He played for them for 23 years, through six European Championships and six World Cups.',
          'They won three trophies in that time. The World Cup was not one of them.'
        ],
        memories: [
          { id: 'portugal-2004', date: '2003 and 2004', title: 'Debut, and a final at home',
            text: 'He first played for Portugal at 18, against Kazakhstan on 20 August 2003. The next summer Portugal hosted the European Championship. He scored against Greece in the first match and against the Netherlands in the semi-final. Greece won the final 1-0 in Lisbon. He was 19 and cried on the pitch.' },
          { id: 'portugal-2006', date: 'July 2006', title: 'A World Cup semi-final',
            text: 'In Germany he scored the winning penalty in the quarter-final shoot-out against England, after his club team-mate Wayne Rooney was sent off. France beat Portugal 1-0 in the semi-final with a Zinedine Zidane penalty. Portugal finished fourth. He never got that far in a World Cup again.' },
          { id: 'portugal-2016', date: '10 July 2016', title: 'Champions of Europe',
            text: 'Portugal met France in the Euro 2016 final near Paris. He was hurt early in a tackle and carried off in the 25th minute. He came back to the touchline and shouted instructions. Eder scored in extra time, and Portugal won 1-0. It was their first major trophy.' },
          { id: 'portugal-2018', date: '15 June 2018', title: 'Three against Spain',
            text: 'In Portugal\'s first match of the 2018 World Cup, in Sochi, he scored a penalty and then a shot that David de Gea let slip. Spain still led 3-2 near the end. In the 88th minute he curled a free kick into the top corner. The match finished 3-3.' },
          { id: 'portugal-2019', date: 'June 2019', title: 'The first Nations League',
            text: 'Portugal hosted the finals of a new European competition, the Nations League. He scored all three goals in a 3-1 semi-final win over Switzerland. In the final in Porto, Goncalo Guedes scored and Portugal beat the Netherlands 1-0. It was their second trophy in three years.' },
          { id: 'portugal-record', date: '1 September 2021', title: 'The world record',
            text: 'The men\'s record for international goals was 109, held by Ali Daei of Iran. Against Ireland in the Algarve, Ronaldo had an early penalty saved and Portugal were losing 1-0. He headed in the equaliser in the 89th minute and the winner in added time. That made 111.' },
          { id: 'portugal-2025', date: '8 June 2025', title: 'A trophy at 40',
            text: 'Portugal reached the Nations League final again, in Munich. He had scored the winner against Germany in the semi-final. In the final he made it 2-2 against Spain, then went off injured before the end. Portugal won the shoot-out 5-3 and he watched it from the bench.' },
          { id: 'portugal-2026', date: '2026', title: 'The last World Cup and the goodbye',
            text: 'In June he became the first player to score at six World Cups. Spain knocked Portugal out 1-0 on 6 July. In September he left the squad after a dispute with coach Jorge Jesus. He apologised, but the federation suspended him for 30 days. On 5 November he retired from international football.' }
        ],
        outro: 'He stopped playing for Portugal, but not for his club. That story starts in Riyadh, just after he left Manchester.',
        stats: [
          { n: '234', label: 'caps, a men\'s record' },
          { n: '146', label: 'goals, a men\'s record' },
          { n: '3', label: 'trophies: Euro 2016, Nations League 2019 and 2025' },
          { n: '6', label: 'World Cups with a goal' }
        ]
      },

      {
        id: 'nassr',
        title: 'Still counting',
        place: 'Riyadh, Al Nassr',
        years: '2023 to today',
        intro: [
          'At the end of 2022 he signed for Al Nassr in Saudi Arabia. Many people thought it was the end.',
          'Four years later he is 41 and still playing.',
          'He has 991 career goals by the most common count.'
        ],
        memories: [
          { id: 'nassr-signing', date: '30 December 2022', title: 'A surprise move, and who followed',
            text: 'Al Nassr announced him on 30 December 2022. His pay was reported as the highest in football. In the summer of 2023 Karim Benzema, Neymar, Sadio Mane and N\'Golo Kante also joined Saudi clubs, with state money behind the biggest teams. Critics said the country was using sport to improve its image.' },
          { id: 'nassr-arabcup', date: '12 August 2023', title: 'The Arab Club Champions Cup',
            text: 'Al Nassr were losing the final to Al Hilal and had a man sent off. He scored twice and they won 2-1 after extra time. The cup is run by the Arab football union, not by FIFA or the Asian confederation. Reports disagree on whether FIFA counts it as official.' },
          { id: 'nassr-35', date: '27 May 2024', title: '35 league goals',
            text: 'On the last day of the season he scored twice against Al Ittihad. That took him to 35 league goals, one more than the old Saudi record of Abderrazak Hamdallah. He was 39. Al Nassr still finished second, a long way behind Al Hilal, who did not lose a match.' },
          { id: 'nassr-protest', date: 'February 2026', title: 'The games he sat out',
            text: 'Early in February 2026 he reportedly refused to play, although he was fit. Reports said it was a protest against the state fund that controls the club, over how it handled transfers. He came back on 14 February and scored in a 2-0 win at Al Fateh.' },
          { id: 'nassr-title', date: '21 May 2026', title: 'Champions of Saudi Arabia',
            text: 'Al Nassr had finished second twice and third once since he joined, and had lost several cup finals. On 21 May 2026 he scored twice as they beat Damac 4-1 and won the league. It gave him a league title in a fourth country, after England, Spain and Italy.' },
          { id: 'nassr-thousand', date: '16 December 2026', title: 'Nine to go',
            text: 'Two goals against Al Fayha took him to 991 in official matches for clubs and country. One Al Nassr goal is disputed, so some counts say 990. He has said he wants to reach 1,000. As of 23 December 2026 he has not, and he is still under contract.' }
        ],
        outro: 'The count is not finished. The next room holds what he has won so far.',
        stats: [
          { n: '144', label: 'Al Nassr goals, by the most common count' },
          { n: '991', label: 'career goals, or 990 in some counts' },
          { n: '35', label: 'league goals in 2023-24, a Saudi record then' },
          { n: '41', label: 'years old' }
        ]
      }
    ],

    museum: {
      achievements: [
        { id: 'champions-league', kind: 'club', title: 'Champions League, five times', years: '2008, 2014, 2016, 2017, 2018',
          text: 'One with Manchester United and four with Real Madrid. He scored in the finals of 2008, 2014 and 2017.' },
        { id: 'premier-league', kind: 'club', title: 'Premier League, three times', years: '2007, 2008, 2009',
          text: 'Three in a row with Manchester United. He was the league\'s top scorer in 2007-08 with 31 goals.' },
        { id: 'fa-cup', kind: 'club', title: 'FA Cup & League Cups', years: '2004, 2006, 2009',
          text: 'Scored the opener in the 2004 FA Cup final and won two League Cups and a Community Shield with Manchester United.' },
        { id: 'la-liga', kind: 'club', title: 'La Liga, twice', years: '2012, 2017',
          text: 'Two Spanish titles in nine seasons with Real Madrid. He was the league\'s top scorer three times.' },
        { id: 'copa-del-rey', kind: 'club', title: 'Copa del Rey & Supercopa', years: '2011, 2012, 2014, 2017',
          text: 'Two Copa del Rey trophies, including his extra-time header against Barcelona in 2011, plus two Spanish Super Cups.' },
        { id: 'serie-a', kind: 'club', title: 'Serie A, twice', years: '2019, 2020',
          text: 'Italian champion in his first two seasons at Juventus.' },
        { id: 'coppa-italia', kind: 'club', title: 'Coppa Italia & Supercoppa', years: '2018, 2020, 2021',
          text: 'Won the Coppa Italia in 2021 and two Supercoppa Italiana titles with Juventus.' },
        { id: 'saudi-league', kind: 'club', title: 'Saudi Pro League', years: '2026',
          text: 'His first league title with Al Nassr, won on 21 May 2026 at the age of 41.' },
        { id: 'arab-cup', kind: 'club', title: 'Arab Club Champions Cup', years: '2023',
          text: 'Scored twice in the 2023 final as Al Nassr beat Al Hilal 2-1 after extra time.' },
        { id: 'club-world-cup', kind: 'club', title: 'Club World Cup, four times', years: '2008, 2014, 2016, 2017',
          text: 'One with Manchester United and three with Real Madrid. He scored three goals in the 2016 final.' },
        { id: 'uefa-super-cup', kind: 'club', title: 'UEFA Super Cup, twice', years: '2014, 2017',
          text: 'Won twice with Real Madrid, scoring both goals in the 2014 final against Sevilla.' },
        { id: 'supertaca', kind: 'club', title: 'Supertaça Cândido de Oliveira', years: '2002',
          text: 'His first senior club medal, won with Sporting CP in August 2002.' },
        { id: 'euro-2016', kind: 'country', title: 'European Championship', years: '2016',
          text: 'Portugal\'s first major men\'s trophy. He went off injured in the final and they beat France 1-0.' },
        { id: 'nations-league', kind: 'country', title: 'Nations League, twice', years: '2019, 2025',
          text: 'A semi-final hat-trick in 2019. A goal in the final in 2025, when he was 40.' },
        { id: 'euro-medals', kind: 'country', title: 'European Championship Medals', years: '2004 (Silver), 2016 (Gold)',
          text: 'Runner-up medal on home soil at Euro 2004 and winner\'s gold medal in Paris in 2016, plus 2016 Silver Boot.' },
        { id: 'ballon-dor', kind: 'individual', title: 'Ballon d\'Or, five times', years: '2008, 2013, 2014, 2016, 2017',
          text: 'The yearly award for the best player in the world. Only Lionel Messi has won more, with eight.' },
        { id: 'golden-shoe', kind: 'individual', title: 'European Golden Shoe, four times', years: '2008, 2011, 2014, 2015',
          text: 'Given to the top league scorer in Europe. He shared the 2014 award with Luis Suarez.' },
        { id: 'fifa-best', kind: 'individual', title: 'FIFA World Player & The Best', years: '2008, 2016, 2017',
          text: 'Named FIFA World Player of the Year in 2008 and winner of The Best FIFA Men\'s Player in 2016 and 2017.' },
        { id: 'puskas', kind: 'individual', title: 'FIFA Puskás Award', years: '2009',
          text: 'Inaugural winner for his 40-yard Champions League strike against Porto in April 2009.' },
        { id: 'cl-goals', kind: 'record', title: '140 Champions League goals', years: '2003 to 2022',
          text: 'The most by any player, in 183 games. Qualifying matches are not included.' },
        { id: 'international-goals', kind: 'record', title: '146 goals for Portugal', years: '2003 to 2026',
          text: 'The most by any man for a national team. He passed Ali Daei\'s 109 in September 2021.' },
        { id: 'international-caps', kind: 'record', title: '234 matches for Portugal', years: '2003 to 2026',
          text: 'The most by any man for a national team.' },
        { id: 'six-world-cups', kind: 'record', title: 'Goals at six World Cups', years: '2006 to 2026',
          text: 'He scored in 2006, 2010, 2014, 2018, 2022 and 2026. He was the first player to do it.' },
        { id: 'madrid-goals', kind: 'record', title: '450 goals for Real Madrid', years: '2009 to 2018',
          text: 'The club record, in 438 games.' },
        { id: 'united-shirt', kind: 'record', title: 'Manchester United No. 7', years: '2003 to 2009, 2021 to 2022',
          text: '145 goals across two spells at Old Trafford in the iconic number 7 shirt.' },
        { id: 'sporting-shirt', kind: 'record', title: 'Sporting CP No. 28', years: '2002 to 2003',
          text: 'Where the senior career began: 31 games and 5 goals before moving to England.' }
      ],
      comparison: {
        note: 'These four played in different times, leagues and positions. The table shows what can be counted. It does not say who was best.',
        players: ['Cristiano Ronaldo', 'Lionel Messi', 'Pele', 'Diego Maradona'],
        rows: [
          { label: 'Official goals, club and country', values: ['991', '937', 'about 760 to 780', 'about 345'],
            note: 'Ronaldo, Messi: IFFHS count to 16 December 2026. Friendlies are left out. IFFHS gives Pele 762 and RSSSF gives 778. Guinness lists 1,279 for Pele, which includes exhibition games. Counts for Maradona run from 344 to 346.' },
          { label: 'Goals for country (men\'s senior team)', values: ['146', '126', '77', '34'],
            note: 'Portugal, Argentina, Brazil, Argentina.' },
          { label: 'Matches for country', values: ['234', '208', '92', '91'],
            note: 'All four have finished playing for their countries.' },
          { label: 'World Cups won', values: ['0', '1', '3', '1'],
            note: 'Messi 2022. Pele 1958, 1962 and 1970. Maradona 1986. Ronaldo\'s best finish was fourth, in 2006.' },
          { label: 'European Cup or Champions League', values: ['5', '4', '0', '0'],
            note: 'Pele never played for a European club. Maradona won the UEFA Cup with Napoli in 1989, which is a different competition.' },
          { label: 'Copa Libertadores', values: ['0', '0', '2', '0'],
            note: 'The South American club championship. Ronaldo and Messi never played in it. Pele won it with Santos in 1962 and 1963.' },
          { label: 'Continental titles with country', values: ['1', '2', '0', '0'],
            note: 'European Championship for Ronaldo (2016). Copa America for Messi (2021 and 2024). Ronaldo\'s two Nations League titles are not counted here.' },
          { label: 'Ballons d\'Or', values: ['5', '8', 'Not eligible', 'Not eligible'],
            note: 'Until 1995 only European players could win it. In 2016 France Football looked back and said Pele would have won seven and Maradona two. The official list did not change.' }
        ],
        cutoffNote: 'Goal totals are to 16 December 2026. Ronaldo and Messi are still playing for their clubs, so their totals can change. FIFA does not keep an official list of career goals, and one of Ronaldo\'s goals is disputed.'
      }
    },

    finale: {
      montage: [
        { chapterId: 'madeira', line: 'A steep street in Funchal' },
        { chapterId: 'sporting', line: 'Alone in Lisbon at 12' },
        { chapterId: 'united', line: 'Number 7 in Manchester' },
        { chapterId: 'madrid', line: '450 goals in Madrid' },
        { chapterId: 'juventus', line: 'A title in a third country' },
        { chapterId: 'return', line: 'A return that did not last' },
        { chapterId: 'portugal', line: 'Champions of Europe in 2016' },
        { chapterId: 'nassr', line: '991 goals, and still playing' }
      ]
    }
  };
})();
