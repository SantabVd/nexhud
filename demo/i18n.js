// NexHUD page language: uk | en | pl.
// Texts are written in the code as T('Українською', 'In English'); Polish comes from the PL table below,
// keyed by the English text (spaces at the ends are kept as they are). A text built from parts passes Polish
// as a third argument: T(uk, en, pl).
(() => {
  const PL = {
    // ---------- dashboard ----------
    'Kyiv': 'Kijów',
    'Bounty runes': 'Runy nagrody', 'Power runes': 'Runy mocy', 'Wisdom rune': 'Runa mądrości', 'Neutral camps': 'Obozy neutralne',
    '☀ Night in': '☀ Noc za', '🌙 Day in': '🌙 Dzień za',
    'Roshan · tap = killed': 'Roshan · dotknij = zabity', 'Roshan · min in': 'Roshan · min za', 'Roshan · max in': 'Roshan · maks za',
    'Roshan · tap = reset': 'Roshan · dotknij = reset', 'alive': 'żyje',
    'no disks found': 'nie znaleziono dysków', 'free': 'wolne', 'used': 'zajęte',
    'Loading weather…': 'Ładowanie pogody…', 'feels like': 'odczuwalna', 'm/s': 'm/s',
    'City, e.g. Kyiv': 'Miasto, np. Warszawa', 'Not found, try again': 'Nie znaleziono, spróbuj ponownie',
    'RUN!': 'UCIEKAJ!', 'you can still make it with your kit!': 'z zestawem jeszcze zdążysz!',
    'YOUR KIT MAKES IT': 'Z ZESTAWEM ZDĄŻYSZ', 'TIME ENOUGH WITHOUT A KIT': 'ZDĄŻYSZ BEZ ZESTAWU', 'TOO LATE WITHOUT A KIT': 'BEZ ZESTAWU NIE ZDĄŻYSZ',
    'start within {n} s': 'zacznij w ciągu {n} s', 'unless you are already defusing': 'chyba że już rozbrajasz', 'too late to start: it takes 10 s': 'za późno: potrzeba 10 s',
    'CAN DEFUSE WITHOUT A KIT': 'ZDĄŻĄ BEZ ZESTAWU', 'ONLY WITH A KIT NOW': 'ZDĄŻĄ TYLKO Z ZESTAWEM', 'TOO LATE TO DEFUSE': 'JUŻ NIE ROZBROJĄ', '{n} s left to start': 'na start zostało {n} s',
    'too late without a kit': 'bez zestawu już za późno', 'kit: 5 s to defuse': 'zestaw: 5 s na rozbrojenie',
    'PC info': 'Informacje o PC', 'Main screen: CPU, GPU, weather, disks': 'Ekran główny: CPU, GPU, pogoda, dyski',
    'Match screen (GPM, timers) and kill animations': 'Ekran meczu (GPM, timery) i animacje zabójstw',
    'Shot, kill and battle result animations': 'Animacje strzałów, zniszczeń i wyniku bitwy',
    'Kill, flash and bomb animations, bomb timer': 'Animacje zabójstw, oślepienia i bomby, timer bomby',
    'Claude face': 'Twarz Claude', 'The animated face while Claude works': 'Animowana twarz, gdy Claude pracuje',
    'Classic': 'Klasyczny', 'Neon': 'Neon', 'Neon gradient': 'Neonowy gradient', 'Cyber HUD': 'Cyber HUD', 'Widgets': 'Widżety', 'Clock': 'Taktowanie', 'Power': 'Zasilanie', 'Card': 'Karta', 'Memory': 'Pamięć',
    'Used': 'Zajęte', 'Total': 'Razem', 'Temperature': 'Temperatura', 'State': 'Stan', 'Hot': 'Gorąco', 'Warm': 'Ciepło',
    'Normal': 'Norma', 'max': 'maks.', 'free': 'wolne', 'download': 'pobieranie', 'upload': 'wysyłanie', 'No disks found': 'Nie znaleziono dysków',
    'feels like ': 'odczuwalna ', 'No weather': 'Brak pogody', 'Showers': 'Przelotne opady', 'NO DATA': 'BRAK DANYCH',
    'Pick a square, then a colour below. 2 to 4 colours.': 'Wybierz kwadrat, potem kolor poniżej. Od 2 do 4 kolorów.',
    'Garland': 'Girlanda',
    'en-GB': 'pl-PL', 'en-US': 'pl-PL',
    'A new NexHUD for the PC is out': 'Jest nowa wersja NexHUD na PC', 'Download and run it: your settings will stay.': 'Pobierz i uruchom: ustawienia zostaną.',
    'On the PC: right-click the NexHUD icon by the clock → “New version”.': 'Na PC: kliknij prawym przyciskiem ikonę NexHUD przy zegarze → „Nowa wersja”.', 'Later': 'Później', 'Got it': 'Rozumiem', 'Update': 'Aktualizuj',
    '  ·  ⬆ a new NexHUD for the PC is out': '  ·  ⬆ jest nowa wersja NexHUD na PC',
    'Pro trial: days left — ': 'Próbny Pro: pozostało dni — ', '  ·  Pro trial: days left — ': '  ·  próbny Pro: dni — ',
    ' · tester ❤': ' · tester ❤', 'Free version · get Pro…': 'Wersja darmowa · kup Pro…',
    'Lite mode for weak phones': 'Tryb lite dla słabszych telefonów',
    'No glow, blur or moving frames, and a simple 2D Claude face: the phone runs cooler and smoother. This device only.': 'Bez poświaty, rozmycia i ruchomych ramek, a twarz Claude w prostym 2D: telefon mniej się grzeje i nie zacina. Tylko na tym urządzeniu.',
    'waiting for:': 'czekam na:', 'all modes are off': 'wszystkie tryby są wyłączone',
    'Weather': 'Pogoda', 'Network': 'Sieć', 'Music': 'Muzyka', 'Disks': 'Dyski', 'Launch buttons': 'Przyciski uruchamiania',
    'Normal': 'Zwykły', 'Wide': 'Szeroki', 'Full row': 'Cały wiersz', 'Up': 'W górę', 'Down': 'W dół', 'Default colour': 'Domyślny kolor',
    'Nothing is playing': 'Nic nie gra', 'playing': 'gra', 'paused': 'pauza', 'Untitled': 'Bez tytułu',
    'Launch buttons work from a paired phone': 'Przyciski działają z połączonego telefonu',
    'Pair': 'Połącz', 'Edit': 'Zmień', 'Add a button': 'Dodaj przycisk', 'Launch': 'Uruchom',
    'Opening on the PC:': 'Otwieram na PC:', 'Could not open': 'Nie udało się otworzyć',
    'updated': 'zaktualizowano', 'of': 'z',
    '(CPU temp: needs LibreHardwareMonitor)': '(temp. CPU: potrzebny LibreHardwareMonitor)',
    'No graphics card found': 'Nie znaleziono karty graficznej',
    'Buyback ready': 'Wykup gotowy', 'Buyback: cd': 'Wykup: odnowienie', 'Short by': 'Brakuje',
    'Hero': 'Bohater', '· paused': '· pauza', 'no connection to the PC…': 'brak połączenia z PC…',
    // effects (titles and subtitles, also those the PC sends)
    'PENETRATION!': 'PRZEBICIE!', 'RICOCHET': 'RYKOSZET', 'NO PEN': 'NIE PRZEBIŁ', 'PENETRATED!': 'PRZEBILI CIĘ!',
    'BLOCKED': 'ZABLOKOWANO', 'DESTROYED!': 'ZNISZCZONY!', 'SPLASH!': 'ODŁAMKOWY!',
    'YOU WERE DESTROYED': 'ZOSTAŁEŚ ZNISZCZONY', 'VICTORY!': 'ZWYCIĘSTWO!', 'DEFEAT': 'PORAŻKA', 'DRAW': 'REMIS',
    'KILL!': 'ZABÓJSTWO!', 'HIT': 'TRAFIENIE', 'FLASHED!': 'OŚLEPIONY!', 'BURNING!': 'PALISZ SIĘ!',
    'headshot': 'w głowę', '5 kills in one round': '5 zabójstw w rundzie',
    'BOMB PLANTED': 'BOMBA PODŁOŻONA', '40 seconds': '40 sekund', 'BOMB DEFUSED': 'BOMBA ROZBROJONA', 'BOOM!': 'BUM!',
    'YOU DIED': 'ZGINĄŁEŚ', 'ROUND WON': 'RUNDA WYGRANA', 'ROUND LOST': 'RUNDA PRZEGRANA',
    'most valuable player': 'najlepszy gracz', 'first blood is yours': 'pierwsza krew jest twoja',
    'FIRST BLOOD…': 'PIERWSZA KREW…', 'you died first': 'zginąłeś pierwszy', 'first frag of the battle': 'pierwszy frag bitwy',
    'VICTORY': 'ZWYCIĘSTWO',
    'Damage': 'Obrażenia', 'Assist': 'Asysta', 'Blocked': 'Zablokowane', 'Kills': 'Zabójstwa', 'Spotted': 'Wykryci', 'XP': 'PD',
    'Your shots': 'Twoje strzały', 'hits': 'trafienia', 'pens': 'przebicia', 'no pen': 'bez przebicia',
    'Hits on you': 'Trafienia w ciebie', 'no pen & ricochets': 'bez przebicia i rykoszety',
    'Disk usage': 'Zajętość dysków', 'Gold · buyback': 'Złoto · wykup', 'connecting…': 'łączenie…', 'Media': 'Multimedia',
    'What to show': 'Co pokazywać',
    'Untick what you don\'t need. Saved on the PC, so the app and the browser agree.':
      'Odznacz to, czego nie potrzebujesz. Zapisywane na PC, więc aplikacja i przeglądarka pokazują to samo.',
    'Settings': 'Ustawienia', 'Saved on the PC, so the app and the browser look the same.': 'Zapisywane na PC, więc aplikacja i przeglądarka wyglądają tak samo.',
    'Theme, colours, garland': 'Motyw, kolory, girlanda', 'Games': 'Gry', 'Effects and screens for each game': 'Efekty i ekrany dla każdej gry',
    'Look and New Year hat': 'Wygląd i noworoczna czapka', 'Main screen': 'Ekran główny', 'PC info, cards, control panel': 'Informacje o PC, karty, panel sterowania',
    'Show the face': 'Pokazuj twarz', '📱 Phone settings (connection, screen, PC off)…': '📱 Ustawienia telefonu (połączenie, ekran, PC wyłączony)…',
    'No glow, blur or moving frames, and a simple 2D face: the phone runs cooler. This device only.': 'Bez poświaty, rozmycia i ruchomych ramek, prosta twarz 2D: telefon mniej się grzeje. Tylko na tym urządzeniu.',
    'Panel look': 'Wygląd panelu', 'Customize cards…': 'Dostosuj karty…',
    'CS2: Premier and FACEIT (keys)…': 'CS2: Premier i FACEIT (klucze)…',
    'Control panel (music, DaVinci, Premiere)…': 'Panel sterowania (muzyka, DaVinci, Premiere)…',
    'Done': 'Gotowe', 'Cards': 'Karty',
    'Tick what to show, move with the arrows, pick a size and a colour. Changes show right away and are saved on the PC.':
      'Zaznacz, co pokazywać, przesuwaj strzałkami, wybierz rozmiar i kolor. Zmiany widać od razu i są zapisywane na PC.',
    'Reset': 'Resetuj', 'BOMB': 'BOMBA',
    // weather (Open-Meteo codes)
    'Clear': 'Bezchmurnie', 'Mostly clear': 'Przeważnie bezchmurnie', 'Partly cloudy': 'Częściowe zachmurzenie', 'Overcast': 'Pochmurno',
    'Fog': 'Mgła', 'Rime fog': 'Mgła z szadzią', 'Light drizzle': 'Lekka mżawka', 'Drizzle': 'Mżawka', 'Heavy drizzle': 'Silna mżawka',
    'Freezing drizzle': 'Marznąca mżawka', 'Light rain': 'Lekki deszcz', 'Rain': 'Deszcz', 'Heavy rain': 'Ulewa',
    'Freezing rain': 'Marznący deszcz', 'Light snow': 'Lekki śnieg', 'Snow': 'Śnieg', 'Heavy snow': 'Intensywny śnieg',
    'Snow grains': 'Śnieg ziarnisty', 'Rain showers': 'Przelotny deszcz', 'Violent showers': 'Gwałtowne ulewy',
    'Snow showers': 'Przelotny śnieg', 'Heavy snow showers': 'Intensywne opady śniegu', 'Thunderstorm': 'Burza',
    'Thunderstorm, hail': 'Burza z gradem',
    // ---------- CS2 stats ----------
    'Win': 'Wygrana', 'Loss': 'Przegrana', 'Draw': 'Remis', 'Now': 'Teraz', 'deaths': 'śmierci', '· assists': '· asysty',
    'Headshots': 'W głowę', 'damage per round ·': 'obrażenia na rundę ·', 'Round': 'Runda', 'playing with bots': 'gra z botami',
    'Live match': 'Mecz na żywo',
    'No saved matches yet.\nPlay a Counter-Strike 2 match while NexHUD is running on the PC: the results appear here.':
      'Nie ma jeszcze zapisanych meczów.\nZagraj mecz Counter-Strike 2, gdy NexHUD działa na PC: wyniki pojawią się tutaj.',
    'Matches': 'Mecze', 'Win rate': 'Procent wygranych', 'rounds': 'rundy', 'kills per match': 'zabójstwa na mecz',
    'damage per round': 'obrażenia na rundę', 'Rounds': 'Rundy', 'Headshot %': '% w głowę', 'headshots': 'w głowę',
    'Assists': 'Asysty', 'Flashed': 'Oślepienia', 'times': 'razy', 'Top kills': 'Najwięcej zabójstw',
    'Top headshots': 'Najwięcej w głowę', 'Best round': 'Najlepsza runda', 'Records': 'Rekordy', 'By map': 'Według map',
    'Map': 'Mapa', 'M': 'M', 'Recent matches': 'Ostatnie mecze', 'Score': 'Wynik', 'Result': 'Rezultat', 'My matches': 'Moje mecze',
    'The key does not work. Check it in the settings below.': 'Klucz nie działa. Sprawdź go w ustawieniach poniżej.',
    'The service asks to wait (too many requests). Try again in a minute; with your own key the limit is higher.':
      'Serwis prosi o chwilę cierpliwości (za dużo zapytań). Spróbuj za minutę; z własnym kluczem limit jest wyższy.',
    'The PC can\'t reach the service. Check the internet on the PC.': 'PC nie może połączyć się z serwisem. Sprawdź internet na PC.',
    'Leetify doesn\'t know this account yet. Sign in once on leetify.com with Steam and it starts counting your Premier matches.':
      'Leetify jeszcze nie zna tego konta. Zaloguj się raz na leetify.com przez Steam, a zacznie liczyć twoje mecze Premier.',
    'No FACEIT account is linked to this Steam account.': 'Do tego konta Steam nie jest podłączone konto FACEIT.',
    'The service did not answer properly': 'Serwis nie odpowiedział poprawnie',
    'Steam ID and keys': 'Steam ID i klucze', '(taken from the game)': '(pobrany z gry)',
    '(17 digits or a Steam profile link)': '(17 cyfr albo link do profilu Steam)', 'Leetify key': 'Klucz Leetify',
    '— optional, but without it the service asks to wait more often': '— nieobowiązkowy, ale bez niego serwis częściej prosi o czekanie',
    'saved on the PC (type a new one to replace it)': 'zapisany na PC (wpisz nowy, aby go zastąpić)',
    'FACEIT key': 'Klucz FACEIT', '— for FACEIT K/D, HS% and matches': '— dla K/D, HS% i meczów FACEIT',
    'That does not look like a Steam ID': 'To nie wygląda na Steam ID', 'The key looks odd: copy it again': 'Klucz wygląda dziwnie: skopiuj go ponownie',
    'Could not save': 'Nie udało się zapisać', 'Save': 'Zapisz', 'Remove the Leetify key': 'Usuń klucz Leetify',
    'Remove the FACEIT key': 'Usuń klucz FACEIT', '‹ Back': '‹ Wstecz',
    'Your Steam ID is needed.\nPlay any CS2 match while NexHUD is running (it takes the ID from the game), or type it below.':
      'Potrzebny jest twój Steam ID.\nZagraj dowolny mecz CS2, gdy NexHUD działa (pobierze ID z gry), albo wpisz go poniżej.',
    'last match': 'ostatni mecz', 'Best': 'Najlepszy', 'among recent': 'wśród ostatnich', 'in': 'w', 'matches': 'meczów',
    'All matches': 'Wszystkie mecze', 'won': 'wygrane', 'Positioning': 'Pozycjonowanie',
    'The Leetify profile is private: some data may be hidden.': 'Profil Leetify jest prywatny: część danych może być ukryta.',
    'Recent Premier matches': 'Ostatnie mecze Premier', 'Date': 'Data',
    'Leetify has not seen your Premier matches yet.': 'Leetify nie widział jeszcze twoich meczów Premier.',
    'Level': 'Poziom', 'recent': 'ostatnie', 'streak': 'seria', 'Longest streak': 'Najdłuższa seria', 'wins': 'wygranych',
    'Last 5': 'Ostatnie 5', 'W': 'W', 'L': 'P',
    'Without a FACEIT key this is what Leetify knows: level, ELO and recent matches. Add a FACEIT key to see K/D, headshot % and the full history.':
      'Bez klucza FACEIT widać to, co wie Leetify: poziom, ELO i ostatnie mecze. Dodaj klucz FACEIT, aby zobaczyć K/D, % w głowę i pełną historię.',
    'Recent FACEIT matches': 'Ostatnie mecze FACEIT', 'No FACEIT matches found.': 'Nie znaleziono meczów FACEIT.',
    'Showing the last data saved.': 'Pokazuję ostatnio zapisane dane.', 'Data:': 'Dane:', 'profile ›': 'profil ›',
    'Steam ID and keys…': 'Steam ID i klucze…', 'Refresh': 'Odśwież', 'loading…': 'ładowanie…',
    'Counter-Strike 2 · stats': 'Counter-Strike 2 · statystyki', 'Dashboard ›': 'Panel główny ›',
    // ---------- control panel ----------
    'Panel': 'Panel', 'Media is not available': 'Multimedia niedostępne',
    'Play music or a video on the PC and the cover and buttons show up here.': 'Włącz muzykę lub wideo na PC, a okładka i przyciski pojawią się tutaj.',
    'This PC does not report what is playing.': 'Ten PC nie podaje, co jest odtwarzane.',
    'not running': 'nie działa', 'in front': 'na wierzchu', 'running': 'działa', 'fr': 'kl',
    'Pair this phone first': 'Najpierw połącz ten telefon',
    'The buttons start programs on the PC, so first confirm this phone with the code shown on the PC. You do this once.':
      'Przyciski uruchamiają programy na PC, więc najpierw potwierdź ten telefon kodem pokazanym na PC. Robisz to raz.',
    'No buttons yet': 'Nie ma jeszcze przycisków',
    'Add programs, games or sites, and they open on the PC with one tap.': 'Dodaj programy, gry lub strony, a otworzą się na PC jednym dotknięciem.',
    '+ Add a button': '+ Dodaj przycisk', 'Add': 'Dodaj', 'Too many buttons': 'Za dużo przycisków',
    'That does not look like a web address': 'To nie wygląda na adres strony', 'Search programs and games…': 'Szukaj programów i gier…',
    'Loading…': 'Ładowanie…', 'Nothing found': 'Nic nie znaleziono', 'No shortcuts found': 'Nie znaleziono skrótów',
    'Added:': 'Dodano:', 'Enter an address': 'Wpisz adres', 'Programs and games': 'Programy i gry', 'Website': 'Strona',
    'Address': 'Adres', 'Name on the button (optional)': 'Nazwa na przycisku (opcjonalnie)',
    // video editor buttons
    '■ Stop': '■ Stop', '⏯ Play': '⏯ Odtwórz', '⇤ Start': '⇤ Początek', 'Clear In/Out': 'Wyczyść In/Out', 'Marker': 'Znacznik',
    'End ⇥': 'Koniec ⇥', 'Cut': 'Przetnij', 'Add edit': 'Przetnij', 'Ripple delete': 'Usuń z przesunięciem',
    'Trim start': 'Przytnij początek', 'Trim end': 'Przytnij koniec', 'Transition': 'Przejście', 'Pointer': 'Wskaźnik',
    'Blade': 'Ostrze', 'Razor': 'Żyletka', 'Snapping': 'Przyciąganie', 'Snap': 'Przyciąganie', 'Selection': 'Zaznaczanie',
    '↶ Undo': '↶ Cofnij', '↷ Redo': '↷ Ponów', 'Fit': 'Dopasuj',
    // ---------- World of Tanks stats ----------
    'No saved battles yet.\nPlay a World of Tanks battle while NexHUD is running on the PC: the results appear here.':
      'Nie ma jeszcze zapisanych bitew.\nZagraj bitwę w World of Tanks, gdy NexHUD działa na PC: wyniki pojawią się tutaj.',
    'Battles': 'Bitwy', 'survival': 'przetrwanie', 'Avg damage': 'Śr. obrażenia', 'received': 'otrzymane', 'Hit rate': 'Celność',
    'Pen rate': 'Procent przebić', 'Avg kills': 'Śr. zniszczenia', 'spotted': 'wykryci', 'Avg assist': 'Śr. asysta', 'XP': 'PD',
    'Avg blocked': 'Śr. zablokowane', 'bounces': 'odbicia', 'Top damage': 'Najwięcej obrażeń', 'Top assist': 'Najwięcej asysty',
    'Top blocked': 'Najwięcej zablokowanych', 'Top XP': 'Najwięcej PD', 'Top spotted': 'Najwięcej wykrytych',
    'Hits taken': 'Otrzymane trafienia', 'Penetrated': 'Przebite', 'No pen & ricochets': 'Bez przebicia i rykoszety',
    'Avg received': 'Śr. otrzymane', 'By tank': 'Według czołgów', 'Tank': 'Czołg', 'Bt': 'Bt', 'Dmg': 'Obr', 'Hit': 'Traf',
    'Pen': 'Przeb', 'Recent battles': 'Ostatnie bitwy', 'Pen/hit/shot': 'Przeb/traf/strz', 'World of Tanks · stats': 'World of Tanks · statystyki',
    // ---------- pairing ----------
    'Code for the phone': 'Kod dla telefonu', 'Code for your phone': 'Kod dla twojego telefonu',
    'Type this code in the panel on your phone. After that the phone can control music, volume and buttons on this PC.':
      'Wpisz ten kod w panelu na telefonie. Potem telefon będzie mógł sterować muzyką, głośnością i przyciskami na tym PC.',
    'Phone paired': 'Telefon połączony', 'You can close this tab.': 'Możesz zamknąć tę kartę.', 'Valid for': 'Ważny jeszcze',
    's': 's', 'The code expired. Tap "Get a code" on the phone again.': 'Kod wygasł. Dotknij ponownie „Pobierz kod” na telefonie.',
    'Enter the code from the PC to change settings': 'Aby zmieniać ustawienia, wpisz kod z PC',
    'Pair this phone': 'Połącz ten telefon',
    'Once, so that only your phone can control this PC. A page with a 6-digit code will open on the PC.':
      'Jeden raz, aby tylko twój telefon mógł sterować tym PC. Na PC otworzy się strona z 6-cyfrowym kodem.',
    'Type the code from the PC': 'Wpisz kod z PC', 'It is shown in the browser on the PC and is valid for 2 minutes.':
      'Jest pokazany w przeglądarce na PC i ważny przez 2 minuty.',
    'Not now': 'Nie teraz', 'Get a code': 'Pobierz kod', 'New code': 'Nowy kod', 'The PC does not answer': 'PC nie odpowiada',
    '6 digits are needed': 'Potrzeba 6 cyfr', 'Wrong code. Tries left:': 'Zły kod. Pozostało prób:',
    'The code expired. Tap "New code".': 'Kod wygasł. Dotknij „Nowy kod”.',
    // ---------- Claude face ----------
    'Calm': 'Spokój', 'Listening': 'Słucha', 'Thinking': 'Myśli', 'Searching': 'Szuka', 'Reading': 'Czyta', 'Focused': 'Skupiony',
    'Tense': 'Spięty', 'Talking': 'Mówi', 'Curious': 'Ciekawy', 'Surprised': 'Zaskoczony', 'Happy': 'Cieszy się', 'Proud': 'Dumny',
    'Relieved': 'Ulga', 'Grateful': 'Wdzięczny', 'Confused': 'Nie rozumie', 'Upset': 'Zmartwiony', 'Sleepy': 'Śpiący',
    'Asks': 'Prosi o zgodę', '▶ Demo': '▶ Demo', 'Orb': 'Kula', 'Cloud': 'Chmurka',
    'Claude asks for permission': 'Claude prosi o zgodę', 'Deny': 'Odmów', 'Allow': 'Zezwól', '✓ Allowed': '✓ Zezwolono', '✕ Denied': '✕ Odmówiono',
    // ---------- League of Legends ----------
    '· lvl': '· poz.',
    'Kill, multikill, dragon, Baron and result animations': 'Animacje zabójstw, multikilli, smoków, Barona i wyniku',
    'ASSIST': 'ASYSTA',
    'the whole enemy team is down': 'cała drużyna wroga leży',
    'Infernal Drake': 'Piekielny smok',
    'Ocean Drake': 'Oceaniczny smok',
    'Mountain Drake': 'Górski smok',
    'Cloud Drake': 'Chmurny smok',
    'Hextech Drake': 'Hextechowy smok',
    'Chemtech Drake': 'Chemtechowy smok',
    'Elder Dragon': 'Smok Starszy',
    'Dragon': 'Smok',
    'Baron Nashor': 'Baron Nashor',
    'Rift Herald': 'Herold Szczeliny',
    'INFERNAL DRAKE': 'PIEKIELNY SMOK',
    'OCEAN DRAKE': 'OCEANICZNY SMOK',
    'MOUNTAIN DRAKE': 'GÓRSKI SMOK',
    'CLOUD DRAKE': 'CHMURNY SMOK',
    'HEXTECH DRAKE': 'HEXTECHOWY SMOK',
    'CHEMTECH DRAKE': 'CHEMTECHOWY SMOK',
    'ELDER DRAGON': 'SMOK STARSZY',
    'DRAGON': 'SMOK',
    'BARON NASHOR': 'BARON NASHOR',
    'RIFT HERALD': 'HEROLD SZCZELINY',
    'STOLEN!': 'SKRADZIONE!',
    'ENEMY STOLE': 'WRÓG UKRADŁ',
    'ENEMY TOOK': 'WRÓG ZDOBYŁ',
    'TURRET DESTROYED': 'WIEŻA ZNISZCZONA',
    'INHIBITOR DESTROYED': 'INHIBITOR ZNISZCZONY',
    'TURRET LOST': 'STRACILIŚMY WIEŻĘ',
    'INHIBITOR LOST': 'STRACILIŚMY INHIBITOR',
    'turret': 'wieża',
    'minions': 'stwory',
    'monster': 'potwór',
    'Kill participation': 'Udział w zabójstwach',
    'CS': 'CS',
    '/min': '/min',
    'Vision': 'Wizja',
    'Best:': 'Najlepsze:',
    'League of Legends · stats': 'League of Legends · statystyki',
    'Match on': 'Mecz trwa',
    'lvl': 'poz.',
    'Time': 'Czas',
    'Respawn': 'Odrodzenie',
    'No saved matches yet.\nPlay a League of Legends match while NexHUD is running on the PC: the results appear here.': 'Brak zapisanych meczów.\nZagraj mecz w League of Legends, gdy na PC działa NexHUD: wyniki pojawią się tutaj.',
    'CS per min': 'CS na minutę',
    'Avg vision': 'Śr. wizja',
    
    'Best KDA': 'Najlepsze KDA',
    'Top CS': 'Najwięcej CS',
    'Top assists': 'Najwięcej asyst',
    'Multikill': 'Multikill',
    'Top vision': 'Najlepsza wizja',
    'By champion': 'Według bohaterów',
    'Champion': 'Bohater',
    'Games': 'Mecze',
    'CS/min': 'CS/min',
    'KP': 'UwZ',
    "Summoner's Rift": "Summoner's Rift",
    'Arena': 'Arena',
    'Practice': 'Trening',
    'Tutorial': 'Samouczek',
    '· bots': '· boty',
    'League of Legends stats': 'Statystyki League of Legends',
  };

  // Polish plural: 1 frag, 2–4 fragi, 5+ fragów
  const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
  const PATTERNS = [
    [/^(\d+) frags$/, m => m[1] + ' ' + plural(+m[1], 'frag', 'fragi', 'fragów')],
    [/^(\d+) kills in a row$/, m => m[1] + ' ' + plural(+m[1], 'zabójstwo', 'zabójstwa', 'zabójstw') + ' z rzędu'],
    [/^streak: (\d+) kills$/, m => 'seria: ' + m[1] + ' ' + plural(+m[1], 'zabójstwo', 'zabójstwa', 'zabójstw')],
    [/^first frag of the battle · (.*)$/, m => 'pierwszy frag bitwy · ' + m[1]],
    [/^first blood is yours · (.*)$/, m => 'pierwsza krew jest twoja · ' + m[1]],
  ];

  /** Polish for an English text, or the English text when there is none. */
  function pl(en) {
    if (typeof en !== 'string') return en;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(en);
    if (Object.prototype.hasOwnProperty.call(PL, m[2])) return m[1] + PL[m[2]] + m[3];
    for (const [re, f] of PATTERNS) { const r = re.exec(m[2]); if (r) return m[1] + f(r) + m[3]; }
    return en;
  }

  const LANGS = ['uk', 'en', 'pl'];
  /** ?lang=uk|en|pl|auto (saved), else the phone/browser language. */
  function detect() {
    const q = new URLSearchParams(location.search).get('lang');
    try {
      if (LANGS.includes(q)) localStorage.setItem('lang', q);
      else if (q === 'auto') localStorage.removeItem('lang');
      const s = localStorage.getItem('lang');
      if (LANGS.includes(s)) return s;
    } catch (e) {}
    if (LANGS.includes(q)) return q;
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return /^(uk|ru|be)/i.test(nav) ? 'uk' : /^pl/i.test(nav) ? 'pl' : 'en';
  }

  const pick = (lang, uk, en, p) => lang === 'en' ? en : lang === 'pl' ? (p !== undefined ? p : pl(en)) : uk;

  window.PDLang = {
    detect, pl, pick, LANGS,
    /** T bound to a language. */
    T: lang => (uk, en, p) => pick(lang, uk, en, p),
    /** Elements with data-en get English or Polish text. */
    apply(lang) {
      if (lang === 'uk') return;
      document.querySelectorAll('[data-en]').forEach(e => { e.textContent = lang === 'pl' ? pl(e.dataset.en) : e.dataset.en; });
    },
    /** The language of the page right now (pair-ui.js and perm-ui.js run before the page sets it). */
    current() { const l = (document.documentElement.lang || '').slice(0, 2); return LANGS.includes(l) ? l : 'uk'; },
    /** Short name for the status line. */
    short: lang => ({ uk: 'УКР', en: 'EN', pl: 'PL' })[lang] || 'EN',
  };
})();
