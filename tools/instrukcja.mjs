// Instrukcja dla klienta: HTML → PDF (Chrome). Użycie: node tools/instrukcja.mjs <folder ze zrzutami> <plik.pdf>
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
const [dir, out] = process.argv.slice(2).map((x) => resolve(x));
const font = (s) => `data:font/woff2;base64,${readFileSync(`node_modules/@fontsource-variable/jost/files/jost-${s}-wght-normal.woff2`).toString('base64')}`;

const steps = (...l) => `<ol>${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const img = (n, alt) => `<img src="file://${join(dir, n + '.jpg')}" alt="${alt}">`;
const key = (...l) => `<ol class="key">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const tip = (t) => `<p class="tip">${t}</p>`;

const P = [
  ['Najważniejsze na jednej stronie', `
    <p>Stronę zmieniasz w panelu, w przeglądarce. Nic nie trzeba instalować.</p>
    ${steps('Wejdź na <b>erykploplis.com/admin/</b> i zaloguj się.', 'Kliknij <b>Edytor strony</b>.', 'W podglądzie po prawej kliknij to, co chcesz zmienić.', 'Popraw tekst albo wybierz inne zdjęcie. Panel sam zapisuje szkic.', 'Kliknij <b>Opublikuj</b> w prawym górnym rogu. Dopiero wtedy zmiany trafiają na stronę.')}
    <h3>Trzy rzeczy, które warto wiedzieć</h3>
    <p><b>Szkic i strona to dwie różne rzeczy.</b> Możesz spokojnie próbować. Goście nie zobaczą niczego, dopóki nie klikniesz „Opublikuj”.</p>
    <p><b>Prawie wszystko można cofnąć.</b> Strzałka u góry cofa ostatnią zmianę, a „Historia wersji” przywraca całą stronę sprzed kilku dni lub tygodni. Jedyny wyjątek to usunięcie pliku z biblioteki.</p>
    <p><b>Nie zmniejszaj zdjęć ani filmów samodzielnie.</b> Panel robi to na Twoim komputerze, zanim je wyśle.</p>
    ${tip('Najwygodniej pracować na komputerze, w aktualnej przeglądarce Chrome lub Edge. Drobne poprawki tekstu zrobisz też na telefonie.')}`],
  ['Logowanie', `${img('01-login', 'Ekran logowania')}
    ${key('Wpisz swój login. Wielkość liter nie ma znaczenia.', 'Wpisz hasło. Tu wielkość liter jest ważna. Przycisk „Pokaż” odsłania wpisany tekst.', 'Kliknij „Zaloguj się”.')}
    <p>Login i hasło dostajesz osobno, dla bezpieczeństwa nie ma ich w tej instrukcji. Po pierwszym logowaniu zmień hasło w zakładce <b>Konta</b>.</p>
    ${tip('Dodaj adres erykploplis.com/admin/ do zakładek przeglądarki.')}`],
  ['Pulpit', `<p>To pierwszy ekran po zalogowaniu.</p>${img('02-pulpit', 'Pulpit panelu')}
    ${key('Menu panelu.', 'Skróty do najczęstszych zmian.', 'Stan strony: czy wszystko jest zapisane i widoczne dla gości.', '„Opublikuj” wysyła zmiany na stronę. Przycisk jest szary, gdy nie ma nic nowego.', 'Ta instrukcja, zawsze pod ręką.')}`],
  ['Edytor strony', `<p>Po lewej jest lista działów, po prawej podgląd strony.</p>${img('03-edytor', 'Edytor strony')}
    ${key('Wybór strony: główna albo jedna z podstron.', 'Działy w takiej kolejności jak na stronie. Kliknij nazwę, aby edytować.', 'Oko ukrywa dział bez usuwania. Strzałki obok przesuwają go wyżej lub niżej.', 'Dodaje nowy, własny dział.', 'Język treści: polski albo angielski.', 'Podgląd na komputerze albo na telefonie.', 'Podgląd. Kliknij w nim dowolny element, aby go edytować.')}`],
  ['Zmiana tekstu', `<p>Kliknij tekst w podglądzie i pisz. Możesz też pisać w polu po lewej, efekt jest ten sam.</p>${img('04-klik', 'Edycja tekstu')}
    ${key('Pole klikniętego tekstu.', 'Cofa ostatnią zmianę. Strzałka obok ją ponawia.', 'Wraca do listy działów.')}
    <p>Szkic zapisuje się sam po około sekundzie. Napis u góry zmieni się na „Zapisano w szkicu. Goście jeszcze tego nie widzą”.</p>`],
  ['Życiorys i pogrubienia', `<p>Edytor strony → <b>O mnie</b>.</p>${img('06-zyciorys', 'Edycja życiorysu')}
    ${key('Pogrubienie. Zaznacz słowa myszą i kliknij <b>B</b>. Drugie kliknięcie usuwa pogrubienie. Obok jest kursywa.', 'Link. Zaznacz słowa, kliknij „Link” i wklej adres.', 'Tekst życiorysu. Enter zaczyna nowy akapit.')}
    <p>Tekst można wkleić z Worda. Zostaną akapity, pogrubienia i kursywa, a obce czcionki i kolory znikną.</p>`],
  ['Zmiana zdjęcia', `<p>Kliknij zdjęcie w podglądzie albo otwórz dział, w którym się znajduje.</p>${img('05-zdjecie', 'Zmiana zdjęcia')}
    ${key('„Zmień zdjęcie” otwiera bibliotekę. Wybierz zdjęcie z listy albo dodaj nowe z komputera.', 'Przełącznik zamienia zdjęcie na czarno-białe. W każdej chwili można wrócić do koloru.')}
    <p>W polu „Opis zdjęcia” napisz jednym zdaniem, co widać. Korzysta z tego Google i programy czytające strony osobom niewidomym.</p>`],
  ['Galeria zdjęć', `<p>Edytor strony → <b>Media</b> → Galeria zdjęć. Skrót: Pulpit → „Dodaj zdjęcia do galerii”.</p>${img('09-galeria', 'Lista zdjęć w galerii')}
    ${key('Zdjęcia w kolejności na stronie. Kliknij opis, aby zmienić zdjęcie lub jego opis.', 'Strzałki zmieniają kolejność. Można też przeciągnąć zdjęcie za kropki po lewej.', 'Kosz usuwa zdjęcie z galerii. Plik zostaje w bibliotece.', 'Dodaje kolejne zdjęcia.')}
    <p>Pod listą ustawisz szybkość przesuwania galerii: wolno, średnio lub szybko.</p>`],
  ['Wybieranie zdjęć', `<p>To okno otwiera się po kliknięciu „Dodaj zdjęcia” lub „Zmień zdjęcie”.</p>${img('10-wybor', 'Okno wyboru zdjęć')}
    ${key('Dodaje zdjęcia z komputera. Można zaznaczyć kilka naraz.', 'Kliknij zdjęcia, które chcesz dodać. Numer pokazuje kolejność.', 'Zatwierdza wybór.')}
    <p>Pasują zdjęcia JPG, PNG, WebP oraz HEIC z iPhone’a.</p>`],
  ['Nowe nagranie z YouTube', `<p>Edytor strony → <b>Koncerty/Recitale</b>. Skrót: Pulpit → „Dodaj nagranie”.</p>${img('07-youtube', 'Dodawanie filmu z YouTube')}
    ${key('Kliknij „Dodaj nagranie”. Nowe nagranie pojawi się na początku listy.', 'Wklej adres filmu z YouTube i kliknij „Pobierz”. Okładka i czas trwania pobiorą się same.', 'Wpisz kompozytora, na przykład F. Chopin.', 'Popraw tytuł utworu.')}
    <p>Pole „Zacznij od” przyda się, gdy utwór zaczyna się w środku dłuższego nagrania. Film na YouTube musi być publiczny albo niepubliczny, nie może być prywatny.</p>`],
  ['Nagranie z komputera', `<p>Krótki film możesz dodać bez YouTube.</p>${img('25-film', 'Dodawanie filmu z komputera')}
    ${key('Wybierz „Plik z komputera”.', 'Kliknij „Wybierz film”, a potem „Dodaj film z komputera”. Gdy film jest już dodany, przycisk nazywa się „Zmień film”.')}
    <p>Panel zmniejszy film i zrobi okładkę. Inny kadr wybierzesz niżej: wpisz sekundę i kliknij „Weź tę klatkę”. Nie zamykaj karty, dopóki nie zobaczysz „Gotowe”.</p>
    ${tip('Film z komputera może trwać do około 8 minut. Najlepszą jakość mają filmy do około 2 minut. Dłuższe nagrania dodawaj przez YouTube.')}`],
  ['Wersja angielska', `<p>Strona ma dwie wersje językowe. Każdą piszesz osobno.</p>${img('08-english', 'Edycja wersji angielskiej')}
    ${key('Przełącz na „English”. Zmienią się pola i podgląd.', 'Wpisz tłumaczenie. Szary tekst w pustym polu to polska wersja, dla podpowiedzi.')}
    <p>Gdy pole angielskie zostanie puste, na stronie angielskiej pojawi się polski tekst. Panel nie tłumaczy sam. Znaczek PL lub EN przy nazwie pola pokazuje, który język edytujesz.</p>`],
  ['Kontakt', `<p>Edytor strony → <b>Kontakt</b>.</p>${img('20-kontakt', 'Edycja kontaktu')}
    ${key('Numer telefonu.', 'Adres e-mail.')}
    <p>Niżej są adresy profili: YouTube, Spotify, TIDAL, Instagram i Facebook. Wklej pełny adres profilu, a na stronie pojawi się ikona. Puste pole ją ukrywa.</p>`],
  ['Pozostałe działy', `
    <table><tr><th>Dział w edytorze</th><th>Co w nim zmienisz</th></tr>
    <tr><td>Początek strony</td><td>Imię i nazwisko, „Pianista i kompozytor”, krótki opis, dwa zdjęcia, napisy na przyciskach, pseudonim Eiric obok podpisu</td></tr>
    <tr><td>Koncerty/Recitale</td><td>Lista nagrań, nagłówek i tekst obok niego</td></tr>
    <tr><td>Twórczość</td><td>Wydawnictwa EIRIC z okładkami, najpopularniejsze utwory, adresy w Spotify</td></tr>
    <tr><td>Koncerty</td><td>Sale koncertowe, kraje, edukacja, zdjęcie</td></tr>
    <tr><td>Media</td><td>Audycja w Polskim Radiu i galeria zdjęć</td></tr>
    <tr><td>Nagrody</td><td>Lista nagród i zdjęcie</td></tr>
    <tr><td>O mnie</td><td>Życiorys, rekomendacje i opinie</td></tr>
    <tr><td>Kontakt</td><td>Telefon, e-mail, profile w sieci</td></tr></table>
    <h3>Listy działają wszędzie tak samo</h3>
    <p>Nagrody, sale, wydawnictwa i opinie dodajesz jednym przyciskiem. Strzałki zmieniają kolejność, kosz usuwa pozycję, kliknięcie nazwy otwiera ją do edycji. Numery na stronie poprawiają się same.</p>
    <h3>Nazwa działu w menu</h3>
    <p>W większości działów można rozwinąć „Nazwa w menu i nad nagłówkiem”. Możesz tam zmienić nazwę albo wyłączyć dział z menu.</p>`],
  ['Własny dział', `<p>Edytor strony → <b>Dodaj dział</b>. Przydaje się na aktualności, zapowiedź koncertu albo nowy projekt.</p>${img('12-dzial-gotowy', 'Nowy dział')}
    ${key('Tekst działu.', 'Miejsce zdjęć: pod tekstem, po lewej albo po prawej.')}
    <p>Niżej dodasz zdjęcia, filmy i przycisk z linkiem, na przykład do biletów. Puste elementy nie pojawiają się na stronie. Dział przesuniesz strzałkami na liście działów. Aby był w menu, włącz „Pokaż w menu”.</p>`],
  ['Nowa podstrona', `<p>Podstrona ma własny adres i może mieć wiele działów. Zakładka <b>Podstrony</b> → „Nowa podstrona”.</p>${img('13-podstrona', 'Tworzenie podstrony')}
    ${key('Wpisz tytuł. Adres utworzy się sam i później już się nie zmienia.', 'Kliknij „Utwórz”. Otworzy się edytor nowej strony.')}
    <p>Najpierw ustaw tytuł, wstęp i opis dla Google. Potem kliknij „Wszystkie działy” i wypełnij treść tak samo jak na stronie głównej.</p>`],
  ['Lista podstron', `${img('15-podstrony', 'Lista podstron')}
    ${key('Ukrywa lub pokazuje podstronę.', 'Otwiera ją w edytorze.', 'Usuwa podstronę. Po publikacji jej adres przestanie działać.')}
    <p>Gdy w menu jest dużo pozycji, na komputerze zamieni się ono w jeden przycisk „Menu”. To celowe, dzięki temu napisy się nie stłoczą.</p>`],
  ['Biblioteka plików', `<p>Zakładka <b>Zdjęcia i filmy</b> zawiera wszystkie pliki strony.</p>${img('23-biblioteka', 'Biblioteka plików')}
    ${key('Wynik wgrywania. Tu film zmniejszył się z 72,7 MB do 12,3 MB.', 'Wybór rodzaju plików.', 'Kliknij plik, aby go powiększyć lub usunąć. „Nieużywane” oznacza, że nie ma go na stronie.', 'Zajęte miejsce.')}
    <p>Pliki można też przeciągnąć myszą na pole u góry. Pliku używanego na stronie panel nie pozwoli usunąć.</p>
    ${tip('Usunięcie pliku z biblioteki jest ostateczne. Tego jednego nie da się cofnąć.')}`],
  ['Ile się zmieści', `
    <p>Na zdjęcia, filmy i nagrania jest <b>1 GB</b> miejsca. Na początku zajęte jest około 6 MB, czyli mniej niż 1%.</p>
    <table><tr><th>Co dodajesz</th><th>Ile zajmuje</th><th>Ile zmieści się w 1 GB</th></tr>
    <tr><td>Zdjęcie</td><td>zwykle do 1 MB</td><td>około 1000</td></tr>
    <tr><td>Film z komputera</td><td>najwyżej około 45 MB</td><td>co najmniej 20</td></tr>
    <tr><td>Film z YouTube</td><td>tylko okładka</td><td>praktycznie bez ograniczeń</td></tr>
    <tr><td>Teksty</td><td>prawie nic</td><td>bez ograniczeń</td></tr></table>
    <p>Zdjęcia, filmy i nagrania korzystają z tego samego miejsca, dlatego liczby w tabeli dotyczą każdego rodzaju osobno.</p>
    <h3>Jak nie zapełnić strony</h3>
    <p>Koncerty i długie nagrania publikuj na YouTube, a na stronie wklejaj adres. Film wygląda wtedy tak samo i nie zajmuje miejsca.</p>
    <p>Zajęte miejsce widać na Pulpicie i w bibliotece. Gdy pasek zrobi się czerwony, usuń pliki oznaczone jako „nieużywane”.</p>
    <p>Gdyby kiedyś 1 GB nie wystarczył, miejsce można powiększyć w płatnym planie usługi, w której przechowywane są pliki.</p>`],
  ['Muzyka w tle', `<p>Zakładka <b>Ustawienia</b> → Muzyka w tle.</p>${img('17-muzyka', 'Ustawienia muzyki')}
    ${key('Włącza i wyłącza muzykę na stronie.', 'Tytuł, który widać w menu.', 'Nowe nagranie z komputera: MP3, WAV lub M4A.')}
    <p>Po wybraniu pliku posłuchaj go i wpisz początek oraz koniec fragmentu, na przykład od 0:23 do 1:25. Kliknij „Użyj tego fragmentu” i popraw tytuł. Muzyka rusza po pierwszym kliknięciu gościa, bo przeglądarki nie pozwalają na to wcześniej.</p>`],
  ['Strona w Google', `<p>Zakładka <b>Ustawienia</b> → Strona w Google.</p>${img('16-google', 'Ustawienia Google')}
    ${key('Tytuł, najlepiej do 60 znaków.', 'Opis, najlepiej do 160 znaków. Licznik jest pod polem.')}
    <p>Ramka u góry pokazuje, jak wynik może wyglądać. Google odświeża wyniki po swojemu, zwykle trwa to od kilku dni do kilku tygodni, i czasem sam dobiera inny opis.</p>`],
  ['Publikowanie', `${img('21-publikuj', 'Okno publikacji')}
    ${key('Kliknij „Opublikuj” w prawym górnym rogu, a potem potwierdź.')}
    <h3>Co oznacza napis u góry</h3>
    <table><tr><td>Zapisuję szkic…</td><td>Poczekaj chwilę, nie zamykaj karty.</td></tr>
    <tr><td>Zapisano w szkicu. Goście jeszcze tego nie widzą</td><td>Zmiany są bezpieczne, ale czekają na publikację.</td></tr>
    <tr><td>Strona się aktualizuje</td><td>Trwa to od kilku minut do około pół godziny. Możesz zamknąć panel.</td></tr>
    <tr><td>Strona jest aktualna</td><td>Goście widzą wszystko, co jest w panelu.</td></tr></table>`],
  ['Historia wersji', `<p>Każda publikacja zostaje zapisana. Panel przechowuje 60 ostatnich.</p>${img('18-wersje', 'Historia wersji')}
    ${key('Przy najnowszej wersji: „Odrzuć zmiany w szkicu”. Szkic wraca do tego, co jest teraz opublikowane. Przy starszych wersjach przycisk nazywa się „Przywróć”.')}
    <p>Przywrócenie zmienia tylko szkic. Obejrzyj go w edytorze i kliknij „Opublikuj”, jeśli tak ma wyglądać strona.</p>`],
  ['Konta i hasła', `${img('19-konta', 'Konta')}
    ${key('Zmiana hasła. Nowe hasło musi mieć co najmniej 8 znaków.', 'Nowe konto dla drugiej osoby. Widzi to tylko administrator.')}
    <p>Najlepiej, gdy każda osoba ma własne konto. <b>Redaktor</b> zmienia i publikuje stronę. <b>Administrator</b> dodatkowo zakłada i usuwa konta.</p>
    <p>Nie ma odzyskiwania hasła przez e-mail. Nowe hasło ustawi administrator w tej zakładce. Jeśli to on je zapomniał, pomoże wykonawca strony.</p>`],
  ['Gdy coś nie działa', `
    <h3>Nie widzę zmian na stronie</h3><p>Sprawdź napis u góry panelu. Jeśli strona jest aktualna, odśwież ją: Ctrl+F5, a na Macu Cmd+Shift+R.</p>
    <h3>„Nie zapisano. Próbuję ponownie…”</h3><p>Najczęściej to przerwa w internecie. Nie zamykaj karty, panel sam ponowi zapis.</p>
    <h3>„Strona zmieniła się w innym oknie”</h3><p>Panel jest otwarty w dwóch miejscach naraz. Wczytaj najnowszą treść i powtórz ostatnią zmianę.</p>
    <h3>Film nie chce się dodać</h3><p>Otwórz panel w Chrome lub Edge na komputerze. Jeśli film trwa dłużej niż 8 minut, dodaj go na YouTube.</p>
    <h3>YouTube nie pokazuje filmu</h3><p>Sprawdź na YouTube, czy film nie jest prywatny i czy ma włączone „Zezwalaj na umieszczanie na stronach”.</p>
    <h3>Coś zniknęło</h3><p>Kliknij strzałkę „Cofnij”. Jeśli to nie wystarczy, otwórz „Historię wersji”. Sprawdź też, czy dział nie jest ukryty: ma wtedy przekreślone oko.</p>
    <h3>Nie mogę usunąć pliku</h3><p>Jest używany na stronie. Usuń go z działu, opublikuj zmiany i spróbuj ponownie.</p>`],
];
const toc = P.map(([t], i) => `<li><a href="#s${i + 1}"><span>${t}</span><b>${i + 3}</b></a></li>`).join('');
const html = `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Instrukcja edycji strony erykploplis.com</title><style>
@font-face{font-family:Jost;font-weight:100 900;src:url(${font('latin-ext')});unicode-range:U+0100-02FF,U+1E00-1EFF,U+2020-20CF}@font-face{font-family:Jost;font-weight:100 900;src:url(${font('latin')});unicode-range:U+0000-00FF,U+2000-201F,U+2020-206F,U+2190-2193,U+2212}
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:400 13pt/1.45 Jost,Arial,sans-serif;color:#16161a;-webkit-print-color-adjust:exact}
section{width:210mm;height:297mm;padding:17mm 18mm 20mm;position:relative;break-after:page;overflow:hidden}section:last-child{break-after:auto}
h1{font-size:25pt;line-height:1.1;font-weight:600;margin:0 0 5mm}h3{font-size:13.5pt;font-weight:600;margin:5.5mm 0 1mm}p{margin:0 0 3mm}h1+p{margin-bottom:4mm}
img{display:block;width:100%;border:1px solid #cfcdc7;border-radius:2mm;margin:0 0 5mm}
ol{margin:0 0 4mm;padding:0;list-style:none;counter-reset:n}ol li{counter-increment:n;position:relative;padding-left:10mm;margin-bottom:2.2mm;min-height:6.5mm}ol li::before{content:counter(n);position:absolute;left:0;top:0;width:6.5mm;height:6.5mm;border-radius:50%;background:#d8232a;color:#fff;font-weight:600;font-size:10.5pt;line-height:6.5mm;text-align:center}
.tip{background:#f2efe8;border-radius:2mm;padding:3.5mm 4.5mm;margin-top:4mm}
table{width:100%;border-collapse:collapse;margin:1mm 0 5mm}td,th{text-align:left;vertical-align:top;padding:2.4mm 4mm 2.4mm 0;border-bottom:1px solid #d9d7d1}th{font-weight:600}td:first-child{width:36%;font-weight:500}
.no{position:absolute;right:18mm;bottom:9mm;font-size:10pt;color:#6b6b73}.ft{position:absolute;left:18mm;bottom:9mm;font-size:10pt;color:#6b6b73}
.cover{background:#0b0b0c;color:#f2eee4;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:26mm}.cover h1{font-size:44pt;margin:0 0 6mm;max-width:150mm}.cover p{font-size:15pt;color:#c9c5ba;margin:0 0 2mm}.cover img{width:62mm;border:0;border-radius:0;position:absolute;left:18mm;top:20mm;margin:0;filter:invert(1)}
.toc{font-size:12pt}.toc li{padding:0;margin:0;min-height:0}.toc li::before{display:none}.toc a{display:flex;justify-content:space-between;color:inherit;text-decoration:none;padding:1.75mm 0;border-bottom:1px solid #e0dfdb}.toc b{font-weight:500}
</style><section class="cover"><h1>Jak edytować stronę Eryka Ploplisa</h1><p>erykploplis.com/admin/</p><p>Instrukcja krok po kroku</p></section>
<section><h1>Spis treści</h1><ol class="toc">${toc}</ol><span class="no">2</span></section>
${P.map(([t, b], i) => `<section id="s${i + 1}"><h1>${t}</h1><div>${b}</div><span class="ft">Instrukcja edycji strony erykploplis.com</span><span class="no">${i + 3}</span></section>`).join('')}`;
const f = join(dir, 'instrukcja.html');
writeFileSync(f, html);
execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless', '--no-pdf-header-footer', '--allow-file-access-from-files', '--virtual-time-budget=4000', `--print-to-pdf=${out}`, 'file://' + f], { stdio: 'ignore', timeout: 50000 });
console.log('stron:', P.length + 2);
