/* Life story, part 2: August 2003 to 23 December 2026. Written by the "career" historian.
   Sources and confidence: context/research/career.md. Schema: docs/CONTRACT.md, "Story data".
   Memory ids here ADD to those in data/story.js. Legal allegations are left out on purpose, see the research file. */
(function () {
  'use strict';
  window.G = window.G || {};
  var L = G.life = G.life || { chapters: {}, timeline: [], people: [], narration: {} };

  /* source links used many times */
  var W = 'https://en.wikipedia.org/wiki/Cristiano_Ronaldo';
  var WC = 'https://en.wikipedia.org/wiki/Career_of_Cristiano_Ronaldo';
  var WA = 'https://en.wikipedia.org/wiki/List_of_career_achievements_by_Cristiano_Ronaldo';
  var REDS = 'https://africa.espn.com/football/story/_/id/46962434/all-cristiano-ronaldo-14-red-cards-portugal-man-united-real-madrid-more';
  var SKY_RET = 'https://www.skysports.com/football/news/13593800/cristiano-ronaldo-retires-from-international-football-after-glittering-portugal-career-that-spanned-23-years';
  var ESPN_RET = 'https://www.espn.com/soccer/story/_/id/49266866/cristiano-ronaldo-retires-international-football';
  var SKY_990 = 'https://www.skysports.com/football/news/13624564/cristiano-ronaldo-al-nassr-forward-reaches-990-career-goals-with-saudi-pro-league-double-or-is-it-991';
  var N2526 = 'https://en.wikipedia.org/wiki/2025%E2%80%9326_Al-Nassr_FC_season';
  var N2627 = 'https://en.wikipedia.org/wiki/2026%E2%80%9327_Al-Nassr_FC_season';

  /* ---------------------------------------------------------------- chapters */

  L.chapters.united = {
    id: 'united', title: 'Number 7', place: 'Manchester, Manchester United', years: '2003 to 2009',
    intro: [
      'He is 18, thin and quick, and new to England.',
      'The defenders kick him. The crowd wants an end to the tricks.',
      'In six seasons he learns how to win.'
    ],
    outro: [
      'He leaves with nine trophies and one Ballon d\'Or.',
      'Madrid has wanted him for years. Now it can have him.'
    ],
    memories: [
      { id: 'united-bus', date: '6 August 2003', title: 'Sign him',
        text: 'Sporting had just beaten United 3-1 in Lisbon in a friendly. The visiting players could talk about only one opponent. Alex Ferguson said they spoke of him constantly in the dressing room, and on the flight home they urged him to sign the boy. Six days later the transfer was done.',
        src: ['https://www.uefa.com/uefachampionsleague/news/newsid=89746.html', 'https://www.skysports.com/football/news/11096/10649287/the-game-that-made-ronaldo'] },
      { id: 'united-rough', date: '2003 to 2006', title: 'No free kicks in training',
        text: 'Ronaldo went down easily in his first seasons, and opponents knew it. Former coach Tony Coton says staff were told to ignore fouls on him in practice matches. Team-mate Darren Fletcher remembers the same rule in 2004. Tired of being kicked, Ronaldo began to pass sooner and move more.',
        src: ['https://africa.espn.com/football/story/_/id/37531925/alex-ferguson-let-cristiano-ronaldo-get-kicked-roy-keane-man-united', 'https://www.fourfourtwo.com/us/news/walter-smith-cristiano-ronaldo-man-utd-training-fouls-no-free-kicks'] },
      { id: 'united-boos', date: 'Summer 2006', title: 'Booed all over England',
        text: 'After the World Cup, many England fans blamed him for the red card of his team-mate Wayne Rooney. For a while it looked as if he might leave Manchester. He stayed, and away crowds booed him. Rooney says they spoke in the tunnel after that match and had no issue at all.',
        src: ['https://www.fourfourtwo.com/features/year-zero-making-cristiano-ronaldo-manchester-united-200607', 'https://www.goal.com/en/news/how-ferguson-dealt-with-ronaldo-rooney-wink-man-utd/1gu98vtc19l4v1rrebcfgd0gjq', WC, 'https://www.khaleejtimes.com/sport/football/ronaldo-wink-was-nothing-i-was-wrong-rooney-on-2006-wc-saga'] },
      { id: 'united-forty', date: 'Autumn 2007', title: 'Thirty? Why not forty?',
        text: 'A red card at Portsmouth kept him out for three matches. Coach Rene Meulensteen used the time for lessons in front of goal. He says Ronaldo aimed for 30 goals and he answered that it should be 40. Fewer beautiful goals, more goals. Ronaldo finished that season with 42.',
        src: ['https://www.joe.co.uk/sport/former-coach-reveals-how-he-turned-cristiano-ronaldo-into-a-forward-who-gets-40-goals-a-season-138773', 'https://www.goal.com/en/news/former-man-utd-coach-meulensteen-reveals-how-he-helped-take/chko94j755sr1n17wrtn9o2mj'] },
      { id: 'united-tempers', date: '2006 to 2008', title: 'The other side of him',
        text: 'He could lose his head. He was sent off in the Manchester derby in January 2006 for kicking Andy Cole. In 2007 he was sent off for putting his head to a Portsmouth player and missed three matches. UEFA also banned him for one match for a rude gesture at Benfica fans.',
        src: [REDS, WC] },
      { id: 'united-record', date: '19 March 2008', title: 'Past George Best',
        text: 'He wore the captain\'s armband for United for the first time, at home to Bolton, and scored both goals in a 2-0 win. They took him to 33 for the season. George Best had scored 32 in 1967-68. Two months earlier he had scored his first hat-trick for the club, against Newcastle.',
        src: [WC] },
      { id: 'united-porto', date: '15 April 2009', title: 'From forty yards',
        text: 'United had drawn 2-2 with Porto at home and needed a goal in Portugal. After six minutes he hit the ball from about 40 yards and it flew in. United won 1-0 and went through. At the end of the year it won the first Puskas Award, the FIFA prize for the best goal.',
        src: ['https://en.wikipedia.org/wiki/FIFA_Pusk%C3%A1s_Award', WC] },
      { id: 'united-rome', date: '27 May 2009', title: 'The last game in red',
        text: 'United reached a second Champions League final in a row, in Rome. Barcelona won 2-0 and Lionel Messi headed the second goal. It was Ronaldo\'s last match of that first spell. On 11 June United accepted a world-record offer of 80 million pounds from Real Madrid.',
        src: ['https://en.wikipedia.org/wiki/2009_UEFA_Champions_League_final', W, 'https://www.fourfourtwo.com/news/on-this-day-in-2009-man-utd-accept-world-record-pound80m-bid-for-cristiano-ronaldo-1657443631000'] }
    ]
  };

  L.chapters.madrid = {
    id: 'madrid', title: 'More goals than games', place: 'Madrid, Real Madrid', years: '2009 to 2018',
    intro: [
      'The most expensive player in the world walks out in white.',
      'Across the country, Barcelona has Messi.',
      'For nine years, neither man lets the other rest.'
    ],
    outro: [
      'Nine seasons, 450 goals, four Champions Leagues.',
      'He asks to go, and Turin is waiting.'
    ],
    memories: [
      { id: 'madrid-first', date: '2009-10', title: 'Goals, but no trophy',
        text: 'He scored in each of his first four league games, starting with a penalty against Deportivo. Then an ankle injury kept him out for about seven weeks. He ended the season with 33 goals. Madrid collected 96 points, a club record at the time, and still finished behind Barcelona.',
        src: [WC] },
      { id: 'madrid-forty', date: '2010-11', title: 'Forty, or forty-one',
        text: 'He took the number 7 shirt and became the first player to score 40 goals in a Spanish league season. The newspaper Marca counted 41. It gave him a free kick that went in off his team-mate Pepe. The prize for top scorer was his either way, and so was the Golden Shoe.',
        src: [WC, W] },
      { id: 'madrid-calma', date: '21 April 2012', title: 'Calm down, I am here',
        text: 'Madrid went to Barcelona four points ahead with a few games left. At 1-1 Mesut Ozil sent him through, and he went round the goalkeeper and scored. With one hand he signalled to the crowd to stay calm. Madrid won 2-1 and took the league with 100 points, a record.',
        src: ['https://citizen.co.za/sport/soccer/world-soccer/on-this-day-in-laliga-history-21-april', 'https://uefa.com/news-media/news/01fc-0e7de7befdfa-6269572b25f9-1000--clasico-win-fuels-ronaldo-s-hunger-for-more', WC] },
      { id: 'madrid-oldtrafford', date: '5 March 2013', title: 'He did not celebrate',
        text: 'The Champions League draw sent him back to Old Trafford for the first time. The home fans gave him a warm welcome. United had a man sent off, and he scored the goal that put them out, 3-2 over the two matches. He did not celebrate it.',
        src: [WC, 'https://www.skysports.com/football/news/11096/11529684/manchester-united-vs-juventus-when-cristiano-ronaldo-first-returned-to-old-trafford'] },
      { id: 'madrid-siu', date: '7 August 2013', title: 'Where the jump came from',
        text: 'He scored against Chelsea in a summer tournament in Miami, ran, jumped, turned in the air and landed with his arms wide. He shouted "Si", which means yes. He later said he did not know why he did it and that it felt natural. It became his signature.',
        src: [W, 'https://www.premierleague.com/en/news/4677663/explained-cristiano-ronaldos-siuuu-celebration', 'https://www.goal.com/en/news/ronaldo-explains-origin-of-iconic-celebration-which-has/w5kj13svr9i81qvf2jqkz49nm'] },
      { id: 'madrid-knee', date: 'May 2014', title: 'Playing hurt in Lisbon',
        text: 'Knee and thigh trouble kept him out of the Spanish cup final that spring. He played in the Champions League final in Lisbon against medical advice. He later said: "In your life you do not win without sacrifices". Madrid won, but he paid for it at the World Cup a month later.',
        src: [WC] },
      { id: 'madrid-wolfsburg', date: '12 April 2016', title: 'Three to turn it round',
        text: 'Madrid had lost 2-0 in Germany and looked close to going out in the quarter-finals. At home to Wolfsburg he scored twice in two minutes early on. With 13 minutes left he curled in a free kick for his third. Madrid won 3-0 and went on to win the cup.',
        src: ['https://www.skysports.com/football/news/11835/10240838/real-madrid-3-0-wolfsburg-cristiano-ronaldo-hits-hat-trick-as-real-reach-semi-finals', 'https://thescore.com/liga/news/1006074'] },
      { id: 'madrid-push', date: '13 August 2017', title: 'A hand on the referee',
        text: 'He came on in the Super Cup at Barcelona, scored, and was booked for his celebration. Minutes later he was booked again for diving and sent off. He pushed the referee in the back and was banned for five matches. It was one of six red cards in his Madrid years.',
        src: ['https://www.irishtimes.com/sport/soccer/cristiano-ronaldo-handed-five-match-ban-for-referee-push-1.3186264', REDS] }
    ]
  };

  L.chapters.juventus = {
    id: 'juventus', title: 'A third country', place: 'Turin, Juventus', years: '2018 to 2021',
    intro: [
      'He is 33. Many players of that age are slowing down.',
      'Turin gives him a new league, a new language and an old aim.',
      'The Champions League is the reason he is here.'
    ],
    outro: [
      'Two league titles and 101 goals. The cup they wanted did not come.',
      'In August 2021 he goes, and Manchester opens the door.'
    ],
    memories: [
      { id: 'juventus-valencia', date: '19 September 2018', title: 'Off after 29 minutes',
        text: 'He went three matches without a goal in Italy, then scored two against Sassuolo. Three days later came his first Champions League match for Juventus, in Valencia. He was sent off in the 29th minute after a clash with a defender, and he left the pitch in tears. Juventus still won 2-0.',
        src: [WC, REDS] },
      { id: 'juventus-header', date: '18 December 2019', title: 'Higher than the crossbar',
        text: 'Against Sampdoria a high cross came in from Alex Sandro. He jumped before the defender did and seemed to hang in the air. His head met the ball at a reported 2.56 metres, above the height of the crossbar. The header won the match 2-1. He was 34.',
        src: ['https://www.espn.com/soccer/report/_/gameId/554419', WC] },
      { id: 'juventus-lockdown', date: 'Spring 2020', title: 'Football stops',
        text: 'His mother had a stroke in March 2020 and he flew home to Madeira to be near her. Days later the pandemic stopped football in Italy, and he stayed on the island with his family until May. When the league came back he kept scoring, and Juventus won the title again.',
        src: ['https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke', WC, 'https://www.thejakartapost.com/news/2020/05/05/ronaldo-returns-to-turin-after-coronavirus-lockdown'] },
      { id: 'juventus-campnou', date: '8 December 2020', title: 'Two penalties against Messi',
        text: 'Because of the pandemic there were no fans at the Camp Nou. He scored two penalties and Juventus beat Barcelona 3-0 to finish top of their group. Messi played the whole match and did not score. It was the last time the two met in an official match.',
        src: ['https://en.wikipedia.org/wiki/Messi%E2%80%93Ronaldo_rivalry'] },
      { id: 'juventus-hundred', date: '12 May 2021', title: 'A hundred in three countries',
        text: 'A goal against Sassuolo was his 100th for Juventus, in his 131st game. Nobody had reached it faster for the club. He had now scored 100 for clubs in England, Spain and Italy. Juventus finished fourth in the league that year and won the Italian Cup a week later.',
        src: [WC] },
      { id: 'juventus-bench', date: 'August 2021', title: 'On the bench in Udine',
        text: 'The new season began at Udinese and he was a substitute. He headed in a late goal, but a video check ruled it out for offside. Five days later coach Massimiliano Allegri said Ronaldo had told him he no longer planned to play for Juventus. That day United announced a deal.',
        src: [WC, 'https://juventus.com/en/news/articles/allegri-s-press-conference-recapped'] }
    ]
  };

  L.chapters.return = {
    id: 'return', title: 'The second time at United', place: 'Manchester, Manchester United', years: '2021 to 2022',
    intro: [
      'The song is the same. The team is not.',
      'He comes back at 36 to a club that is still looking for itself.',
      'Fifteen months later he is gone.'
    ],
    outro: [
      'There were 27 goals and no trophies, and a bitter end.',
      'Both sides said things they could not take back.'
    ],
    memories: [
      { id: 'return-announce', date: '27 August 2021', title: 'The number 7 again',
        text: 'In August 2021 a new club was found within days. United announced a deal, and the first fee was about 13 million pounds. Edinson Cavani gave up the number 7 shirt and moved to 21 so that Ronaldo could have it back. The first day of shirt sales was reported as a record.',
        src: [WC] },
      { id: 'return-late', date: 'Autumn 2021', title: 'Late, and late again',
        text: 'United were poor that autumn, but he kept saving them in Europe. He beat Villarreal in added time on the night he set a new record for Champions League games. In October he headed the winner against Atalanta, and in Italy he scored twice, the second in added time.',
        src: [WC, 'https://www.rte.ie/sport/soccer/2021/1102/1257465-ronaldo-saves-man-utd-once-again-with-late-equaliser'] },
      { id: 'return-800', date: '2 December 2021', title: 'Eight hundred',
        text: 'Two goals against Arsenal took him past 800 for clubs and country. United had sacked manager Ole Gunnar Solskjaer eleven days before, and Ralf Rangnick was about to begin. After the new year he went two months without a goal, as long as any dry spell since 2010.',
        src: [WC] },
      { id: 'return-phone', date: '9 April 2022', title: 'The broken phone',
        text: 'Walking off after a defeat at Everton, he knocked a phone out of the hand of a 14-year-old fan. He apologised in public. The police gave him a caution. Months later the Football Association banned him for two matches and fined him 50,000 pounds.',
        src: ['https://www.skysports.com/football/news/11095/12675286/ronaldo-cautioned-by-police-for-appearing-to-slap-boys-phone-out-of-his-hand', 'https://uk.sports.yahoo.com/news/cristiano-ronaldo-banned-fined-fa-134206148.html'] },
      { id: 'return-hundred', date: 'April 2022', title: 'A hundred in the league',
        text: 'He scored three against Norwich on 16 April. It was a very hard month for him and his family, told in another chapter. A week later, at Arsenal, he scored his 100th Premier League goal and pointed to the sky. At the end of the season he was voted the club\'s player of the year.',
        src: [WC, 'https://www.si.com/soccer/2022/04/23/cristiano-ronaldo-manchester-united-arsenal-100-premier-league-goals-death-newborn-son'] },
      { id: 'return-700', date: '9 October 2022', title: 'Seven hundred for clubs',
        text: 'He started on the bench again, at Everton. He came on in the first half when Anthony Martial was hurt, and he scored the winner in a 2-1 victory. It was his 700th goal in club football. Ten days later he refused to come on against Tottenham.',
        src: [WC, 'https://www.skysports.com/football/news/11667/12726200/ten-hag-ronaldo-refused-to-come-on-vs-spurs-i-have-to-set-standards', 'https://www.skysports.com/football/news/11095/12713697/everton-1-2-man-utd-cristiano-ronaldo-scores-700th-club-goal-after-coming-off-bench-to-help-take-his-team-fifth'] }
    ]
  };

  L.chapters.portugal = {
    id: 'portugal', title: 'The red shirt', place: 'Portugal', years: '2003 to 2026',
    intro: [
      'Clubs change. This shirt stays the same for 23 years.',
      'He wears it as a boy, as a captain and as a man of 41.',
      'Nobody has worn one more often for a men\'s national team.'
    ],
    outro: [
      'He hands back the number 7 on 5 November 2026.',
      'The country he leaves has three trophies. When he came it had none.'
    ],
    memories: [
      { id: 'portugal-captain', date: '6 February 2007', title: 'Captain at 22',
        text: 'One day after his 22nd birthday he led Portugal out against Brazil in London. The president of the federation, Carlos Silva, had died two days before. He had asked for Ronaldo to be captain. Portugal won 2-0. The job became his for good in 2008.',
        src: [WC, 'https://www.espn.com/soccer/report/_/gameId/212459'] },
      { id: 'portugal-sweden', date: '19 November 2013', title: 'Three in Stockholm',
        text: 'Portugal and Sweden played for one place at the World Cup. Ronaldo had scored the only goal in Lisbon. In Stockholm he scored first, then Zlatan Ibrahimovic scored twice in four minutes. Ronaldo replied with two more in two minutes. Portugal won 3-2. He had scored all four of their goals.',
        src: ['https://www.uefa.com/european-qualifiers/news/newsid=2024659.html', 'https://www.aljazeera.com/amp/sports/2013/11/20/ronaldo-hits-three-to-knock-out-sweden'] },
      { id: 'portugal-brazil', date: 'June 2014', title: 'A World Cup on one good knee',
        text: 'He went to Brazil with a painful knee and played every minute of the group. Germany won the first match 4-0. He crossed for a last-second equaliser against the United States and scored the winner against Ghana. It was not enough, and Portugal went home after three matches.',
        src: [WC] },
      { id: 'portugal-eder', date: '10 July 2016', title: 'What he told Eder',
        text: 'Ronaldo was off injured and the Euro 2016 final had gone to extra time. The striker Eder had come on as a substitute. Eder said that Ronaldo told him he would score the winner. In the 109th minute he shot low from about 25 metres, and Portugal were champions of Europe.',
        src: ['https://www.uefa.com/uefaeuro/history/news/0253-0d81c3763c88-e741506b5589-1000--portugal-spoil-france-s-party-with-extra-time-win', 'https://www.espn.com/soccer/story/37451959/'] },
      { id: 'portugal-qatar', date: 'December 2022', title: 'On the bench in Qatar',
        text: 'He had scored against Ghana, the first man to score at five World Cups. Then coach Fernando Santos left him out against Switzerland. His replacement, Goncalo Ramos, scored three and Portugal won 6-1. Four days later Morocco beat them 1-0. Ronaldo came on, could not change it, and walked off in tears.',
        src: ['https://www.npr.org/2022/12/06/1141034864/world-cup-portugal-switzerland-quarterfinals', WC, 'https://africa.espn.com/football/story/_/id/37634754/cristiano-ronaldo-leaves-potentially-last-world-cup-tears-portugal-exit'] },
      { id: 'portugal-slovenia', date: '1 July 2024', title: 'Missed, wept, scored',
        text: 'In extra time against Slovenia at the European Championship his penalty was saved by Jan Oblak. He broke down in front of his team-mates. In the shoot-out he went first, scored, and held up his hands to say sorry to the fans. Goalkeeper Diogo Costa saved all three Slovenian kicks.',
        src: ['https://global.espn.com/football/story/_/id/40476624/euro-2024-cristiano-ronaldo-tears-missed-penalty-portugal', 'https://abcnews.go.com/Sports/wireStory/epic-penalties-drama-ronaldo-ends-portugal-beating-slovenia-111594863'] },
      { id: 'portugal-dublin', date: '13 November 2025', title: 'Red in Dublin',
        text: 'Portugal were losing 2-0 in Ireland when he swung an elbow into the back of Dara O\'Shea. It was his first red card for the senior national team. FIFA gave him a three-match ban but suspended two of the matches for a year, so he could start the World Cup.',
        src: [REDS, WC, 'https://www.skysports.com/football/news/11095/13475321/cristiano-ronaldo-portugal-captain-avoids-ban-for-start-of-nations-2026-world-cup-campaign'] },
      { id: 'portugal-goodbye', date: '24 September to 5 November 2026', title: 'Handing back the shirt',
        text: 'His last goal was a penalty against Croatia at the World Cup, his first ever in the knockout rounds. His last match was a 1-0 win over Wales. After the dispute with coach Jorge Jesus he said goodbye in a video. "Portugal will always be in me," he said.',
        src: [SKY_RET, ESPN_RET, WC] }
    ]
  };

  L.chapters.nassr = {
    id: 'nassr', title: 'Still counting', place: 'Riyadh, Al Nassr', years: '2023 to December 2026',
    intro: [
      'At 37 he moves to a league few people in Europe were watching.',
      'Other stars follow. So do hard questions about the money.',
      'He is still here at 41, and the number keeps going up.'
    ],
    outro: [
      'Nine more, by the most common count.',
      'His contract runs to the summer of 2027. The end is not written.'
    ],
    memories: [
      { id: 'nassr-debut', date: 'January and February 2023', title: 'Starting again in Riyadh',
        text: 'His English ban came with him, so he had to wait. He first played in Riyadh in an exhibition against Messi\'s Paris team and scored twice. His league debut was on 22 January, as captain. On 9 February he scored all four goals at Al Wehda. The first was his 500th league goal.',
        src: [WC] },
      { id: 'nassr-temper', date: 'February to April 2024', title: 'A gesture and a red card',
        text: 'After a win at Al Shabab in February, home fans sang Messi\'s name. He answered with a rude gesture and was banned for one match. In April he was sent off in the Super Cup semi-final against Al Hilal for using an elbow, and was banned for two. Al Nassr lost 2-1.',
        src: [WC, REDS, 'https://www.aljazeera.com/sports/2024/2/29/cristiano-ronaldo-suspended-al-nassr-saudi-pro-league', 'https://www.ksl.com/article/50975295/ronaldo-faces-2-game-ban-after-red-card-for-elbowing-opponent-in-saudi-super-cup-semifinals'] },
      { id: 'nassr-finals', date: '2024 to 2026', title: 'The finals that got away',
        text: 'Al Nassr kept losing finals. Al Hilal won the 2024 King\'s Cup on penalties, and he left the pitch in tears. They lost the Super Cup finals of 2024 and 2025. In May 2026 Gamba Osaka of Japan beat them 1-0 in Riyadh in the AFC Champions League Two final.',
        src: ['https://saudigazette.com.sa/article/661403/sports/ronaldo-denied-asian-glory-as-al-nassr-lose-final-to-gamba-osaka', 'https://en.wikipedia.org/wiki/2025_Saudi_Super_Cup_final', WC, 'https://www.espn.com/soccer/story/_/id/40252356/cristiano-ronaldo-tears-al-nassr-saudi-kings-cup-al-hilal'] },
      { id: 'nassr-hundred', date: 'Summer 2025', title: 'Two more years',
        text: 'After a season without a trophy he hinted that he might leave. On 26 June 2025 he signed until 2027 instead. In August he scored his 100th goal for Al Nassr, a penalty in the Super Cup final. He is the first player reported to have scored 100 for four different clubs.',
        src: [WC, W] },
      { id: 'nassr-overhead', date: 'November 2025', title: 'Another overhead kick',
        text: 'Seven years after Turin, he did it again. In added time against Al Khaleej a cross came in behind him, and he hit it over his shoulder into the net. Al Nassr won 4-1. Saudi league fans later voted it the goal of the season. He was 40.',
        src: [WC, 'https://www.aljazeera.com/news/2025/11/24/cristiano-ronaldo-scores-superb-bicycle-kick-in-al-nassr-win'] },
      { id: 'nassr-spring', date: 'Spring 2026', title: 'The chase for the title',
        text: 'In February he missed matches, reportedly in protest at how a state fund shared money between its clubs. Then a torn hamstring kept him out for about a month. He came back with two goals against Al Najma, and on 7 May he reached 100 goals in the Saudi league. The title came on the last day.',
        src: [WC, N2526, 'https://www.espn.com/soccer/story/_/id/47826210/cristiano-ronaldo-boycott-second-al-nassr-game-protest-pif-sources'] },
      { id: 'nassr-autumn', date: 'August to December 2026', title: 'A new coach, the same scorer',
        text: 'Ange Postecoglou became coach in July. By 20 December Ronaldo had 15 goals in 20 games by the club\'s count. They include three in 15 minutes against Al Kholood. Joao Felix and Sadio Mane scored the goals that took Al Nassr to the Super Cup final in Kuwait.',
        src: [N2627, W, 'https://www.irishtimes.com/sport/soccer/2026/07/03/ange-postecoglou-appointed-al-nassr-head-coach-on-two-year-deal/'] },
      { id: 'nassr-count', date: '23 October 2026', title: 'Whose goal was it?',
        text: 'At Al Faisaly a free kick by Joao Felix went in as Ronaldo jumped for it. The league gave him the goal. The data company Opta said a defender had touched it last. That is why some counts are one lower. On 17 December they stood at 991 and 990.',
        src: [SKY_990] }
    ]
  };

  L.chapters.mindset = {
    id: 'mindset', title: 'The work', place: 'Training ground', years: '2003 to 2026',
    intro: [
      'Most of the story happens when nobody is watching.',
      'Coaches and team-mates have described it for more than twenty years.',
      'Only what they have said in public is told here.'
    ],
    outro: [
      'Talent opened the door. Habit kept it open.',
      'You can train like this too. Start small and sleep well.'
    ],
    memories: [
      { id: 'mindset-practice', date: 'Manchester, 2003 to 2009', title: 'The last one on the pitch',
        text: 'Former team-mate Nicky Butt says that while the others ate lunch or went home, Ronaldo was still outside with a bag of balls. Ferguson\'s voice carried across the fields, telling him to stop because there was a match in two days. Butt says he was the last one to leave.',
        src: ['https://www.goal.com/en-my/news/ronaldo-dragged-off-training-pitch-ferguson-butt-man-utd/14ht3i8jd1x6f1uajnln1aobt9', 'https://www.inkl.com/news/cristiano-ronaldo-was-ordered-off-man-utd-training-pitch-by-irate-sir-alex-ferguson'] },
      { id: 'mindset-gym', date: 'Manchester, 2003 to 2009', title: 'Every day in the gym',
        text: 'Mick Clegg was the power coach at United. He says Ronaldo was in the gym every day for five and a half years, and studied how Roy Keane and Paul Scholes worked. In January 2007 Ole Gunnar Solskjaer said he stayed out after training for half an hour, sometimes an hour, just practising.',
        src: ['https://www.fourfourtwo.com/us/performance/training/inside-ronaldo-factory', 'https://www.sportsjoe.ie/football/cristiano-ronaldo-man-united-solskjaer-174293', 'https://www.goal.com/en/news/why-you-can-t-copy-ronaldo-man-utd-gym-routine/blt1be246777560624a'] },
      { id: 'mindset-lunch', date: 'Told in 2018', title: 'Lunch at his house',
        text: 'Patrice Evra once went to lunch at Ronaldo\'s house after training. On the table were salad, plain chicken and water. Before they had finished, Ronaldo wanted to play with a ball in the garden, and then to swim. Evra\'s advice, given with a laugh, is to say no if he invites you.',
        src: ['https://www.espn.com/soccer/blog/the-toe-poke/65/post/3533369/patrice-evra-if-cristiano-ronaldo-invites-you-over-for-lunch-just-say-no', 'https://www.irishtimes.com/sport/soccer/international/from-russia-with-love-don-t-evra-go-to-lunch-at-ronaldo-s-gaff-1.3537784'] },
      { id: 'mindset-ice', date: 'Madrid, 2013 to 2015', title: 'Ice at three in the morning',
        text: 'Carlo Ancelotti coached him at Real Madrid. He told the Financial Times that after European away matches the team would land in the middle of the night. The others drove home. Ronaldo went to the training ground for an ice bath, even at three in the morning, to be ready for the next game.',
        src: ['https://www.skysports.com/football/news/11835/10064342/cristiano-ronaldo-would-take-ice-baths-at-3am-says-carlo-ancelotti', 'https://africa.espn.com/football/story/_/id/37471477/real-madrid-cristiano-ronaldo-bathed-ice-3-carlo-ancelotti'] },
      { id: 'mindset-sleep', date: 'From 2013', title: 'Sleep is training',
        text: 'Sleep coach Nick Littlehales worked with the Real Madrid squad. He teaches people to count sleep in blocks of 90 minutes, about five in a day. Stories that Ronaldo sleeps only in short naps are wrong. Littlehales himself has called that kind of report a misunderstanding.',
        src: ['https://www.skysports.com/football/news/11096/11056726/meet-the-man-who-has-helped-cristiano-ronaldo-thierry-henry-and-sergio-aguero-sleep', 'https://www.flashscore.com/news/soccer-premier-league-exclusive-sleep-expert-reveals-secrets-and-says-ronaldo-was-an-athlete-beyond-compare/OCvk4CeB/'] },
      { id: 'mindset-water', date: '14 June 2021', title: 'Water',
        text: 'Before a match at the European Championship he sat down to talk to reporters. He moved two bottles of cola out of the picture, held up a bottle of water and said its name. He has said that he does not drink alcohol. His father had died of an illness caused by it.',
        src: ['https://www.espn.com/soccer/portugal-por/story/4410619/cristiano-ronaldo-snub-sees-coca-cola-share-price-fall-by-%244bn', W] },
      { id: 'mindset-critics', date: 'October 2015', title: 'Boos as fuel',
        text: 'Away crowds have whistled him for most of his career. In 2015 he told an English newspaper that he does not mind being hated, because it pushes him. In the same interview he admitted that he is not the most humble person in the world.',
        src: ['https://www.fourfourtwo.com/news/cristiano-ronaldo-i-need-my-haters'] },
      { id: 'mindset-change', date: '2003 to 2026', title: 'Three players in one career',
        text: 'He began as a winger who dribbled. At Madrid he ran in from the left and scored. In his thirties he ran less, stayed near the goal and lived on his timing. In 2016 he and coach Zinedine Zidane agreed that he should rest more often. That season ended with two goals in the Champions League final.',
        src: [W, 'https://www.fourfourtwo.com/news/ronaldo-agreed-he-needed-more-rest-says-zidane'] }
    ]
  };

  L.chapters.family = {
    id: 'family', title: 'The people around him', place: 'Madeira and many homes', years: '1985 to 2026',
    intro: [
      'Every goal has someone watching at home.',
      'A father who saw the beginning. A mother who has seen it all.',
      'This part is told quietly, with public facts only.'
    ],
    outro: [
      'He left the island at 12. In a way it came with him.',
      'Brother, sisters, mother, wife, children and old friends are still there.'
    ],
    memories: [
      { id: 'family-father', date: 'September 2005', title: 'His father',
        text: 'Dinis Aveiro died at 52 of a liver illness caused by alcohol. His son was 20. In a 2019 television interview Ronaldo watched old film of his father talking proudly about him, and cried. He said he never really knew him, and that his father had not seen what he became.',
        src: ['https://www.sbs.com.au/sport/article/i-didnt-expect-to-cry-ronaldo-breaks-down-after-seeing-footage-of-father/6l7ciu9l4', 'https://www.beinsports.com/en-mena/football/articles/ronaldo-regrets-alcoholic-father-missed-bes-1', W] },
      { id: 'family-moscow', date: '7 September 2005', title: 'The match in Moscow',
        text: 'Portugal were in Russia when the news came. Coach Luiz Felipe Scolari told him himself. Scolari says Ronaldo asked to play, because there was nothing he could do for his father that day. The match ended 0-0, and he went home to Madeira. Ferguson gave him the time he needed.',
        src: ['https://inkl.com/news/luiz-felipe-scolari-and-cristiano-ronaldo-s-heartbreaking-conversation-over-father-s-death', 'https://www.football365.com/news/scolari-reveals-ronaldo-connection-man-utd-portugal-father-died'] },
      { id: 'family-mother', date: '2007 to 2020', title: 'His mother',
        text: 'Dolores Aveiro has spoken in public about having breast cancer twice. She was first treated in 2007, and Ronaldo later gave money to the hospital in Funchal for a cancer centre. In March 2020 she had a stroke. He flew home, and she recovered.',
        src: ['https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke', 'https://standardmedia.co.ke/entertainment/article/2001312418/cristiano-ronaldo-s-mum-fighting-for-life-after-breast-cancer-diagnosis', W] },
      { id: 'family-siblings', date: 'All his life', title: 'Hugo, Elma and Katia',
        text: 'He is the youngest of four, after Elma, Hugo and Katia. Hugo fought an addiction. Their mother has said she took a loan for his treatment, and that Cristiano, then a teenager, took over the payments. Hugo recovered and later ran the family museum in Funchal.',
        src: ['https://bleacherreport.com/articles/2739420-in-the-shadow-of-legends-brothers-of-footballs-biggest-stars-find-fame-costly', 'https://www.livesoccertv.com/news/10138/fake-story-behind-ronaldo-s-viral-champions-league-final-hug-falsified-twice/', 'https://www.republicworld.com/sports/football/cristiano-ronaldo-covered-costs-for-brother-in-rehab-for-drinking-drugs-issue/?amp=1', 'https://generationvoyage.fr/attraction/musee-cr7-madere/'] },
      { id: 'family-children', date: '2010 to 2026', title: 'A father of five',
        text: 'His first son, Cristiano Junior, was born in June 2010. Four more children followed between 2017 and 2022. He met Georgina Rodriguez in Madrid in 2016, when she worked in a shop. They married in a small ceremony in Cascais on 11 August 2026, with the children there.',
        src: [W, 'https://www.cnn.com/2026/08/12/sport/cristiano-ronaldo-georgina-rodriguez-wedding-scli-intl'] },
      { id: 'family-loss', date: '18 April 2022', title: 'A loss',
        text: 'In April 2022 Cristiano and Georgina shared the news that their baby son had died, while his twin sister lived. They asked for privacy, and the next day the crowd at Liverpool, his old rivals, stood and applauded for a minute in support of the family.',
        src: ['https://www.npr.org/2022/04/18/1093402862/cristiano-ronaldo-newborn-son-has-died', W, 'https://global.espn.com/football/story/_/id/37627638/liverpool-manchester-united-fans-honour-cristiano-ronaldo-newborn-son-death'] },
      { id: 'family-ferguson', date: '2003 to today', title: 'His football father',
        text: 'Ronaldo has called Alex Ferguson his father in football. He has often told how, when his own father was very ill in hospital, Ferguson let him leave the team to see him, although it was the middle of the season. Ferguson has called him the most gifted player he managed.',
        src: ['https://africa.espn.com/football/story/_/id/37437490/cristiano-ronaldo-calls-alex-ferguson-football-father', 'https://www.manutd.com/en/news/detail/cristiano-ronaldo-says-timeless-gesture-from-sir-alex-ferguson-was-their-greatest-moment', 'https://www.football-espana.net/2013/10/22/ferguson-ronaldo-the-best-ive-had'] },
      { id: 'family-giving', date: '2005 to today', title: 'Giving, and a story to check',
        text: 'In 2005 he visited Martunis, a boy who survived the tsunami in Indonesia wearing a Portugal shirt. He gives blood, and says that is why he has no tattoos. Not every tale is true. The charity Save the Children denied that he gave five million pounds after the Nepal earthquake.',
        src: ['https://blogs.savethechildren.org.uk/2015/07/tsunami-survivor-martunis-signs-to-sporting-lisbon-11-years-after-we-reunited-him-with-his-family/', 'https://bleacherreport.com/articles/2581682-cristiano-ronaldo-fronts-campaign-to-encourage-young-people-to-give-blood', 'https://www.si.com/soccer/2015/05/12/cristiano-ronaldo-charity-nepal-earthquake-donation'] }
    ]
  };

  /* ---------------------------------------------------------------- timeline
     Rows: date, title, text, kind, sources. The year is read from the end of the date. */

  function add(date, title, text, kind, src) {
    /* data/life-early.js may already tell the same day */
    for (var i = 0; i < L.timeline.length; i++) { if (L.timeline[i].date === date) { return; } }
    L.timeline.push({ y: +date.slice(-4), date: date, title: title, text: text, kind: kind, src: src });
  }

  add('12 August 2003', 'Manchester United', 'He signs from Sporting at 18, and is given the number 7 shirt.', 'club', [WC, 'https://www.uefa.com/uefachampionsleague/news/newsid=89746.html']);
  add('16 August 2003', 'First match for United', 'He comes on against Bolton in a 4-0 win, and the crowd stands to applaud.', 'club', [WC]);
  add('20 August 2003', 'First match for Portugal', 'He replaces Luis Figo at half-time against Kazakhstan. Portugal win 1-0.', 'country', [WC]);
  add('1 November 2003', 'First goal for United', 'A free kick against Portsmouth in a 3-0 win.', 'club', [WC]);

  add('22 May 2004', 'FA Cup', 'He heads the first goal of the final against Millwall. United win 3-0. It is his first major trophy in England.', 'club', [WC, WA]);
  add('June 2004', 'First goal for Portugal', 'He scores against Greece at the European Championship at home. Portugal lose 2-1.', 'country', [WC]);
  add('4 July 2004', 'The lost final', 'Greece beat Portugal 1-0 in the final in Lisbon. He is 19 and he cries on the pitch.', 'setback', [WC, W]);

  add('September 2005', 'His father dies', 'Dinis Aveiro dies at 52. Ronaldo is with the national team in Russia when he is told.', 'life', [W, 'https://www.sbs.com.au/sport/article/i-didnt-expect-to-cry-ronaldo-breaks-down-after-seeing-footage-of-father/6l7ciu9l4']);
  add('29 October 2005', 'A round number', 'He scores Manchester United\'s 1,000th goal in the Premier League.', 'club', [WC]);

  add('14 January 2006', 'Sent off in the derby', 'A red card for kicking Andy Cole in a 3-1 defeat at Manchester City.', 'setback', [REDS, WC]);
  add('26 February 2006', 'League Cup', 'He scores in the final, a 4-0 win over Wigan.', 'club', [WC, WA]);
  add('1 July 2006', 'England, on penalties', 'He scores the kick that sends Portugal to the World Cup semi-finals.', 'country', ['https://uefa.com/european-qualifiers/news/0254-0d7b9ad6a5b3-a8f7adb30905-1000--portugal-prevail-as-rooney-sees-red']);
  add('5 July 2006', 'Out in the semi-final', 'France win 1-0. Portugal finish the World Cup in fourth place.', 'country', [WC]);

  add('6 February 2007', 'Captain for a night', 'One day after his 22nd birthday he leads Portugal for the first time, against Brazil in London.', 'country', [WC, 'https://www.espn.com/soccer/report/_/gameId/212459']);
  add('April 2007', 'Best in England', 'The players choose him as player of the year and as young player of the year. The football writers choose him too.', 'award', [WC, WA]);
  add('May 2007', 'First league title', 'United are champions of England for the first time in four years.', 'club', [WC, WA]);
  add('August 2007', 'Red at Portsmouth', 'He puts his head to an opponent, is sent off and misses three matches.', 'setback', [REDS, WC]);
  add('December 2007', 'Second in the world', 'Kaka wins the Ballon d\'Or. Ronaldo is second.', 'award', [WA, WC]);

  add('12 January 2008', 'First hat-trick for United', 'Three goals in a 6-0 win over Newcastle.', 'club', [WC]);
  add('11 May 2008', 'Champions again', 'United win the league. He finishes with 31 league goals and 42 in all.', 'club', [WC, WA]);
  add('21 May 2008', 'Champions League', 'He scores in the final in Moscow and misses in the shoot-out. United beat Chelsea on penalties.', 'club', [W, WC]);
  add('7 July 2008', 'Ankle operation', 'Surgery keeps him out for ten weeks.', 'setback', [WC]);
  add('July 2008', 'Captain for good', 'New coach Carlos Queiroz makes him the permanent captain of Portugal.', 'country', [WC]);
  add('2 December 2008', 'First Ballon d\'Or', 'He is the first United player to win it since George Best in 1968.', 'award', [WC, WA]);
  add('21 December 2008', 'Club World Cup', 'He passes for the winning goal in the final in Japan.', 'club', [WC, WA]);

  add('January 2009', 'FIFA World Player', 'FIFA also names him the best player of 2008.', 'award', [WA, WC]);
  add('1 March 2009', 'League Cup', 'United beat Tottenham on penalties at Wembley.', 'club', [WA, WC]);
  add('15 April 2009', 'The long shot in Porto', 'A goal from about 40 yards wins the first Puskas Award.', 'club', ['https://en.wikipedia.org/wiki/FIFA_Pusk%C3%A1s_Award', WC]);
  add('16 May 2009', 'Three in a row', 'United win the league for the third year running.', 'club', [WC, WA]);
  add('27 May 2009', 'Lost in Rome', 'Barcelona win the Champions League final 2-0.', 'setback', ['https://en.wikipedia.org/wiki/2009_UEFA_Champions_League_final']);
  add('11 June 2009', 'A world record', 'United accept 80 million pounds from Real Madrid, the highest fee paid for a player up to then.', 'club', ['https://www.fourfourtwo.com/news/on-this-day-in-2009-man-utd-accept-world-record-pound80m-bid-for-cristiano-ronaldo-1657443631000']);
  add('6 July 2009', 'Presented in Madrid', 'About 80,000 people fill the stadium only to see him walk out.', 'club', [WC, W]);
  add('October 2009', 'Injured again', 'An ankle injury keeps him out for about seven weeks.', 'setback', [WC]);

  add('June 2010', 'A father', 'His first son, Cristiano Junior, is born. He tells the world in July.', 'life', [W, 'https://www.cbsnews.com/news/cristiano-ronaldo-announces-hes-a-dad']);
  add('29 June 2010', 'World Cup in South Africa', 'He scores once, against North Korea. Spain put Portugal out 1-0 in the last 16.', 'country', [WC]);
  add('August 2010', 'Number 7 again', 'Raul leaves Madrid and Ronaldo takes his shirt number.', 'club', [WC]);

  add('20 April 2011', 'Spanish Cup', 'His header in extra time beats Barcelona 1-0. It is his first trophy with Madrid.', 'club', [WC, WA]);
  add('May 2011', 'Forty league goals', 'Nobody had scored so many in one Spanish season. He wins his second Golden Shoe.', 'award', [WC, W]);

  add('21 April 2012', 'Calm in Barcelona', 'His goal decides a 2-1 win and almost settles the title.', 'club', [WC, 'https://citizen.co.za/sport/soccer/world-soccer/on-this-day-in-laliga-history-21-april']);
  add('May 2012', 'Champions of Spain', 'Madrid finish with 100 points, a record. He scores 60 goals in the season.', 'club', [WC, W]);
  add('27 June 2012', 'Out before his turn', 'Portugal lose the Euro semi-final to Spain on penalties. He was waiting to take the last one.', 'setback', [WC]);
  add('August 2012', 'Spanish Super Cup', 'Madrid beat Barcelona over two matches, and he scores in both.', 'club', [WA, WC]);
  add('October 2012', 'A hundred caps', 'He plays for Portugal for the 100th time, a 1-1 draw with Northern Ireland.', 'country', [WC]);

  add('5 March 2013', 'Back at Old Trafford', 'He scores the goal that puts United out of the Champions League, and does not celebrate.', 'club', ['https://www.skysports.com/football/news/11096/11529684/manchester-united-vs-juventus-when-cristiano-ronaldo-first-returned-to-old-trafford']);
  add('17 May 2013', 'Red in the final', 'He scores and is later sent off as Madrid lose the Spanish Cup final to Atletico.', 'setback', [REDS, WC]);
  add('7 August 2013', 'The jump', 'The famous celebration is seen for the first time, against Chelsea in Miami.', 'life', ['https://www.premierleague.com/en/news/4677663/explained-cristiano-ronaldos-siuuu-celebration', W]);
  add('19 November 2013', 'Three in Stockholm', 'A hat-trick against Sweden takes Portugal to the World Cup.', 'country', ['https://www.uefa.com/european-qualifiers/news/newsid=2024659.html']);
  add('December 2013', 'A museum in Funchal', 'The family museum opens in his home town to hold his trophies.', 'life', [W]);

  add('13 January 2014', 'Second Ballon d\'Or', 'He scored 69 goals in 2013.', 'award', [WC, WA]);
  add('5 March 2014', 'Portugal\'s top scorer', 'Two goals against Cameroon make him the top scorer in the history of the national team.', 'country', [WC]);
  add('24 May 2014', 'The tenth', 'Madrid win their tenth European Cup in Lisbon. He plays hurt and scores the last goal. His 17 goals are a record for one season.', 'club', [WC, W]);
  add('26 June 2014', 'Home early', 'He beats Ghana with a late goal, but Portugal leave the World Cup after the group.', 'setback', [WC]);
  add('August 2014', 'European Super Cup', 'He scores both goals against Sevilla. That month UEFA names him the best player in Europe.', 'club', [WA, WC]);
  add('20 December 2014', 'Club World Cup', 'Madrid beat San Lorenzo in the final. It is their fourth trophy of the year.', 'club', [WA]);

  add('12 January 2015', 'Third Ballon d\'Or', 'He wins it two years running.', 'award', [WA, WC]);
  add('5 April 2015', 'Five in one match', 'He scores five goals in a 9-1 win over Granada.', 'club', [WC]);
  add('May 2015', 'Fourth Golden Shoe', 'He ends the league season with 48 goals. Madrid win neither the league nor the Champions League.', 'award', [WC]);
  add('17 October 2015', 'Past Raul', 'Goal number 324 makes him the top scorer in the history of Real Madrid.', 'club', [WC]);

  add('28 May 2016', 'The last penalty', 'He scores the kick that wins the Champions League final against Atletico in Milan.', 'club', [WC, W]);
  add('10 July 2016', 'Champions of Europe', 'He is injured early in the final. Eder scores in extra time, and Portugal have their first major trophy.', 'country', ['https://www.uefa.com/uefaeuro/history/news/0253-0d81c3763c88-e741506b5589-1000--portugal-spoil-france-s-party-with-extra-time-win']);
  add('12 December 2016', 'Fourth Ballon d\'Or', 'The prize for a year with two European titles.', 'award', [WA, WC]);
  add('18 December 2016', 'Club World Cup', 'He scores three in the final against Kashima Antlers.', 'club', [WC, WA]);

  add('January 2017', 'The Best', 'He wins the first edition of the new FIFA award. He wins it again in October.', 'award', [WC, WA]);
  add('29 March 2017', 'An airport', 'The airport of Madeira takes his name. The statue shown that day makes the world smile.', 'life', ['https://africa.espn.com/football/story/_/id/37517496/cristiano-ronaldo-honoured-madeira-airport-renamed-him']);
  add('18 April 2017', 'A hundred in Europe', 'He is the first man to score 100 Champions League goals, with three against Bayern Munich.', 'club', [WC]);
  add('21 May 2017', 'Champions of Spain', 'Madrid win their first league title in five years.', 'club', [WA, WC]);
  add('3 June 2017', 'Two in a row', 'He scores twice in the final against Juventus. Madrid win 4-1.', 'club', [WC, W]);
  add('June 2017', 'Twins', 'A son and a daughter are born. A second daughter follows in November.', 'life', [W]);
  add('13 August 2017', 'Five matches out', 'He is sent off in the Super Cup and pushes the referee. Madrid win the cup without him.', 'setback', [REDS, 'https://www.irishtimes.com/sport/soccer/cristiano-ronaldo-handed-five-match-ban-for-referee-push-1.3186264']);
  add('7 December 2017', 'Fifth Ballon d\'Or', 'He draws level with Lionel Messi.', 'award', [WA, WC]);
  add('16 December 2017', 'Club World Cup', 'His free kick beats Gremio 1-0 in the final.', 'club', [WC]);

  add('3 April 2018', 'The overhead kick', 'He scores it in Turin against Juventus, and their fans applaud him.', 'club', [WC, W]);
  add('26 May 2018', 'Three in a row', 'Madrid beat Liverpool 3-1 in Kyiv. It is his fifth Champions League.', 'club', [WC, WA]);
  add('15 June 2018', 'Three against Spain', 'A penalty, a shot and a late free kick make it 3-3 at the World Cup.', 'country', ['https://www.skysports.com/football/news/12098/11405907/portugal-3-3-spain-cristiano-ronaldos-first-world-cup-hat-trick-secures-draw']);
  add('30 June 2018', 'Out to Uruguay', 'Portugal lose 2-1 in the last 16.', 'setback', [WC]);
  add('10 July 2018', 'Juventus', 'He leaves Madrid after nine seasons and 450 goals. The fee is about 100 million euros.', 'club', [WC, 'https://www.rte.ie/sport/soccer/2018/0711/977843-ronaldo-felt-time-was-right-to-open-a-new-stage']);
  add('19 September 2018', 'Off in Valencia', 'A red card after 29 minutes of his first Champions League match for Juventus.', 'setback', [REDS, WC]);

  add('16 January 2019', 'Italian Super Cup', 'His header beats Milan 1-0. It is his first trophy in Italy.', 'club', [WC, WA]);
  add('12 March 2019', 'Three against Atletico', 'Juventus were two goals behind. He scores all three to put them through.', 'club', ['https://www.irishtimes.com/sport/soccer/champions-league/ronaldo-hits-eighth-champions-league-hat-trick-as-juventus-go-through-1.3823648']);
  add('20 April 2019', 'Champion of Italy', 'He has now won the league in England, Spain and Italy.', 'club', [WC, WA]);
  add('9 June 2019', 'Nations League', 'Portugal beat the Netherlands 1-0 in Porto. He scored all three goals in the semi-final.', 'country', ['https://www.skysports.com/football/news/36166/11735654/portugal-3-1-switzerland-cristiano-ronaldo-hat-trick-sends-hosts-to-nations-league-final', WC]);
  add('14 October 2019', 'Seven hundred', 'He scores his 700th career goal, in a defeat in Ukraine.', 'country', [WC]);
  add('18 December 2019', 'The high header', 'He meets the ball at a reported 2.56 metres against Sampdoria.', 'club', ['https://www.espn.com/soccer/report/_/gameId/554419']);

  add('March 2020', 'Home to Madeira', 'His mother has a stroke and recovers. The pandemic stops football while he is on the island.', 'life', ['https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke', 'https://www.thejakartapost.com/news/2020/05/05/ronaldo-returns-to-turin-after-coronavirus-lockdown']);
  add('26 July 2020', 'Champion of Italy again', 'Juventus win the league in an empty stadium. He scores 31 league goals.', 'club', [WC, WA]);
  add('September 2020', 'A hundred for Portugal', 'Two goals in Sweden take him past 100 for his country.', 'country', [WC]);
  add('13 October 2020', 'Positive test', 'He has Covid-19 without symptoms and recovers by the end of the month.', 'setback', [WC]);

  add('20 January 2021', 'Italian Super Cup', 'He scores in a 2-0 win over Napoli.', 'club', [WC, WA]);
  add('12 May 2021', 'A hundred for Juventus', 'He gets there in 131 matches, faster than anyone at the club.', 'club', [WC]);
  add('19 May 2021', 'Italian Cup', 'Juventus beat Atalanta. He also ends the season as top scorer of the Italian league, with 29.', 'club', [WC, WA]);
  add('June 2021', 'Top scorer at the Euro', 'Five goals win him the Golden Boot, although Belgium knock Portugal out in the last 16.', 'country', [WC]);
  add('31 August 2021', 'Back at United', 'The transfer from Juventus is confirmed.', 'club', [WC]);
  add('1 September 2021', 'The world record', 'Two late headers against Ireland make it 111 goals, more than any man has scored for a national team.', 'country', ['https://www.skysports.com/football/news/12098/12396854/portugal-2-1-republic-of-ireland-cristiano-ronaldo-becomes-mens-all-time-international-scorer-in-dramatic-late-win']);
  add('2 December 2021', 'Eight hundred', 'Two goals against Arsenal take him past 800.', 'club', [WC]);

  add('12 March 2022', 'Three against Tottenham', 'He is 37. The goals take his career total to 807.', 'club', ['https://www.manutd.com/en/news/detail/match-report-united-v-spurs-march-12-2022', WC]);
  add('9 April 2022', 'The phone', 'He knocks a phone from a young fan\'s hand at Everton. He apologises, and is later fined and banned.', 'setback', ['https://uk.sports.yahoo.com/news/cristiano-ronaldo-banned-fined-fa-134206148.html']);
  add('18 April 2022', 'A family loss', 'Cristiano and Georgina share the news that one of their newborn twins, a boy, has died.', 'life', ['https://www.npr.org/2022/04/18/1093402862/cristiano-ronaldo-newborn-son-has-died']);
  add('23 April 2022', 'A hundred in the Premier League', 'He scores at Arsenal and points to the sky.', 'club', ['https://www.si.com/soccer/2022/04/23/cristiano-ronaldo-manchester-united-arsenal-100-premier-league-goals-death-newborn-son']);
  add('9 October 2022', 'Seven hundred for clubs', 'He comes off the bench at Everton and scores the winner.', 'club', ['https://www.skysports.com/football/news/11095/12713697/everton-1-2-man-utd-cristiano-ronaldo-scores-700th-club-goal-after-coming-off-bench-to-help-take-his-team-fifth']);
  add('19 October 2022', 'He refuses to come on', 'He leaves the bench early against Tottenham and is dropped for the next match.', 'setback', ['https://www.skysports.com/football/news/11667/12726200/ten-hag-ronaldo-refused-to-come-on-vs-spurs-i-have-to-set-standards']);
  add('22 November 2022', 'United, the end', 'After a television interview against the club and its manager, both sides end the contract.', 'setback', ['https://www.skysports.com/football/news/11667/12753309/ronaldo-leaves-man-utd-right-time-for-a-new-challenge', 'https://www.npr.org/2022/11/22/1138671976/cristiano-ronaldo-manchester-united-contract-interview-soccer']);
  add('24 November 2022', 'Five World Cups', 'A penalty against Ghana makes him the first man to score at five.', 'country', [WC]);
  add('10 December 2022', 'Tears in Qatar', 'Morocco beat Portugal 1-0 in the quarter-final.', 'setback', ['https://africa.espn.com/football/story/_/id/37634754/cristiano-ronaldo-leaves-potentially-last-world-cup-tears-portugal-exit']);
  add('30 December 2022', 'Al Nassr', 'He signs for the club from Riyadh, in Saudi Arabia.', 'club', [WC]);

  add('22 January 2023', 'First match in the Saudi league', 'He plays as captain in a 1-0 win over Ettifaq.', 'club', [WC]);
  add('23 March 2023', 'The most caps', 'His 197th match for Portugal is a world record for men. He scores twice.', 'country', [WC]);
  add('20 June 2023', 'Two hundred caps', 'He wins the match in Iceland with a late goal.', 'country', [WC]);
  add('12 August 2023', 'Arab Club Champions Cup', 'He scores both goals in the final against Al Hilal, 2-1 after extra time.', 'club', [WC]);
  add('December 2023', 'Fifty-four in a year', 'He ends 2023 with 54 goals, at the age of 38.', 'club', [WC]);

  add('8 April 2024', 'Red in the Super Cup', 'He is sent off in the semi-final against Al Hilal.', 'setback', [REDS, WC]);
  add('27 May 2024', 'Thirty-five in a season', 'A record for the Saudi league. He has now been top scorer in four different leagues.', 'award', [WC]);
  add('31 May 2024', 'Tears in the cup final', 'Al Hilal win the King\'s Cup on penalties.', 'setback', ['https://www.espn.com/soccer/story/_/id/40252356/cristiano-ronaldo-tears-al-nassr-saudi-kings-cup-al-hilal']);
  add('June 2024', 'A sixth Euro', 'No man had played in six. He does not score at this one.', 'country', [WC]);
  add('1 July 2024', 'Slovenia', 'He misses a penalty, weeps, and then scores in the shoot-out. France put Portugal out four days later.', 'country', ['https://global.espn.com/football/story/_/id/40476624/euro-2024-cristiano-ronaldo-tears-missed-penalty-portugal', WC]);
  add('5 September 2024', 'Nine hundred', 'His goal against Croatia is his 900th for clubs and country.', 'country', ['https://global.espn.com/football/story/_/id/41020215/cristiano-ronaldo-900-goals-1st-man-record-lionel-messi']);

  add('8 June 2025', 'Second Nations League', 'He scores in the final against Spain at 40, and Portugal win on penalties.', 'country', [WC]);
  add('26 June 2025', 'Two more years', 'He signs a new contract with Al Nassr until 2027.', 'club', [WC]);
  add('3 July 2025', 'Diogo Jota', 'His Portugal team-mate Diogo Jota and Jota\'s brother Andre Silva die in a car crash. Ronaldo writes a public farewell.', 'life', ['https://africa.espn.com/football/story/_/id/46870148/cristiano-ronaldo-explains-why-didnt-go-diogo-jota-funeral', 'https://www.si.com/soccer/cristiano-ronaldo-reflects-diogo-jota-death-reason-missing-funeral']);
  add('23 August 2025', 'A hundred for a fourth club', 'He scores his 100th goal for Al Nassr in the Super Cup final. Al Ahli win it on penalties.', 'club', ['https://www.soccerway.com/news/al-ahli-win-saudi-super-cup-on-penalties-as-ronaldo-scores-100th-al-nassr-goal/hf5fmiy9', WC]);
  add('14 October 2025', 'Qualifying record', 'Two goals against Hungary take him to 41 in World Cup qualifying, more than any man.', 'country', [WC]);
  add('13 November 2025', 'Red in Dublin', 'He is sent off for Portugal for the first time as a senior player.', 'setback', [REDS, 'https://www.skysports.com/football/news/11095/13475321/cristiano-ronaldo-portugal-captain-avoids-ban-for-start-of-nations-2026-world-cup-campaign']);

  add('February 2026', 'He stays away', 'He misses matches. Reports call it a protest over how the state fund treats its clubs. The league answers that no one person decides for others.', 'setback', ['https://www.espn.com/soccer/story/_/id/47826210/cristiano-ronaldo-boycott-second-al-nassr-game-protest-pif-sources', 'https://www.espn.co.uk/football/story/_/id/47841360/cristiano-ronaldo-saudi-pro-league-transfer-protest-al-nassr']);
  add('28 February 2026', 'Hamstring', 'A muscle tear keeps him out for about a month.', 'setback', [WC, N2526]);
  add('7 May 2026', 'A hundred in the Saudi league', 'He scores in a 4-2 win over Al Shabab.', 'club', [WC, N2526]);
  add('16 May 2026', 'Beaten by Gamba Osaka', 'Al Nassr lose the AFC Champions League Two final 1-0 at home.', 'setback', ['https://saudigazette.com.sa/article/661403/sports/ronaldo-denied-asian-glory-as-al-nassr-lose-final-to-gamba-osaka']);
  add('21 May 2026', 'Champion in Saudi Arabia', 'Two goals in a 4-1 win over Damac bring the title on the last day.', 'club', ['https://www.espn.com/soccer/story/_/id/48635460/cristiano-ronaldo-first-saudi-title-al-nassr-clinch-league']);
  add('23 June 2026', 'Goals at a sixth World Cup', 'He scores twice against Uzbekistan in Houston.', 'country', [WC, WA]);
  add('2 July 2026', 'The last goal for Portugal', 'A penalty in a 2-1 win over Croatia in Toronto. It is number 146.', 'country', [WC, WA]);
  add('6 July 2026', 'Out against Spain', 'A goal in added time ends his last World Cup.', 'setback', [WC]);
  add('11 August 2026', 'Married in Cascais', 'He and Georgina Rodriguez marry in a small ceremony.', 'life', ['https://www.cnn.com/2026/08/12/sport/cristiano-ronaldo-georgina-rodriguez-wedding-scli-intl']);
  add('24 September 2026', 'The last match for Portugal', 'Cap 234, a 1-0 win over Wales. He goes off in the 67th minute.', 'country', [WC, SKY_RET]);
  add('30 September 2026', 'He leaves the camp', 'Left on the bench, he goes home before the next match. He apologises within days, and in October he is fined and banned for 30 days.', 'setback', [WC, ESPN_RET]);
  add('23 October 2026', 'The disputed goal', 'The league gives him a goal at Al Faisaly. The data company Opta does not. The two counts part here.', 'club', [SKY_990]);
  add('5 November 2026', 'Goodbye to the red shirt', 'He retires from the national team after 234 matches and 146 goals, both world records for men.', 'country', [SKY_RET, 'https://www.fourfourtwo.com/person/player/cristiano-ronaldos-retirement-statement-in-full-portugal-star-bids-farewell-to-international-football']);
  add('16 December 2026', 'Nine to go', 'Two goals at Al Fayha make it 991 by most counts and 990 by Opta.', 'club', [SKY_990, 'https://thenationalnews.com/sport/2026/12/17/cristiano-ronaldo-into-the-990s-al-nassr-star-hits-home-straight-in-race-to-1000-goals']);
  add('23 December 2026', 'One more final', 'Al Nassr meet Al Ahli in Kuwait City for the Super Cup. This page was written before the result was known.', 'club', ['https://www.arabnews.com/sport/can-ronaldo-end-his-saudi-super-cup-curse-3017423', N2627]);

  /* keep the whole list in year order, whichever life file loads first */
  L.timeline = L.timeline.map(function (t, i) { return { t: t, i: i }; })
    .sort(function (a, b) { return a.t.y - b.t.y || a.i - b.i; })
    .map(function (o) { return o.t; });

  /* ---------------------------------------------------------------- narration, 40 to 70 words each */

  var N = L.narration;
  N['united-in'] = 'Manchester, August 2003. A new boy arrives, with quick feet and too many tricks. He is eighteen. They hand him the number seven, the shirt of George Best and David Beckham. The tackles are hard and the crowd is not patient. Over the next six years he will lose his father, find his strength, and become the best player in the world.';
  N['united-out'] = 'Six seasons. Three league titles, one Champions League, one Ballon d\'Or. The boy who fell over too easily is now the man everybody fears. He says Alex Ferguson was a father to him in football. But he has another dream, and it is dressed in white. In the summer of 2009, Madrid pays more for him than anyone had ever paid.';
  N['madrid-in'] = 'Madrid, July 2009. About eighty thousand people have come to a stadium with no match to watch. They want to see one man walk up some steps. Across the country, in Barcelona, plays a small Argentine named Lionel Messi. For nine years these two will push each other to numbers that nobody thought were possible.';
  N['madrid-out'] = 'Four hundred and fifty goals in four hundred and thirty-eight matches. Four Champions Leagues in five years. There were boos too, and red cards, and nights when Barcelona were simply better. Now he is thirty-three and he asks to leave. In an open letter he thanks the club and its fans. The next stop is Turin.';
  N['juventus-in'] = 'Turin, 2018. A few months ago he scored here with an overhead kick, and the home fans stood up to applaud. Now he is theirs. Juventus win the league almost every year. What they want is the Champions League, and they have paid about a hundred million euros for the man who seems to own it.';
  N['juventus-out'] = 'He gave Juventus a hundred and one goals, two league titles and an Italian Cup. In Europe it ended early each time, against Ajax, Lyon and Porto. In the middle of it all the world fell silent, and he played in empty stadiums. In August 2021 he says goodbye. An old song is waiting for him in Manchester.';
  N['return-in'] = 'September 2021. Old Trafford is full again after the pandemic, and the number seven is back on his shoulders. He scores twice on his first afternoon. For one day it feels as if no time has passed. But twelve years have passed. The club has changed, he is thirty-six, and one happy afternoon cannot repair a season.';
  N['return-out'] = 'It ends with a television interview and a short statement. He says the club has let him down. The club says goodbye. Some fans take his side and others never forgive him. He scored twenty-seven goals in the second spell, and lived through the hardest month of his family life. Now, at thirty-seven, he has no club.';
  N['portugal-in'] = 'There is one shirt he never had to choose. He wore it first in August 2003, coming on for Luis Figo, with the whole road ahead of him. In it he will cry after a lost final at home, and cry again when a final is won without him on the pitch. This is the longest story of all. It lasts twenty-three years.';
  N['portugal-out'] = 'Two hundred and thirty-four matches. One hundred and forty-six goals. No man has more of either. The end was not smooth. He left a training camp in anger, said sorry, and served a ban. Then, on the fifth of November 2026, he gave the armband back. In his goodbye he said that football is about people.';
  N['nassr-in'] = 'Riyadh, January 2023. A stadium in yellow and blue, far from the cities that made him famous. Some say he came only for the money, and the money is enormous. Others say he opened a door, because many stars followed. He is thirty-seven when he arrives. He has won almost everything a player can win. Here he will have to wait.';
  N['nassr-out'] = 'In May 2026 the league title came at last, on the final day, with two goals from him. In December he stands at nine hundred and ninety-one, or nine hundred and ninety if you trust a different count. He is forty-one. His contract ends next summer, and he has hinted that this season may be his last. The thousand is close. It is not promised.';
  N['mindset-in'] = 'Before the goals there is the work. An ice bath at three in the morning. A trick tried slowly, again and again, after the others have gone in. A manager shouting that it is time to stop. We cannot know what he thinks when he is alone. But the people who trained with him have told us what they saw, year after year.';
  N['mindset-out'] = 'There is no secret here, and no magic food. There is practice, rest, water, sleep, and the same things done again the next day. He also failed, lost his temper and was laughed at. He came back to training anyway. You may never play in a big stadium. But the habit of going back is open to everyone.';
  N['family-in'] = 'Behind every number there is a kitchen table. A father who looked after the kit at a small club. A mother who worked long days for four children. A brother and two sisters on a steep street in Funchal. Before you count the trophies, sit down with them for a moment. This is where the story really begins.';
  N['family-out'] = 'His father saw the first steps but not the great years. His mother saw almost all of it. There has been illness in this family, and loss, and long periods apart. There have also been births, a wedding by the sea, and a son who plays football too. The boy who left home at twelve now has a home of his own.';
  N['final-in'] = 'Come back to the beginning. A small island in the Atlantic, a steep street, a boy with a ball. He was a son and a brother, and then a child alone in Lisbon who cried on the telephone. He was the teenager nobody could kick out of the game. Walk with him one last time, from the first wall to the last stadium.';
  N['final-out'] = 'A boy from Madeira. A son who lost his father too soon. A captain, a team-mate, a father of five. He won almost everything, and he also fell, shouted, wept and began again. Tonight, in December 2026, he is forty-one and still playing. The last page is empty. Wherever you are, somebody is kicking a ball against a wall.';

  /* ---------------------------------------------------------------- people. An id that is already there is left alone. */

  function who(id, name, role, text, src) {
    for (var i = 0; i < L.people.length; i++) { if (L.people[i].id === id) { return; } }
    L.people.push({ id: id, name: name, role: role, text: text, src: src });
  }

  who('dolores', 'Dolores Aveiro', 'Mother', 'She raised four children in Funchal and worked as a cook and a cleaner. She has spoken in public about her illnesses, breast cancer and a stroke in 2020, and she recovered.', [W, 'https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke']);
  who('dinis', 'Dinis Aveiro', 'Father', 'He was a gardener and looked after the kit at the club Andorinha. He died in September 2005, when Cristiano was 20.', [W, 'https://www.sbs.com.au/sport/article/i-didnt-expect-to-cry-ronaldo-breaks-down-after-seeing-footage-of-father/6l7ciu9l4']);
  who('hugo', 'Hugo Aveiro', 'Brother', 'The older brother. He came through an addiction with the help of the family, and later ran the museum in Funchal.', ['https://www.republicworld.com/sports/football/cristiano-ronaldo-covered-costs-for-brother-in-rehab-for-drinking-drugs-issue/?amp=1', 'https://generationvoyage.fr/attraction/musee-cr7-madere/']);
  who('elma', 'Elma Aveiro', 'Sister', 'The eldest of the four children. Cristiano is the youngest.', [W]);
  who('katia', 'Katia Aveiro', 'Sister', 'The second of his two older sisters. She has defended him in public.', [W, 'https://gulfnews.com/sport/football/cristiano-ronaldos-sister-clarifies-on-his-absence-at-diogo-jotas-funeral-1.500188367']);
  who('georgina', 'Georgina Rodriguez', 'Wife', 'They met in Madrid in 2016, when she worked in a shop. They married in Cascais on 11 August 2026.', [W, 'https://www.cnn.com/2026/08/12/sport/cristiano-ronaldo-georgina-rodriguez-wedding-scli-intl']);
  who('children', 'His children', 'Family', 'He has five. The eldest, Cristiano Junior, was born in 2010 and plays football. The others are still young, so this game does not name them.', [W]);
  who('ferguson', 'Alex Ferguson', 'Manager, Manchester United', 'He signed him at 18 and led him for six years. Ronaldo calls him his father in football. Ferguson calls him the most gifted player he managed.', ['https://africa.espn.com/football/story/_/id/37437490/cristiano-ronaldo-calls-alex-ferguson-football-father', 'https://www.football-espana.net/2013/10/22/ferguson-ronaldo-the-best-ive-had']);
  who('queiroz', 'Carlos Queiroz', 'Assistant manager at United, later coach of Portugal', 'He worked beside Ferguson in Manchester. As coach of Portugal he made Ronaldo permanent captain in July 2008.', [WC, 'https://en.wikipedia.org/wiki/Carlos_Queiroz']);
  who('meulensteen', 'Rene Meulensteen', 'Skills coach, Manchester United', 'In 2007 he worked with him alone on finishing. He says he told him to aim for 40 goals in a season.', ['https://www.goal.com/en/news/former-man-utd-coach-meulensteen-reveals-how-he-helped-take/chko94j755sr1n17wrtn9o2mj']);
  who('clegg', 'Mick Clegg', 'Power coach, Manchester United', 'He ran the gym at United from 2003 to 2009, in Ronaldo\'s first spell. He says he never saw an athlete work harder.', ['https://www.goal.com/en/news/why-you-can-t-copy-ronaldo-man-utd-gym-routine/blt1be246777560624a']);
  who('rooney', 'Wayne Rooney', 'Team-mate, Manchester United', 'They were on opposite sides on the day of the 2006 red card. Then they won three league titles in a row together.', ['https://www.khaleejtimes.com/sport/football/ronaldo-wink-was-nothing-i-was-wrong-rooney-on-2006-wc-saga', WC]);
  who('evra', 'Patrice Evra', 'Team-mate, Manchester United', 'He tells the story of the lunch with plain chicken and water that turned into another training session.', ['https://www.irishtimes.com/sport/soccer/international/from-russia-with-love-don-t-evra-go-to-lunch-at-ronaldo-s-gaff-1.3537784']);
  who('mourinho', 'Jose Mourinho', 'Coach, Real Madrid 2010 to 2013', 'With him Madrid won the Spanish Cup in 2011 and the league with 100 points in 2012.', [W, WC]);
  who('ancelotti', 'Carlo Ancelotti', 'Coach, Real Madrid 2013 to 2015', 'He won the tenth European Cup with this team. He is the one who told the story of the ice baths at three in the morning.', ['https://www.skysports.com/football/news/11835/10064342/cristiano-ronaldo-would-take-ice-baths-at-3am-says-carlo-ancelotti']);
  who('zidane', 'Zinedine Zidane', 'Coach, Real Madrid 2016 to 2018', 'They won three Champions Leagues in a row. The two agreed that Ronaldo should rest more, so that he was fresh in spring.', ['https://www.fourfourtwo.com/news/ronaldo-agreed-he-needed-more-rest-says-zidane', W]);
  who('benzema', 'Karim Benzema', 'Team-mate, Real Madrid', 'He came to Madrid in the same summer and played beside him for nine years. With Gareth Bale they were called the BBC. In 2023 he moved to the Saudi league too.', [WC, 'https://en.wikipedia.org/wiki/Karim_Benzema']);
  who('ramos', 'Sergio Ramos', 'Team-mate, Real Madrid', 'The defender whose late header saved the 2014 final in Lisbon. They won four Champions Leagues together.', ['https://en.wikipedia.org/wiki/Sergio_Ramos', WC]);
  who('marcelo', 'Marcelo', 'Team-mate, Real Madrid', 'The left back who played behind him on the same side of the pitch for nine seasons.', ['https://en.wikipedia.org/wiki/Marcelo_(footballer,_born_1988)']);
  who('pepe', 'Pepe', 'Team-mate, Real Madrid and Portugal', 'He was with him in club and country for many years. Both played at Euro 2024, Pepe at 41 and Ronaldo at 39.', ['https://en.wikipedia.org/wiki/Pepe_(footballer,_born_1983)', WC]);
  who('messi', 'Lionel Messi', 'Rival', 'Between 2008 and 2017 the two shared every Ballon d\'Or, five each. They last met in an official match in December 2020.', ['https://en.wikipedia.org/wiki/Messi%E2%80%93Ronaldo_rivalry']);
  who('allegri', 'Massimiliano Allegri', 'Coach, Juventus', 'He was in charge for the first season and again on the day in August 2021 when he said Ronaldo wanted to go.', ['https://juventus.com/en/news/articles/allegri-s-press-conference-recapped', WC]);
  who('tenhag', 'Erik ten Hag', 'Manager, Manchester United 2022', 'He put him on the bench and dropped him after he refused to come on. Ronaldo criticised him in the interview that ended his time there.', ['https://www.skysports.com/football/news/11667/12726200/ten-hag-ronaldo-refused-to-come-on-vs-spurs-i-have-to-set-standards', WC]);
  who('scolari', 'Luiz Felipe Scolari', 'Coach, Portugal 2003 to 2008', 'He gave him his first cap. In September 2005 he was the one who told him that his father had died.', ['https://www.football365.com/news/scolari-reveals-ronaldo-connection-man-utd-portugal-father-died', 'https://en.wikipedia.org/wiki/Luiz_Felipe_Scolari']);
  who('figo', 'Luis Figo', 'Team-mate, Portugal', 'The star before him. Ronaldo replaced him in his first match, and passed his record for caps in 2016.', [WC]);
  who('santos-coach', 'Fernando Santos', 'Coach, Portugal 2014 to 2022', 'They won the 2016 European Championship and the 2019 Nations League. In Qatar he left him on the bench.', ['https://www.npr.org/2022/12/06/1141034864/world-cup-portugal-switzerland-quarterfinals', WC]);
  who('eder', 'Eder', 'Team-mate, Portugal', 'He scored the goal that won Euro 2016. He says Ronaldo had told him he would.', ['https://www.espn.com/soccer/story/37451959/']);
  who('martinez', 'Roberto Martinez', 'Coach, Portugal 2023 to 2026', 'He kept Ronaldo in the team after Qatar. They won the 2025 Nations League and went to the 2026 World Cup.', [WC, 'https://en.wikipedia.org/wiki/Roberto_Mart%C3%ADnez']);
  who('jesus', 'Jorge Jesus', 'Coach, Al Nassr and then Portugal', 'He won the Saudi title with him in May 2026. That autumn, as coach of Portugal, he left him on the bench, and the two fell out.', [WC, ESPN_RET]);
  who('postecoglou', 'Ange Postecoglou', 'Coach, Al Nassr since July 2026', 'The Australian took over the champions. After the match at Al Fayha he said Ronaldo is still hungry for goals and works every day.', ['https://www.irishtimes.com/sport/soccer/2026/07/03/ange-postecoglou-appointed-al-nassr-head-coach-on-two-year-deal/', 'https://thenationalnews.com/sport/2026/12/17/cristiano-ronaldo-into-the-990s-al-nassr-star-hits-home-straight-in-race-to-1000-goals']);
  who('felix', 'Joao Felix', 'Team-mate, Al Nassr and Portugal', 'He joined Al Nassr in 2025 and was named player of the season in the year they won the league.', ['https://en.wikipedia.org/wiki/Jo%C3%A3o_F%C3%A9lix']);
  who('mane', 'Sadio Mane', 'Team-mate, Al Nassr', 'The Senegal forward came in 2023, one of the players who followed Ronaldo to the Saudi league.', [WC, N2627]);
  who('semedo', 'Jose Semedo', 'Friend', 'A friend from the youth teams of Sporting. In July 2025 he became acting head of Al Nassr.', ['https://www.saudigazette.com.sa/article/653532/Sports/Al-Nassr-appoints-Jos-eacute-Semedo-as-acting-CEO']);
  who('mendes', 'Jorge Mendes', 'Former agent', 'The Portuguese agent who was at his side for the big transfers, up to his last summer in Manchester.', [WC]);
  who('martunis', 'Martunis', 'Survivor of the 2004 tsunami', 'A boy from Aceh in Indonesia, found alive in a Portugal shirt. Ronaldo visited him in 2005. He later trained with Sporting.', ['https://blogs.savethechildren.org.uk/2015/07/tsunami-survivor-martunis-signs-to-sporting-lisbon-11-years-after-we-reunited-him-with-his-family/', W]);
})();
