/* Find the Thief: places. The host picks a place when creating the room; the secret (T1–T15) is random.
   Each place: roles [name, habit, clue], 15 topics (the secret innocents know), 12 questions [question, answer hint],
   and txt: texts that differ from the office version. Habits are written without "you": everyone sees them.
   The office is the original game in texts.js (THIEF.roles, THIEF.topics, THIEF.questions). */
THIEF.places = {
  office: { roles: THIEF.roles, topics: THIEF.topics, questions: THIEF.questions, txt: {} },

  /* ---------- ✈️ Plane ---------- */
  plane: {
    txt: {
      ky: {
        story: 'Бишкектен түнкү рейс. Учуунун ортосунда салондо жарык өчүп калды. Жарык күйгөндө бизнес-класстагы жүргүнчүнүн жүк текчесинен алтын сааты жоголуп кетти. Учак али асманда, демек ууру бортто.',
        innocentText: 'Сиз билетти чынчылдык менен алгансыз жана учак кайда учуп баратканын билесиз. Рейс учуп бараткан жер:',
        thiefText: 'Сиз учакка бөтөн билет менен кирип, саатты уурдадыңыз. Рейс кайда учуп баратканын билбейсиз. Сизге калп айтууга болот.',
        rules3: 'Калп айтпаңыз, жооп бербесеңиз болот · Шаарды түз айтпаңыз · Кыска жооп ууру дегенди билдирбейт',
        lastChance: 'Уурунун акыркы мүмкүнчүлүгү: рейс кайда учуп баратканын тап',
        guessTopic: 'Рейс кайда учуп баратат?', pickTopic: 'Рейс кайда учуп баратат?',
        guessRight: 'Ууру рейс кайда учуп баратканын тапты!', topicWas: 'Рейс учуп бараткан жер:',
        thiefMissed: '{name} ууру экен, бирок шаарды таба алган жок!', thiefHit: '{name} ууру экен жана шаарды тапты!'
      },
      ru: {
        story: 'Ночной рейс из Бишкека. Посреди полёта в салоне погас свет. Когда свет включили, у пассажира бизнес-класса с багажной полки пропали золотые часы. Самолёт ещё в небе, значит вор на борту.',
        innocentText: 'Вы честно купили билет и знаете, куда летит самолёт. Рейс летит в:',
        thiefText: 'Вы сели в самолёт по чужому билету и украли часы. Куда летит рейс, вы не знаете. Вам можно врать.',
        rules3: 'Не врите, можно не отвечать · Не называйте город прямо · Короткий ответ не значит «вор»',
        lastChance: 'Последний шанс вора: угадать, куда летит рейс',
        guessTopic: 'Куда летит рейс?', pickTopic: 'Куда летит рейс?',
        guessRight: 'Вор угадал, куда летит рейс!', topicWas: 'Рейс летел в:',
        thiefMissed: '{name} оказался вором, но не угадал город!', thiefHit: '{name} оказался вором и угадал город!'
      },
      en: {
        story: 'A night flight from Bishkek. In the middle of the flight the cabin lights went out. When they came back on, a business-class passenger’s gold watch was gone from the overhead bin. The plane is still in the air, so the thief is on board.',
        innocentText: 'You bought your ticket honestly and know where the plane is going. The flight is going to:',
        thiefText: 'You got on the plane with someone else’s ticket and stole the watch. You don’t know where the flight is going. You can lie.',
        rules3: 'Don’t lie, you can skip a question · Don’t say the city directly · A short answer doesn’t mean “thief”',
        lastChance: 'The thief’s last chance: guess where the flight is going',
        guessTopic: 'Where is the flight going?', pickTopic: 'Where is the flight going?',
        guessRight: 'The thief guessed where the flight is going!', topicWas: 'The flight was going to:',
        thiefMissed: '{name} was the thief but guessed the wrong city!', thiefHit: '{name} was the thief and guessed the city!'
      }
    },
    roles: [
      { id: 'pilot',
        ky: ['Капитан', 'Салонду «текшерип келейин» деп кабинадан тез-тез чыгат.', 'Учуунун ортосунда кабинанын эшиги ачылганын көрүшкөн.'],
        ru: ['Капитан', 'Часто выходит из кабины «проверить салон».', 'Посреди полёта видели, что дверь кабины открывалась.'],
        en: ['Captain', 'Often leaves the cockpit “to check the cabin”.', 'Someone saw the cockpit door open in the middle of the flight.'] },
      { id: 'attendant',
        ky: ['Стюардесса', 'Жүргүнчүлөр унутуп кеткен буюмдардын баарын чогултуп алат.', 'Суусундук арабачасынан бирөөнүн билериги табылды.'],
        ru: ['Стюардесса', 'Забирает всё, что пассажиры забыли.', 'В тележке с напитками нашли чужой браслет.'],
        en: ['Flight Attendant', 'Takes everything passengers leave behind.', 'Someone else’s bracelet was found in the drinks trolley.'] },
      { id: 'businessman',
        ky: ['Бизнесмен', 'Карыздарына дайыма даттанат.', 'Даараткана ичинен кагаз табылды: «Саатты сатсам, карызды жабам».'],
        ru: ['Бизнесмен', 'Всё время жалуется на долги.', 'В туалете нашли записку: «Продам часы — закрою долг».'],
        en: ['Businessman', 'Always complains about his debts.', 'A note was found in the toilet: “Sell the watch, pay the debt.”'] },
      { id: 'blogger',
        ky: ['Блогер', 'Баарын телефонго тартып алат.', 'Интернетке караңгы салондон тартылган видео чыкты.'],
        ru: ['Блогер', 'Всё снимает на телефон.', 'В сети появилось видео, снятое в тёмном салоне.'],
        en: ['Blogger', 'Films everything on the phone.', 'A video filmed in the dark cabin has appeared online.'] },
      { id: 'student',
        ky: ['Студент', 'Жол бою уктоочу маска кийип уктайт.', 'Саат турган текченин жанынан уктоочу маска табылды.'],
        ru: ['Студент', 'Всю дорогу спит в маске для сна.', 'У полки, где лежали часы, нашли маску для сна.'],
        en: ['Student', 'Sleeps the whole flight in a sleep mask.', 'A sleep mask was found by the bin where the watch was.'] },
      { id: 'granny',
        ky: ['Чоң эне', 'Бир чоң сумка боорсок алып баратат.', 'Саат турган текчеде боорсоктун күкүмдөрү жатат.'],
        ru: ['Бабушка', 'Везёт с собой большую сумку боорсоков.', 'На полке, где лежали часы, крошки от боорсоков.'],
        en: ['Grandma', 'Carries a big bag of boorsoki.', 'There are boorsoki crumbs on the bin where the watch was.'] },
      { id: 'tourist',
        ky: ['Турист', 'Бардык жерге карта менен жүрөт.', 'Бизнес-класстын жанынан түрүлгөн карта табылды.'],
        ru: ['Турист', 'Везде ходит с картой.', 'У бизнес-класса нашли свёрнутую карту.'],
        en: ['Tourist', 'Goes everywhere with a map.', 'A rolled-up map was found near business class.'] },
      { id: 'athlete',
        ky: ['Спортсмен', 'Отура албайт, өтмөктө ары-бери басып жүрөт.', 'Бир жүргүнчү спорттук костюмчан бирөөнүн өтмөктө ары-бери басып жүргөнүн көргөн.'],
        ru: ['Спортсмен', 'Не может усидеть и ходит по проходу.', 'Пассажир видел, как кто-то в спортивном костюме ходил туда-сюда по проходу.'],
        en: ['Athlete', 'Can’t sit still and walks up and down the aisle.', 'A passenger saw someone in a tracksuit walking up and down the aisle.'] },
      { id: 'doctor',
        ky: ['Дарыгер', 'Колкапты дайыма өзү менен алып жүрөт.', 'Текчеде манжа издери жок. Ууру колкап кийген.'],
        ru: ['Врач', 'Всегда носит с собой перчатки.', 'На полке нет отпечатков пальцев. Вор был в перчатках.'],
        en: ['Doctor', 'Always carries gloves.', 'There are no fingerprints on the bin. The thief wore gloves.'] },
      { id: 'musician',
        ky: ['Музыкант', 'Гитарасын жүккө тапшырбайт.', 'Ачык, бош гитара каптамасы табылды.'],
        ru: ['Музыкант', 'Не сдаёт гитару в багаж.', 'Нашли открытый пустой чехол от гитары.'],
        en: ['Musician', 'Never checks in the guitar.', 'An open, empty guitar case was found.'] }
    ],
    topics: {
      T1:  { ky: 'Стамбул', ru: 'Стамбул', en: 'Istanbul' },
      T2:  { ky: 'Дубай', ru: 'Дубай', en: 'Dubai' },
      T3:  { ky: 'Сеул', ru: 'Сеул', en: 'Seoul' },
      T4:  { ky: 'Токио', ru: 'Токио', en: 'Tokyo' },
      T5:  { ky: 'Париж', ru: 'Париж', en: 'Paris' },
      T6:  { ky: 'Лондон', ru: 'Лондон', en: 'London' },
      T7:  { ky: 'Нью-Йорк', ru: 'Нью-Йорк', en: 'New York' },
      T8:  { ky: 'Бали', ru: 'Бали', en: 'Bali' },
      T9:  { ky: 'Мальдив аралдары', ru: 'Мальдивы', en: 'The Maldives' },
      T10: { ky: 'Рим', ru: 'Рим', en: 'Rome' },
      T11: { ky: 'Пекин', ru: 'Пекин', en: 'Beijing' },
      T12: { ky: 'Москва', ru: 'Москва', en: 'Moscow' },
      T13: { ky: 'Каир', ru: 'Каир', en: 'Cairo' },
      T14: { ky: 'Барселона', ru: 'Барселона', en: 'Barcelona' },
      T15: { ky: 'Бангкок', ru: 'Бангкок', en: 'Bangkok' }
    },
    questions: [
      { ky: ['Учуп баргандан кийин биринчи эмне кыласың?', 'Биринчи мен ___.'], ru: ['Что сделаешь первым делом, когда прилетим?', 'Первым делом я ___.'], en: ['What will you do first when we land?', 'First, I’ll ___.'] },
      { ky: ['Ал жакта азыр аба ырайы кандай?', 'Менимче, ал жакта ___.'], ru: ['Какая там сейчас погода?', 'Думаю, там ___.'], en: ['What’s the weather like there now?', 'I think it’s ___.'] },
      { ky: ['Үй-бүлөңө ал жактан эмне белек аласың?', 'Мен ___ алам.'], ru: ['Что купишь там в подарок семье?', 'Я куплю ___.'], en: ['What will you buy there for your family?', 'I’ll buy ___.'] },
      { ky: ['Канча саат учабыз?', 'Болжол менен ___ саат.'], ru: ['Сколько часов нам лететь?', 'Примерно ___ часов.'], en: ['How many hours is the flight?', 'About ___ hours.'] },
      { ky: ['Ал жакка эмнеге учуп баратасың?', 'Мен ___ үчүн учуп баратам.'], ru: ['Зачем ты туда летишь?', 'Я лечу, чтобы ___.'], en: ['Why are you flying there?', 'I’m flying there to ___.'] },
      { ky: ['Ал жакта кайсы тамакты сөзсүз даамдайсың?', 'Сөзсүз ___ даамдайм.'], ru: ['Какую еду там обязательно попробуешь?', 'Обязательно попробую ___.'], en: ['What food will you definitely try there?', 'I’ll definitely try ___.'] },
      { ky: ['Ал жакта мурда болгонсуңбу? Эмнең эсиңде калды?', 'Эсимде ___ калды.'], ru: ['Ты там уже был? Что запомнилось?', 'Мне запомнилось ___.'], en: ['Have you been there before? What do you remember?', 'I remember ___.'] },
      { ky: ['Чемоданыңа эмне салдың?', 'Мен ___ салдым.'], ru: ['Что ты положил в чемодан?', 'Я взял ___.'], en: ['What did you pack in your suitcase?', 'I packed ___.'] },
      { ky: ['Учактан түшкөндө эмне кийесиң?', 'Мен ___ кийем.'], ru: ['Что наденешь, когда выйдешь из самолёта?', 'Я надену ___.'], en: ['What will you wear when you get off the plane?', 'I’ll wear ___.'] },
      { ky: ['Ал жакта канча күн болосуң?', 'Ал жакта ___ күн болом.'], ru: ['Сколько дней ты там будешь?', 'Я буду там ___ дней.'], en: ['How many days will you stay there?', 'I’ll stay ___ days.'] },
      { ky: ['Биринчи кечте кайда барасың?', 'Биринчи кечте ___ барам.'], ru: ['Куда пойдёшь в первый вечер?', 'В первый вечер я пойду ___.'], en: ['Where will you go on the first evening?', 'On the first evening I’ll go ___.'] },
      { ky: ['Ал жер Бишкектен эмнеси менен жакшы?', 'Ал жакта ___ жакшы, анткени ___.'], ru: ['Чем это место лучше Бишкека?', 'Там лучше ___, потому что ___.'], en: ['What’s better there than in Bishkek?', '___ is better there because ___.'] }
    ]
  },

  /* ---------- 💍 Toi (wedding) ---------- */
  toi: {
    txt: {
      ky: {
        story: 'Бишкектеги ресторанда чоң той. Коноктор жаштарга акча салынган конверттерди белекке берип, сандыкка салышты. Саат 20:00дө баары «Кара жорго» бийлегени чыгышты. 20:30да сандык бош калды. Эшиктер жабык, демек ууру коноктордун арасында.',
        innocentText: 'Сиз тойдо башынан бери болдуңуз жана ата-энелер жаштарга башкы белекти тапшырганын көрдүңүз:',
        thiefText: 'Сиз тойго чакырылбай келип, конверттерди уурдадыңыз. Жаштарга берилген башкы белекти көргөн жоксуз. Сизге калп айтууга болот.',
        rules3: 'Калп айтпаңыз, жооп бербесеңиз болот · Белекти түз айтпаңыз · Кыска жооп ууру дегенди билдирбейт',
        lastChance: 'Уурунун акыркы мүмкүнчүлүгү: башкы белекти тап',
        guessTopic: 'Жаштар кандай башкы белек алышты?', pickTopic: 'Жаштар кандай башкы белек алышты?',
        guessRight: 'Ууру белекти тапты!', topicWas: 'Башкы белек:',
        thiefMissed: '{name} ууру экен, бирок белекти таба алган жок!', thiefHit: '{name} ууру экен жана белекти тапты!'
      },
      ru: {
        story: 'Большой той в ресторане Бишкека. Гости дарили молодым конверты с деньгами и клали их в сандык. В 20:00 все вышли танцевать «Кара жорго». В 20:30 сандык был пуст. Двери закрыты, значит вор среди гостей.',
        innocentText: 'Вы были на тое с самого начала и видели, как родители вручили молодым главный подарок:',
        thiefText: 'Вы пришли на той без приглашения и украли конверты. Главный подарок молодым вы не видели. Вам можно врать.',
        rules3: 'Не врите, можно не отвечать · Не называйте подарок прямо · Короткий ответ не значит «вор»',
        lastChance: 'Последний шанс вора: угадать главный подарок',
        guessTopic: 'Какой главный подарок получили молодые?', pickTopic: 'Какой главный подарок получили молодые?',
        guessRight: 'Вор угадал подарок!', topicWas: 'Главный подарок:',
        thiefMissed: '{name} оказался вором, но не угадал подарок!', thiefHit: '{name} оказался вором и угадал подарок!'
      },
      en: {
        story: 'A big toi (wedding) at a restaurant in Bishkek. Guests gave the couple envelopes with money and put them in the sandyk, the wedding chest. At 8 PM everyone went to dance “Kara Jorgo”. At 8:30 PM the sandyk was empty. The doors are closed, so the thief is one of the guests.',
        innocentText: 'You were at the toi from the start and saw the parents give the couple the main gift:',
        thiefText: 'You came to the toi without an invitation and stole the envelopes. You didn’t see the main gift to the couple. You can lie.',
        rules3: 'Don’t lie, you can skip a question · Don’t name the gift directly · A short answer doesn’t mean “thief”',
        lastChance: 'The thief’s last chance: guess the main gift',
        guessTopic: 'What was the main gift to the couple?', pickTopic: 'What was the main gift to the couple?',
        guessRight: 'The thief guessed the gift!', topicWas: 'The main gift:',
        thiefMissed: '{name} was the thief but guessed the wrong gift!', thiefHit: '{name} was the thief and guessed the gift!'
      }
    },
    roles: [
      { id: 'tamada',
        ky: ['Тамада', 'Дайыма акча жөнүндө тамашалайт.', 'Бирөө микрофонго «Конверттер эми меники!» деди. Баары тамаша деп ойлошту.'],
        ru: ['Тамада', 'Всё время шутит про деньги.', 'Кто-то сказал в микрофон: «Конверты теперь мои!» Все подумали, что это шутка.'],
        en: ['Toastmaster', 'Always jokes about money.', 'Someone said into the microphone: “The envelopes are mine now!” Everyone thought it was a joke.'] },
      { id: 'photographer',
        ky: ['Фотограф', 'Баарын тартат, өзүн гана тартпайт.', '20:00дөн 20:30га чейин сандык бир да сүрөткө түшкөн жок.'],
        ru: ['Фотограф', 'Снимает всех, кроме себя.', 'С 20:00 до 20:30 сандык ни разу не попал в кадр.'],
        en: ['Photographer', 'Takes photos of everyone except himself.', 'From 8:00 to 8:30 PM the sandyk didn’t appear in a single photo.'] },
      { id: 'cook',
        ky: ['Ашпозчу', 'Тамакты пакеттерге салып үйгө алып кетет.', 'Сандыктын жанынан палоонун жыты чыккан чоң пакет табылды.'],
        ru: ['Повар', 'Уносит еду домой в пакетах.', 'У сандыка нашли большой пакет, пахнущий пловом.'],
        en: ['Cook', 'Takes food home in bags.', 'A big bag smelling of plov was found by the sandyk.'] },
      { id: 'singer',
        ky: ['Ырчы', 'Фонограмма менен ырдайт.', 'Ыр угулуп турду, бирок сахнада ырчы жок болчу.'],
        ru: ['Певец', 'Поёт под фонограмму.', 'Песня играла, а певца на сцене не было.'],
        en: ['Singer', 'Sings to a backing track.', 'The song was playing, but the singer wasn’t on stage.'] },
      { id: 'jenge',
        ky: ['Жеңе', 'Ким канча белек бергенин баарын билет.', 'Ким конвертке канча салганы жазылган тизме табылды.'],
        ru: ['Жеңе', 'Знает, кто сколько подарил.', 'Нашли список: кто сколько положил в конверт.'],
        en: ['Jenge (bride’s aunt)', 'Knows how much everyone gave.', 'A list was found: how much each guest put in the envelope.'] },
      { id: 'friend',
        ky: ['Күйөө баланын досу', 'Баарына карыз.', 'Телефондон билдирүү табылды: «Карызды эртең кайтарам, сөзсүз!»'],
        ru: ['Друг жениха', 'Всем должен денег.', 'На телефоне нашли сообщение: «Верну долг завтра, точно!»'],
        en: ['Groom’s friend', 'Owes money to everyone.', 'A message was found on a phone: “I’ll pay the debt back tomorrow, I promise!”'] },
      { id: 'bridesmaid',
        ky: ['Колуктунун курбусу', 'Жалтырак нерселердин баарын жакшы көрөт.', 'Сандыктын жанында көйнөктөн түшкөн жалтырак блесткалар жатат.'],
        ru: ['Подружка невесты', 'Любит всё блестящее.', 'У сандыка блёстки от платья.'],
        en: ['Bridesmaid', 'Loves everything shiny.', 'There are sequins from a dress by the sandyk.'] },
      { id: 'waiter',
        ky: ['Официант', 'Чайпулду подностогу салфеткалардын астына катат.', 'Подностогу салфеткалардын астынан сандыктагы бош конверт табылды.'],
        ru: ['Официант', 'Прячет чаевые под салфетки на подносе.', 'На подносе под салфетками нашли пустой конверт из сандыка.'],
        en: ['Waiter', 'Hides tips under the napkins on the tray.', 'An empty envelope from the sandyk was found under the napkins on a tray.'] },
      { id: 'driver',
        ky: ['Кортеждин айдоочусу', 'Машинасын эшиктин алдында дайыма от алдырып коёт.', '20:15те эшиктин алдындагы машина кетип, кайра келди.'],
        ru: ['Водитель кортежа', 'Держит машину заведённой у входа.', 'В 20:15 машина у входа уехала и вернулась.'],
        en: ['Wedding driver', 'Keeps the car running at the entrance.', 'At 8:15 PM the car at the entrance drove off and came back.'] },
      { id: 'relative',
        ky: ['Айылдан келген тууган', 'Шаарда баары кымбат деп айта берет.', 'Кагаз табылды: «Бул акчага уй сатып алам».'],
        ru: ['Родственник из села', 'Всё время говорит, что в городе всё дорого.', 'Нашли записку: «На эти деньги куплю корову».'],
        en: ['Relative from the village', 'Always says everything in the city is expensive.', 'A note was found: “With this money I’ll buy a cow.”'] }
    ],
    topics: {
      T1:  { ky: 'Бишкектен батир', ru: 'Квартира в Бишкеке', en: 'A flat in Bishkek' },
      T2:  { ky: 'Жаңы машина', ru: 'Новая машина', en: 'A new car' },
      T3:  { ky: 'Мальдивде бал айы', ru: 'Медовый месяц на Мальдивах', en: 'A honeymoon in the Maldives' },
      T4:  { ky: 'Күлүк ат', ru: 'Скакун', en: 'A racehorse' },
      T5:  { ky: 'Ысык-Көлдөн үй', ru: 'Дом у Иссык-Куля', en: 'A house at Issyk-Kul' },
      T6:  { ky: 'Өз кафеси', ru: 'Своё кафе', en: 'Their own café' },
      T7:  { ky: 'Боз үй', ru: 'Юрта', en: 'A yurt' },
      T8:  { ky: 'Уй жана 10 кой', ru: 'Корова и 10 баранов', en: 'A cow and 10 sheep' },
      T9:  { ky: 'Дубайга саякат', ru: 'Поездка в Дубай', en: 'A trip to Dubai' },
      T10: { ky: 'Алтын шөкөттөр', ru: 'Золотые украшения', en: 'Gold jewellery' },
      T11: { ky: 'Толук төлөнгөн ипотека', ru: 'Оплаченная ипотека', en: 'A paid-off mortgage' },
      T12: { ky: 'Чет өлкөдө окуу', ru: 'Учёба за границей', en: 'Study abroad' },
      T13: { ky: 'Кол менен жасалган шырдак', ru: 'Шырдак ручной работы', en: 'A handmade shyrdak (felt carpet)' },
      T14: { ky: 'Алабай күчүгү', ru: 'Щенок алабая', en: 'An alabai puppy' },
      T15: { ky: 'Бүт батирге эмерек', ru: 'Мебель на всю квартиру', en: 'Furniture for the whole flat' }
    },
    questions: [
      { ky: ['Сенин оюңча, бул белек канча турат?', 'Менимче, болжол менен ___.'], ru: ['Сколько, по-твоему, стоит этот подарок?', 'Думаю, около ___.'], en: ['How much do you think the gift costs?', 'I think about ___.'] },
      { ky: ['Жаштар кандай кубанышты?', 'Алар ___.'], ru: ['Как обрадовались молодые?', 'Они ___.'], en: ['How happy were the couple?', 'They ___.'] },
      { ky: ['Сен ушундай белекти каалайт белең? Эмне үчүн?', 'Ооба / жок, анткени ___.'], ru: ['Ты бы хотел такой подарок? Почему?', 'Да / нет, потому что ___.'], en: ['Would you like a gift like that? Why?', 'Yes / no, because ___.'] },
      { ky: ['Жаштар аны кайда кармашат?', 'Менимче, ___.'], ru: ['Где молодые будут его держать?', 'Думаю, ___.'], en: ['Where will the couple keep it?', 'I think ___.'] },
      { ky: ['Жаштар биринчи жумада аны менен эмне кылышат?', 'Биринчи алар ___.'], ru: ['Что молодые сделают с ним в первую неделю?', 'Первым делом они ___.'], en: ['What will the couple do with it in the first week?', 'First they’ll ___.'] },
      { ky: ['Ата-энелердин кимиси муну ойлоп тапты?', 'Менимче, ___, анткени ___.'], ru: ['Кто из родителей это придумал?', 'Думаю, ___, потому что ___.'], en: ['Which parent came up with it?', 'I think ___, because ___.'] },
      { ky: ['Бул белек пайдалуубу же жан үчүнбү?', 'Ал ___, анткени ___.'], ru: ['Это подарок практичный или для души?', 'Он ___, потому что ___.'], en: ['Is it a practical gift or a gift for the soul?', 'It’s ___, because ___.'] },
      { ky: ['Коноктор белекти көргөндө эмне дешти?', 'Коноктор: «___» дешти.'], ru: ['Что сказали гости, когда увидели подарок?', 'Гости сказали: ___.'], en: ['What did the guests say when they saw the gift?', 'The guests said: ___.'] },
      { ky: ['10 жылдан кийин да ал керек болобу?', 'Менимче, ___, анткени ___.'], ru: ['Через 10 лет он ещё будет нужен?', 'Думаю, ___, потому что ___.'], en: ['Will it still be useful in 10 years?', 'I think ___, because ___.'] },
      { ky: ['Ага кам көрүү үчүн эмне керек?', '___ керек.'], ru: ['Что нужно, чтобы за ним ухаживать?', 'Нужно ___.'], en: ['What do you need to take care of it?', 'You need ___.'] },
      { ky: ['Кандай белек жакшыраак болмок?', '___ жакшыраак болмок, анткени ___.'], ru: ['Какой подарок был бы лучше?', 'Лучше было бы ___, потому что ___.'], en: ['What gift would be better?', '___ would be better, because ___.'] },
      { ky: ['Жаштарга бул белек жөнүндө эмне дейсиң?', 'Мен: «___» дейм.'], ru: ['Что ты скажешь молодым про этот подарок?', 'Я скажу: ___.'], en: ['What will you say to the couple about this gift?', 'I’ll say: ___.'] }
    ]
  }
};

/* place names for the room settings */
(function () {
  var add = {
    ky: { place: 'Жер', place_office: 'Офис', place_plane: 'Учак', place_toi: 'Той' },
    ru: { place: 'Место', place_office: 'Офис', place_plane: 'Самолёт', place_toi: 'Той' },
    en: { place: 'Place', place_office: 'Office', place_plane: 'Plane', place_toi: 'Toi (wedding)' }
  };
  for (var l in add) for (var k in add[l]) TXT[l][k] = add[l][k];
})();
