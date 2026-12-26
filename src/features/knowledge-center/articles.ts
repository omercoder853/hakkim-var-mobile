import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import consumerRights from '../../../knowledge-base/consumer-rights.md';
import law6502 from '../../../knowledge-base/law-6502.md';
import constitutionalRights from '../../../knowledge-base/constitutional-rights.md';
import defectiveGoodsServices from '../../../knowledge-base/defective-goods-services.md';
import distanceSales from '../../../knowledge-base/distance-sales.md';
import onlineShopping from '../../../knowledge-base/online-shopping-and-withdrawal.md';
import warrantyReturns from '../../../knowledge-base/warranty-and-returns.md';
import personalData from '../../../knowledge-base/personal-data-protection.md';
import financialRights from '../../../knowledge-base/financial-consumer-rights.md';
import subscriptions from '../../../knowledge-base/subscription-agreements.md';
import deliveryProblems from '../../../knowledge-base/delivery-problems.md';
import consumerArbitration from '../../../knowledge-base/consumer-arbitration-committee.md';

type MarkdownAssetModule = number | string | { uri: string; width: number; height: number };

type ArticleDefinition = {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  updatedAt: string;
  featured?: boolean;
  markdownModule: MarkdownAssetModule;
  sources: { title: string; url: string }[];
  relatedSlugs: string[];
};

export type KnowledgeArticle = Omit<ArticleDefinition, 'markdownModule'> & { markdown: string };

const articleDefinitions: ArticleDefinition[] = [
  {
    slug: 'tuketici-haklarina-genel-bakis',
    title: 'Tüketici haklarına genel bakış',
    description: 'Bir ürün veya hizmet alırken sahip olduğunuz temel hakları ve ilk başvuru yollarını öğrenin.',
    keywords: ['tüketici', 'satıcı', 'bilgilendirme', 'haksız şart', 'başvuru'],
    updatedAt: '2026-12-26',
    featured: true,
    markdownModule: consumerRights,
    sources: [
      { title: '6502 sayılı Kanun (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Ticaret Bakanlığı Tüketici Bilgilendirme', url: 'https://tuketici.ticaret.gov.tr/' },
    ],
    relatedSlugs: [
      '6502-sayili-kanun-rehberi',
      'ayipli-mal-ve-hizmet',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: '6502-sayili-kanun-rehberi',
    title: '6502 sayılı Kanun: temel çerçeve',
    description: 'Tüketicinin Korunması Hakkında Kanun’un kapsamını, temel kavramlarını ve önemli düzenlemelerini keşfedin.',
    keywords: ['6502', 'kanun', 'tüketici işlemi', 'satıcı', 'sağlayıcı'],
    updatedAt: '2026-12-26',
    featured: true,
    markdownModule: law6502,
    sources: [
      { title: '6502 sayılı Kanun (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr/' },
    ],
    relatedSlugs: [
      'tuketici-haklarina-genel-bakis',
      'ayipli-mal-ve-hizmet',
      'mesafeli-satis-sozlesmeleri',
    ],
  },
  {
    slug: 'anayasal-haklar-ve-tuketici',
    title: 'Anayasa, temel haklar ve tüketicinin korunması',
    description: 'Tüketicinin korunması ve hak arama özgürlüğünün anayasal dayanaklarına genel bakış.',
    keywords: ['anayasa', 'temel hak', 'hak arama', 'eşitlik', 'tüketici'],
    updatedAt: '2026-12-26',
    markdownModule: constitutionalRights,
    sources: [
      { title: 'Türkiye Cumhuriyeti Anayasası (Anayasa Mahkemesi)', url: 'https://www.anayasa.gov.tr/tr/mevzuat/anayasa/' },
      { title: 'Anayasa (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.2709.pdf' },
    ],
    relatedSlugs: [
      'tuketici-haklarina-genel-bakis',
      'kvkk-kisisel-veri-haklari',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'ayipli-mal-ve-hizmet',
    title: 'Ayıplı mal ve ayıplı hizmette tüketici hakları',
    description: 'Ürün veya hizmet sözleşmeye uygun değilse başvurabileceğiniz seçimlik hakları ve süreleri öğrenin.',
    keywords: ['ayıplı mal', 'ayıplı hizmet', 'ücretsiz onarım', 'bedel indirimi', 'değişim', 'ispat'],
    updatedAt: '2026-12-26',
    featured: true,
    markdownModule: defectiveGoodsServices,
    sources: [
      { title: '6502 sayılı Kanun, m. 8-16 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Ticaret Bakanlığı Tüketici Bilgilendirme', url: 'https://tuketici.ticaret.gov.tr/' },
    ],
    relatedSlugs: [
      'garanti-ve-iade-haklari',
      'tuketici-haklarina-genel-bakis',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'mesafeli-satis-sozlesmeleri',
    title: 'Mesafeli satış sözleşmeleri',
    description: 'İnternet, telefon veya benzeri uzaktan yöntemlerle yapılan satışlarda ön bilgilendirme ve sözleşme kurallarını inceleyin.',
    keywords: ['mesafeli satış', 'ön bilgilendirme', 'satıcı', 'cayma', 'teslimat'],
    updatedAt: '2026-12-26',
    markdownModule: distanceSales,
    sources: [
      { title: '6502 sayılı Kanun, m. 48 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Mesafeli Sözleşmeler Yönetmeliği (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/' },
    ],
    relatedSlugs: [
      'internet-alisverisi-ve-cayma-hakki',
      'kargo-ve-teslimat-sorunlari',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'internet-alisverisi-ve-cayma-hakki',
    title: 'İnternet alışverişinde cayma hakkı',
    description: 'Mesafeli alışverişte cayma hakkının genel süresini, kullanımını ve kanuni istisnalarını öğrenin.',
    keywords: ['internet alışverişi', '14 gün', 'cayma hakkı', 'iade', 'istisna'],
    updatedAt: '2026-12-26',
    markdownModule: onlineShopping,
    sources: [
      { title: '6502 sayılı Kanun, m. 48 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Mesafeli Sözleşmeler Yönetmeliği (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/' },
    ],
    relatedSlugs: [
      'mesafeli-satis-sozlesmeleri',
      'garanti-ve-iade-haklari',
      'kargo-ve-teslimat-sorunlari',
    ],
  },
  {
    slug: 'garanti-ve-iade-haklari',
    title: 'Garanti, ücretsiz onarım ve iade',
    description: 'Garanti belgesi yükümlülüğünü, ücretsiz onarım hakkını ve cayma hakkı ile ayıp haklarının farkını öğrenin.',
    keywords: ['garanti', 'ücretsiz onarım', 'iade', 'garanti belgesi', 'değişim'],
    updatedAt: '2026-12-26',
    markdownModule: warrantyReturns,
    sources: [
      { title: '6502 sayılı Kanun, m. 11 ve 56 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Garanti Belgesi Yönetmeliği (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/' },
    ],
    relatedSlugs: [
      'ayipli-mal-ve-hizmet',
      'internet-alisverisi-ve-cayma-hakki',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'kvkk-kisisel-veri-haklari',
    title: 'KVKK kapsamında kişisel veri hakları',
    description: 'Kişisel verilerinizin işlenmesi hakkında bilgi alma, düzeltme, silme ve Kurula şikâyet yollarını inceleyin.',
    keywords: ['KVKK', 'kişisel veri', 'veri sorumlusu', 'silme', 'düzeltme', 'şikâyet'],
    updatedAt: '2026-12-26',
    markdownModule: personalData,
    sources: [
      { title: '6698 sayılı Kanun (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6698.pdf' },
      { title: 'Kişisel Verileri Koruma Kurumu', url: 'https://www.kvkk.gov.tr/' },
    ],
    relatedSlugs: [
      'anayasal-haklar-ve-tuketici',
      'tuketici-haklarina-genel-bakis',
      'internet-alisverisi-ve-cayma-hakki',
    ],
  },
  {
    slug: 'bankacilik-ve-finansal-tuketici-haklari',
    title: 'Bankacılık ve finansal tüketici hakları',
    description: 'Tüketici kredisi, kredi kartı ve yetkisiz işlem uyuşmazlıklarında izlenebilecek temel yollar.',
    keywords: ['banka', 'kredi', 'kredi kartı', 'ücret', 'yetkisiz işlem', 'erken ödeme'],
    updatedAt: '2026-12-26',
    markdownModule: financialRights,
    sources: [
      { title: '6502 sayılı Kanun (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Bankacılık Düzenleme ve Denetleme Kurumu', url: 'https://www.bddk.org.tr/' },
      { title: 'Türkiye Cumhuriyet Merkez Bankası', url: 'https://www.tcmb.gov.tr/' },
    ],
    relatedSlugs: [
      'tuketici-hakem-heyetine-basvuru',
      'tuketici-haklarina-genel-bakis',
      'abonelik-sozlesmeleri-ve-fesih',
    ],
  },
  {
    slug: 'abonelik-sozlesmeleri-ve-fesih',
    title: 'Abonelik sözleşmeleri ve fesih',
    description: 'Abonelik başlatma, ücretlendirme ve sözleşmeyi sona erdirme sürecinde dikkat edilmesi gerekenler.',
    keywords: ['abonelik', 'fesih', 'iptal', 'taahhüt', 'ücret'],
    updatedAt: '2026-12-26',
    markdownModule: subscriptions,
    sources: [
      { title: '6502 sayılı Kanun, m. 52 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Abonelik Sözleşmeleri Yönetmeliği (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/' },
    ],
    relatedSlugs: [
      'tuketici-haklarina-genel-bakis',
      'ayipli-mal-ve-hizmet',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'kargo-ve-teslimat-sorunlari',
    title: 'Kargo ve teslimat sorunları',
    description: 'Geciken, kaybolan veya hasarlı teslimatlarda satıcıya ve ilgili kurumlara nasıl başvurabileceğinizi öğrenin.',
    keywords: ['kargo', 'teslimat', 'gecikme', 'hasar', 'kayıp paket'],
    updatedAt: '2026-12-26',
    markdownModule: deliveryProblems,
    sources: [
      { title: '6502 sayılı Kanun, m. 48 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Ticaret Bakanlığı Tüketici Bilgilendirme', url: 'https://tuketici.ticaret.gov.tr/' },
    ],
    relatedSlugs: [
      'mesafeli-satis-sozlesmeleri',
      'internet-alisverisi-ve-cayma-hakki',
      'tuketici-hakem-heyetine-basvuru',
    ],
  },
  {
    slug: 'tuketici-hakem-heyetine-basvuru',
    title: 'Tüketici Hakem Heyetine başvuru',
    description: 'Başvuru öncesi belgeleri hazırlama, TÜBİS üzerinden müracaat ve karar sonrası itiraz süreci.',
    keywords: ['hakem heyeti', 'TÜBİS', 'e-Devlet', 'başvuru', 'parasal sınır', 'itiraz'],
    updatedAt: '2026-12-26',
    featured: true,
    markdownModule: consumerArbitration,
    sources: [
      { title: '6502 sayılı Kanun, m. 68 ve 70 (Mevzuat Bilgi Sistemi)', url: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6502.pdf' },
      { title: 'Ticaret Bakanlığı Tüketici Bilgilendirme', url: 'https://tuketici.ticaret.gov.tr/' },
      { title: 'e-Devlet Kapısı', url: 'https://www.turkiye.gov.tr/' },
    ],
    relatedSlugs: [
      'tuketici-haklarina-genel-bakis',
      'ayipli-mal-ve-hizmet',
      'kargo-ve-teslimat-sorunlari',
    ],
  },
];

export async function loadKnowledgeArticles(): Promise<KnowledgeArticle[]> {
  return Promise.all(
    articleDefinitions.map(async ({ markdownModule, ...article }) => {
      const asset = await Asset.fromModule(markdownModule).downloadAsync();
      let markdown: string;

      if (Platform.OS === 'web') {
        const response = await fetch(asset.uri);
        if (!response.ok) {
          throw new Error(`Bilgi içeriği yüklenemedi: ${article.slug} (${response.status})`);
        }
        markdown = await response.text();
      } else {
        if (!asset.localUri) {
          throw new Error(`Bilgi içeriği cihazda bulunamadı: ${article.slug}`);
        }
        markdown = await new File(asset.localUri).text();
      }

      return { ...article, markdown };
    }),
  );
}

export function normalizeKnowledgeSearch(value: string) {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/[ıİ]/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
