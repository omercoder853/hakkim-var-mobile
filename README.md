# Hakkım Var

Hakkım Var, dört alt menüye sahip bir Expo / React Native tüketici hakları uygulamasıdır:

- Ana sayfa
- Modüller
- Başvurular
- Profil

Modüller ekranında ürün kusuru analizi, hak ve mevzuat rehberi, belge hazırlama,
firma ihtarları, TÜBİS başvuru rehberi ve ürün/içerik analizi araçları bulunur.

Ana sayfadaki **Bilgi Merkezi**, tüketici hakları ve ilgili mevzuat hakkında
aranabilir rehberler sunar. İçerikler `knowledge-base/` altındaki Markdown
dosyalarında tutulur; arama başlık, açıklama ve içerik metnini kapsar. Rehberler
uygulama içinde çevrim dışı olarak da görüntülenebilir.

## Get started

Bağımlılıkları `npm install` ile yükleyin, ardından uygulamayı başlatın:

```bash
npx expo start
```

Uygulama Expo Router kullanır. Ekran rotaları `src/app/`, özellik düzenleri ve
modül kartları `src/features/` klasöründedir.
