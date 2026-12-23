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
      { id: 'united-bus', date: '6 August 2003', title: 'The team bus waited',
        text: 'Sporting had just beaten United 3-1 in Lisbon. The visiting players could talk about only one opponent. Rio Ferdinand wrote that the team waited on the bus for ages, hoping the club was inside signing him. Alex Ferguson said his players pressed him to do it. Within a week it was done.',
        src: ['https://www.uefa.com/uefachampionsleague/news/newsid=89746.html', 'https://www.skysports.com/football/news/11096/10649287/the-game-that-made-ronaldo'] },
      { id: 'united-rough', date: '2003 to 2006', title: 'No free kicks in training',
        text: 'Ronaldo went down easily, and opponents knew it. Former goalkeeping coach Tony Coton says Ferguson told his staff to ignore fouls on him in practice matches. The tackles came in and play went on. The aim was to make him tougher and to make him pass the ball sooner.',
        src: ['https://africa.espn.com/football/story/_/id/37531925/alex-ferguson-let-cristiano-ronaldo-get-kicked-roy-keane-man-united', 'https://www.fourfourtwo.com/us/news/walter-smith-cristiano-ronaldo-man-utd-training-fouls-no-free-kicks'] },
      { id: 'united-boos', date: 'Summer 2006', title: 'Booed all over England',
        text: 'After the World Cup, many England fans blamed him for the red card of his team-mate Wayne Rooney. He said he could not go back to Manchester. Ferguson went to Portugal and talked him into staying. Opposing crowds booed him all season. Rooney has said there was no real problem between them.',
        src: ['https://www.fourfourtwo.com/features/year-zero-making-cristiano-ronaldo-manchester-united-200607', 'https://www.goal.com/en/news/how-ferguson-dealt-with-ronaldo-rooney-wink-man-utd/1gu98vtc19l4v1rrebcfgd0gjq', WC] },
      { id: 'united-forty', date: 'Autumn 2007', title: 'Thirty? Why not forty?',
        text: 'A red card at Portsmouth kept him out for three matches. Coach Rene Meulensteen used the time for lessons in front of goal. He says Ronaldo aimed for 30 goals and he answered that it should be 40. Fewer beautiful goals, more goals. Ronaldo finished that season with 42.',
        src: ['https://www.joe.co.uk/sport/former-coach-reveals-how-he-turned-cristiano-ronaldo-into-a-forward-who-gets-40-goals-a-season-138773', 'https://www.goal.com/en/news/former-man-utd-coach-meulensteen-reveals-how-he-helped-take/chko94j755sr1n17wrtn9o2mj'] },
      { id: 'united-tempers', date: '2006 to 2008', title: 'The other side of him',
        text: 'He could lose his head. He was sent off in the Manchester derby in January 2006 after kicking out at Andy Cole. He was sent off at Portsmouth in 2007 for putting his head into an opponent, and in another derby in 2008. UEFA also banned him once for a rude gesture at Benfica fans.',
        src: [REDS, WC] },
      { id: 'united-record', date: '19 March 2008', title: 'Past George Best',
        text: 'He wore the captain\'s armband for United for the first time, at home to Bolton, and scored both goals in a 2-0 win. They took him to 33 for the season. George Best had scored 32 in 1967-68. Two months earlier he had scored his first hat-trick for the club, against Newcastle.',
        src: [WC] },
      { id: 'united-porto', date: '15 April 2009', title: 'From forty yards',
        text: 'United had drawn 2-2 with Porto at home and needed a goal in Portugal. After six minutes he hit the ball from about 40 yards and it flew in. United won 1-0 and went through. At the end of the year it won the first Puskas Award, the FIFA prize for the best goal.',
        src: ['https://en.wikipedia.org/wiki/FIFA_Pusk%C3%A1s_Award', WC] },
      { id: 'united-rome', date: '27 May 2009', title: 'The last game in red',
        text: 'United reached a second Champions League final in a row, in Rome. Barcelona won 2-0 and Lionel Messi scored the second goal. It was Ronaldo\'s last match of that first spell. Two weeks later United accepted a world-record offer from Real Madrid.',
        src: ['https://en.wikipedia.org/wiki/2009_UEFA_Champions_League_final', W] }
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
        text: 'Madrid went to Barcelona four points ahead with a few games left. At 1-1 Mesut Ozil sent him through, and he went round the goalkeeper and scored. He ran to the crowd and signalled for calm. Madrid won 2-1 and took the league with 100 points, a record.',
        src: ['https://citizen.co.za/sport/soccer/world-soccer/on-this-day-in-laliga-history-21-april', 'https://uefa.com/news-media/news/01fc-0e7de7befdfa-6269572b25f9-1000--clasico-win-fuels-ronaldo-s-hunger-for-more', WC] },
      { id: 'madrid-oldtrafford', date: '5 March 2013', title: 'He did not celebrate',
        text: 'The Champions League draw sent him back to Old Trafford for the first time. He scored the winner in a 2-1 victory that put United out. He held up his hands and did not celebrate, out of respect for his old club. He had also scored in the first match in Madrid.',
        src: [WC] },
      { id: 'madrid-siu', date: '7 August 2013', title: 'Where the jump came from',
        text: 'He scored against Chelsea in a summer tournament in the United States, ran, jumped, turned in the air and landed with his arms wide. He shouted "Si", which means yes. He later said it simply felt natural and he did not know where it came from. It became his signature.',
        src: [W] },
      { id: 'madrid-knee', date: 'May 2014', title: 'Playing hurt in Lisbon',
        text: 'Knee and thigh trouble kept him out of the Spanish cup final that spring. He played in the Champions League final in Lisbon against medical advice. He later said: "In your life you do not win without sacrifices". Madrid won, but he paid for it at the World Cup a month later.',
        src: [WC] },
      { id: 'madrid-wolfsburg', date: '12 April 2016', title: 'Three to turn it round',
        text: 'Madrid had lost 2-0 in Germany and looked close to going out in the quarter-finals. At home to Wolfsburg he scored twice in two minutes early on. With 13 minutes left he curled in a free kick for his third. Madrid won 3-0 and went on to win the cup.',
        src: ['https://www.skysports.com/football/news/11835/10240838/real-madrid-3-0-wolfsburg-cristiano-ronaldo-hits-hat-trick-as-real-reach-semi-finals', 'https://thescore.com/liga/news/1006074'] },
      { id: 'madrid-push', date: '13 August 2017', title: 'A hand on the referee',
        text: 'He came on in the Super Cup at Barcelona, scored, took his shirt off and was booked. Minutes later he was booked again for diving and sent off. He pushed the referee in the back and was banned for five matches. It was one of six red cards in his Madrid years.',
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
        text: 'He waited four matches for his first goal in Italy, then scored two against Sassuolo. Three days later came his first Champions League match for Juventus, in Valencia. He was sent off in the 29th minute after a clash with Jeison Murillo, and he left the pitch in tears. Juventus still won 2-0.',
        src: [WC, REDS] },
      { id: 'juventus-header', date: '18 December 2019', title: 'Higher than the crossbar',
        text: 'Against Sampdoria a cross came in from the left. He jumped before the defender did and seemed to hang in the air. His head met the ball at a reported 2.56 metres, above the height of the crossbar. The header won the match 2-1. He was 34.',
        src: [WC] },
      { id: 'juventus-lockdown', date: 'Spring 2020', title: 'Football stops',
        text: 'His mother had a stroke in March 2020 and he flew home to Madeira to see her. Days later the pandemic stopped football in Italy, and he stayed on the island with his family. When the league came back that summer he kept scoring, and Juventus won the title again.',
        src: ['https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke', WC] },
      { id: 'juventus-campnou', date: '8 December 2020', title: 'Two penalties against Messi',
        text: 'Because of the pandemic there were no fans at the Camp Nou. He scored two penalties and Juventus beat Barcelona 3-0 to finish top of their group. Messi played the whole match and did not score. It was the first time they had met in the Champions League since 2011.',
        src: ['https://en.wikipedia.org/wiki/Messi%E2%80%93Ronaldo_rivalry'] },
      { id: 'juventus-hundred', date: '12 May 2021', title: 'A hundred in three countries',
        text: 'A goal against Sassuolo was his 100th for Juventus, in his 131st game. Nobody had reached it faster for the club. He had now scored 100 for clubs in England, Spain and Italy. Juventus finished fourth in the league that year and won the Italian Cup a week later.',
        src: [WC] },
      { id: 'juventus-bench', date: 'August 2021', title: 'On the bench in Udine',
        text: 'The new season began at Udinese and he was a substitute. He headed in a late goal and it was ruled out for a tight offside. Five days later coach Massimiliano Allegri said Ronaldo had told him he no longer planned to play for Juventus. That day United announced a deal.',
        src: [WC] }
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
      { id: 'return-announce', date: '27 August 2021', title: 'One day of rumours',
        text: 'For a day the papers said he was going to Manchester City. Then United announced him. The first fee was about 13 million pounds. Edinson Cavani gave up the number 7 shirt and moved to 21 so that he could have it back. The club said shirt sales broke records.',
        src: [WC] },
      { id: 'return-late', date: 'Autumn 2021', title: 'Late, and late again',
        text: 'United were poor that autumn, but he kept saving them in Europe. He beat Villarreal with a goal in added time on the night he set a new record for Champions League games. Then he headed a late winner against Atalanta, and scored twice in the return match in Italy.',
        src: [WC] },
      { id: 'return-800', date: '2 December 2021', title: 'Eight hundred',
        text: 'Two goals against Arsenal took him past 800 for clubs and country. United had sacked manager Ole Gunnar Solskjaer eleven days before, and Ralf Rangnick was about to begin. After the new year he went two months without a goal, his longest wait since 2010.',
        src: [WC] },
      { id: 'return-phone', date: '9 April 2022', title: 'The broken phone',
        text: 'Walking off after a defeat at Everton, he knocked a phone out of the hand of a 14-year-old fan. He apologised the same day. The police gave him a caution. Months later the Football Association banned him for two matches and fined him 50,000 pounds.',
        src: ['https://www.skysports.com/football/news/11095/12675286/ronaldo-cautioned-by-police-for-appearing-to-slap-boys-phone-out-of-his-hand', 'https://uk.sports.yahoo.com/news/cristiano-ronaldo-banned-fined-fa-134206148.html'] },
      { id: 'return-hundred', date: 'April 2022', title: 'A hundred in the league',
        text: 'He scored three against Norwich on 16 April. It was a hard month for him and his family, told in another chapter. A week later, at Arsenal, he scored his 100th Premier League goal and pointed to the sky. United\'s players and fans voted for the best of the season, and he won the club award.',
        src: [WC] },
      { id: 'return-700', date: '9 October 2022', title: 'Seven hundred for clubs',
        text: 'He started on the bench again, at Everton. He came on in the first half when Anthony Martial was hurt, and he scored the winner in a 2-1 victory. It was his 700th goal in club football. Ten days later he refused to come on against Tottenham.',
        src: [WC, 'https://www.skysports.com/football/news/11667/12726200/ten-hag-ronaldo-refused-to-come-on-vs-spurs-i-have-to-set-standards'] }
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
        src: [WC] },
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
        src: ['https://www.npr.org/2022/12/06/1141034864/world-cup-portugal-switzerland-quarterfinals', WC] },
      { id: 'portugal-slovenia', date: '1 July 2024', title: 'Missed, wept, scored',
        text: 'In extra time against Slovenia at the European Championship his penalty was saved by Jan Oblak. He broke down in front of his team-mates. In the shoot-out he went first, scored, and held up his hands to say sorry to the fans. Goalkeeper Diogo Costa saved all three Slovenian kicks.',
        src: ['https://global.espn.com/football/story/_/id/40476624/euro-2024-cristiano-ronaldo-tears-missed-penalty-portugal', 'https://abcnews.go.com/Sports/wireStory/epic-penalties-drama-ronaldo-ends-portugal-beating-slovenia-111594863'] },
      { id: 'portugal-dublin', date: '13 November 2025', title: 'Red in Dublin',
        text: 'Portugal were losing 2-0 in Ireland when he swung an elbow into the back of Dara O\'Shea. It was his first red card in more than 220 matches for Portugal. FIFA gave him a three-match ban but suspended two of the matches for a year, so he could start the World Cup.',
        src: [REDS, WC] },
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
        text: 'Rival fans often sing Messi\'s name at him. After a win over Al Shabab he made a rude gesture towards them, and he was banned for one match. In April he was sent off in the Super Cup semi-final against Al Hilal for using an elbow. Al Nassr lost 2-1.',
        src: [WC, REDS] },
      { id: 'nassr-finals', date: '2024 to 2026', title: 'The finals that got away',
        text: 'Al Nassr kept losing finals. Al Hilal won the 2024 King\'s Cup on penalties, and he left the pitch in tears. They lost the Super Cup finals of 2024 and 2025. In May 2026 Gamba Osaka of Japan beat them 1-0 in Riyadh in the AFC Champions League Two final.',
        src: ['https://saudigazette.com.sa/article/661403/sports/ronaldo-denied-asian-glory-as-al-nassr-lose-final-to-gamba-osaka', 'https://en.wikipedia.org/wiki/2025_Saudi_Super_Cup_final', WC] },
      { id: 'nassr-hundred', date: 'Summer 2025', title: 'Two more years',
        text: 'After a season without a trophy he hinted that he might leave. On 26 June 2025 he signed until 2027 instead. In August he scored his 100th goal for Al Nassr, a penalty in the Super Cup final. No other player has scored 100 for four different clubs.',
        src: [WC, W] },
      { id: 'nassr-overhead', date: 'November 2025', title: 'Another overhead kick',
        text: 'Seven years after Turin, he did it again. In added time against Al Khaleej a cross came in behind him, and he hit it over his shoulder into the net. Al Nassr won 4-1. Saudi league fans later voted it the goal of the season. He was 40.',
        src: [WC] },
      { id: 'nassr-spring', date: 'Spring 2026', title: 'The chase for the title',
        text: 'He tore a hamstring at the end of February and missed about a month. He came back in April with two goals against Al Najma. On 7 May he reached 100 goals in the Saudi league. The title was won on the last day, five days after the lost final in Riyadh.',
        src: [WC, N2526] },
      { id: 'nassr-autumn', date: 'August to December 2026', title: 'A new coach, the same scorer',
        text: 'Ange Postecoglou took over in the summer. By 20 December Ronaldo had 15 goals in 20 games, more than anyone else at the club. They include three in 15 minutes against Al Kholood. His team-mates Joao Felix and Sadio Mane scored the goals that took Al Nassr to the Super Cup final.',
        src: [N2627, W] },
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
        text: 'Former team-mate Nicky Butt says that while the others ate lunch, Ferguson would shout at Ronaldo to come in. Ferguson has said he practised free kicks after every session. Once, in heavy rain before a match with Arsenal, he was told to stop because the pitch was too soft.',
        src: ['https://www.goal.com/en-my/news/ronaldo-dragged-off-training-pitch-ferguson-butt-man-utd/14ht3i8jd1x6f1uajnln1aobt9', 'https://www.inkl.com/news/cristiano-ronaldo-was-ordered-off-man-utd-training-pitch-by-irate-sir-alex-ferguson'] },
      { id: 'mindset-gym', date: 'Manchester, 2003 to 2009', title: 'Behind the hill',
        text: 'Mick Clegg was the power coach at United. He says Ronaldo wanted to be the best in the world and planned his work in the gym around it. Some days he took a ball behind a small hill at the far side of the training ground, so nobody would see him make mistakes.',
        src: ['https://fourfourtwo.com/performance/training/cristiano-ronaldos-training-secrets', 'https://www.goal.com/en/news/why-you-can-t-copy-ronaldo-man-utd-gym-routine/blt1be246777560624a'] },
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
      { id: 'mindset-critics', date: '2011 to 2016', title: 'Boos as fuel',
        text: 'He was whistled away from home and sometimes by Madrid\'s own fans. He told one magazine that he needs his haters because they helped him achieve what he has. He has also said that he is the first to know when he has made a mistake, and that he sometimes regrets his reactions.',
        src: ['https://www.fourfourtwo.com/news/cristiano-ronaldo-i-need-my-haters', 'https://www.thedailystar.net/sports/arrogance-part-my-success-ronaldo-195481?amp'] },
      { id: 'mindset-change', date: '2003 to 2026', title: 'Three players in one career',
        text: 'He began as a winger who dribbled. At Madrid he ran in from the left and scored. In his thirties he ran less, stayed near the goal and lived on his timing. Coaches from Ancelotti to Zinedine Zidane helped him change, and Zidane also rested him more often.',
        src: [W] }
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
        text: 'Dolores Aveiro has spoken in public about having breast cancer twice. She was first treated in Funchal in 2007, and Ronaldo later gave money to that hospital for a cancer centre. In March 2020 she had a stroke. He flew home, and she recovered. She has followed him from stadium to stadium.',
        src: ['https://www.skysports.com/football/news/11854/11948833/cristiano-ronaldo-flies-to-portugal-after-mother-suffers-stroke', 'https://standardmedia.co.ke/entertainment/article/2001312418/cristiano-ronaldo-s-mum-fighting-for-life-after-breast-cancer-diagnosis', W] },
      { id: 'family-siblings', date: 'All his life', title: 'Hugo, Elma and Katia',
        text: 'He is the youngest of four. His brother Hugo has spoken in public about his fight with addiction. Ronaldo helped pay for his treatment, and Hugo later ran the family museum in Funchal. Katia became a singer, and Elma has worked in the family business. A popular tale about a final promised to Hugo was denied.',
        src: ['https://bleacherreport.com/articles/2739420-in-the-shadow-of-legends-brothers-of-footballs-biggest-stars-find-fame-costly', 'https://www.livesoccertv.com/news/10138/fake-story-behind-ronaldo-s-viral-champions-league-final-hug-falsified-twice/'] },
      { id: 'family-children', date: '2010 to 2026', title: 'A father of five',
        text: 'His first son, Cristiano Junior, was born in June 2010. Four more children followed between 2017 and 2022. He met Georgina Rodriguez in Madrid in 2016, when she worked in a shop. They married in a small ceremony in Cascais on 11 August 2026, with the children there.',
        src: [W, 'https://www.cnn.com/2026/08/12/sport/cristiano-ronaldo-georgina-rodriguez-wedding-scli-intl'] },
      { id: 'family-loss', date: '18 April 2022', title: 'A loss',
        text: 'In April 2022 Cristiano and Georgina shared the news that their baby son had died, while his twin sister lived. They asked for privacy, and the next day the crowd at Liverpool, his old rivals, stood and applauded for a minute in support of the family.',
        src: ['https://www.npr.org/2022/04/18/1093402862/cristiano-ronaldo-newborn-son-has-died', W] },
      { id: 'family-ferguson', date: '2003 to today', title: 'His football father',
        text: 'Ronaldo has called Alex Ferguson his father in football. He has often told how, when his own father was in hospital, Ferguson let him leave in the middle of the season for as long as he needed. Ferguson, for his part, has called him the best player he managed.',
        src: ['https://africa.espn.com/football/story/_/id/37437490/cristiano-ronaldo-calls-alex-ferguson-football-father', 'https://www.manutd.com/en/news/detail/cristiano-ronaldo-says-timeless-gesture-from-sir-alex-ferguson-was-their-greatest-moment'] },
      { id: 'family-giving', date: '2005 to today', title: 'Giving, and a story to check',
        text: 'In 2005 he visited Martunis, a boy who survived the tsunami in Indonesia wearing a Portugal shirt. He gives blood, and says that is why he has no tattoos. Not every tale is true. The charity Save the Children denied that he gave five million pounds after the Nepal earthquake.',
        src: ['https://blogs.savethechildren.org.uk/2015/07/tsunami-survivor-martunis-signs-to-sporting-lisbon-11-years-after-we-reunited-him-with-his-family/', 'https://bleacherreport.com/articles/2581682-cristiano-ronaldo-fronts-campaign-to-encourage-young-people-to-give-blood', 'https://www.si.com/soccer/2015/05/12/cristiano-ronaldo-charity-nepal-earthquake-donation'] }
    ]
  };

  /* ---------------------------------------------------------------- timeline, narration and people: see below */
})();
