# Yeni bulunan sorunlar (sade anlatım)

Kaynak: `backend-securityv2.md` — “Yeni Güvenlik Bulguları”  
Amaç: Arkadaşa terim kullanmadan anlatmak.

---

## A) Fiyat değişikliği ekranda yok ama arkadan yapılabiliyor

Ekranda ustaya “fiyatı değiştir” kutusu gösterilmiyor; sadece yönetici görüyor. Ama sistemin arkasında fiyatı değiştiren kapı hâlâ usta hesabıyla da açılabiliyor.

Yani vitrinde yasak, arka kapıda serbest. Biri ustayla giriş yapıp o kapıyı bilerek çağırırsa parçanın satış fiyatını yönetici olmadan değiştirebilir; kasa / fiyat hesabı bozulur.

---

## B) Yüklenen fotoğraf “hangi dükkana ait?” diye sorulmuyor

Fotoğrafı görmek için giriş şart. Ama sistem “bu foto bizim dükkanın mı?” diye bakmıyor. Adres çok karmaşık olduğu için rastgele bulmak zor; yine de adres bir şekilde eline geçerse (paylaşım, ekran görüntüsü, başka yerden sızma) başka dükkanın kullanıcısı da o fotoğrafı açabilir.

Tek dükkanlı kullanımda risk düşük; birden fazla dükkan aynı sistemde olursa daha önemli.

---

## C) Yanlış şifre kilidi tek makinede çalışıyor, kolayca şaşırtılabilir

Bir süre yanlış şifre denince kilitleme var — bu iyi. Ama kilit sayacı bilgisayarın kendi geçici belleğinde duruyor: sunucu yeniden başlayınca veya birden fazla sunucu olunca sayaç dağılır, kilitleme zayıflar.

Ayrıca “nereden geliyorsun?” bilgisini tarayıcının söylediği adrese fazla güveniyor olabilir. Aradaki kapı doğru ayarlanmazsa biri “ben başka yerdenim” diye numarayı kandırıp kilidi aşmaya çalışabilir.

Özet: Evde / tek sunucuda işe yarar; internete çok sunuculu açınca yetersiz kalabilir.

---

## D) Eski, ekranda kullanılmayan kapılar hâlâ açık

Araç ekleme / durum değiştirme için yeni, düzgün kurallı yollar yazılmış. Ama eski kopyalar da sistemde duruyor; ekran onları kullanmasa bile biri doğrudan o eski kapıları çağırabilir.

Eski kapıda usta araç eklerken fiyat yazabiliyor; yeni kapıda yazamıyor. Yani düzeltme bir kapıya geldi, diğerinde unutulmuş — arka kapıdan eski kurallar geçerli.

---

## E) Araç durumu istediğin adıma zıplatılabiliyor

İş akışı aslında sırayla ilerlemeli (tamir → fiyat → ödeme → kapalı gibi). Ama bir kapı, araca yetkisi olan kişinin durumu doğrudan “kapalı” gibi bir adıma atmasına izin veriyor; ödeme / fiyat adımları atlanabilir.

Ekranda bu akış şu an görünmeyebilir; kapı yine de çağrılabilir. Sonuç: iş listesi ve raporlar gerçeği yansıtmaz.

---

## F) İlk kurulumda bilinen yönetici şifresi

Sistem ilk kez doldurulurken hâlâ sabit bir yönetici adı ve şifre oluşturulup konsola yazılıyor (`admin` / bilinen şifre). Production’da bu adım çalışırsa herkesin bildiği anahtar kapıda kalmış olur. Bu eski rapordan kalan, hâlâ kapanmamış konu.

---

## G) Bazı iç işlemler şifre kilitini de gereksiz yere çekiyor

Usta sil / güncelle gibi işlemlerde sistem bazen “var mı?” diye bakarken şifrenin kilitli halini de birlikte alıyor. Ekrana gitmiyor; yine de gereksiz. Yarın bir hata kaydına düşerse risk artar. Düşük öncelik; “ihtiyaç kadar bilgi al” kuralı.

---

## H) Foto yüklemede “çok yükleme” freni yok

Giriş yapmış biri peş peşe büyük dosya yükleyebilir; “bu kadar yeter” kotası / yavaşlatma yok. Diski doldurup sistemi zorlamak mümkün. Tek tek dosya boyutu sınırlı, ama adet sınırı yok.

---

## Arkadaşa tek cümlelik özet

Eski büyük deliklerin çoğu kapanmış; şimdi asıl mesele şu: **ekranda gizlenen işler sunucuda hâlâ serbest**, **eski yedek kapılar duruyor**, **giriş kilidi tek sunucuya göre**, **fotoğraflar dükkan ayrımı yapmıyor**, **kurulum şifresi hâlâ bilinen**.
