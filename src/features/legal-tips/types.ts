export type LegalTip = {
  No: number;
  Kategori: string;
  Baslik: string;
  Aciklama: string;
  Yasal_Dayanak: string;
  Madde_ve_Ilgili_Hukum: string;
};

export type SavedLegalTip = {
  index: number;
  item: LegalTip;
  savedAt: string;
};
