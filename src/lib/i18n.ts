export type Locale = 'tr' | 'en'

export type TranslationKey =
  | 'nav.howItWorks'
  | 'nav.features'
  | 'nav.templates'
  | 'nav.faq'
  | 'cta.getStarted'
  | 'cta.learnMore'
  | 'lang.tr'
  | 'lang.en'
  | 'hero.headline'
  | 'hero.subhead'
  | 'hero.primaryCta'
  | 'hero.secondaryCta'
  | 'hero.trustLine1'
  | 'hero.trustLine2'
  | 'hero.trustLine3'
  | 'howItWorks.title'
  | 'howItWorks.subtitle'
  | 'howItWorks.step1.title'
  | 'howItWorks.step1.desc'
  | 'howItWorks.step2.title'
  | 'howItWorks.step2.desc'
  | 'howItWorks.step3.title'
  | 'howItWorks.step3.desc'
  | 'features.title'
  | 'features.subtitle'
  | 'features.photoToReel.title'
  | 'features.photoToReel.desc'
  | 'features.aiCopy.title'
  | 'features.aiCopy.desc'
  | 'features.businessFit.title'
  | 'features.businessFit.desc'
  | 'features.instagram.title'
  | 'features.instagram.desc'
  | 'features.preview.title'
  | 'features.preview.desc'
  | 'features.approval.title'
  | 'features.approval.desc'
  | 'templates.title'
  | 'templates.subtitle'
  | 'templates.category.food.title'
  | 'templates.category.food.desc'
  | 'templates.category.coffee.title'
  | 'templates.category.coffee.desc'
  | 'templates.category.campaign.title'
  | 'templates.category.campaign.desc'
  | 'templates.category.newProduct.title'
  | 'templates.category.newProduct.desc'
  | 'templates.category.place.title'
  | 'templates.category.place.desc'
  | 'trust.title'
  | 'trust.subtitle'
  | 'trust.approvalGuarantee'
  | 'faq.title'
  | 'faq.subtitle'
  | 'faq.q1'
  | 'faq.q2'
  | 'faq.q3'
  | 'faq.q4'
  | 'faq.q5'
  | 'faq.q6'
  | 'faq.a1'
  | 'faq.a2'
  | 'faq.a3'
  | 'faq.a4'
  | 'faq.a5'
  | 'faq.a6'
  | 'auth.login'
  | 'auth.loginDescription'
  | 'auth.signIn'
  | 'auth.signUp'
  | 'auth.email'
  | 'auth.password'
  | 'auth.confirmPassword'
  | 'auth.newPassword'
  | 'auth.noAccount'
  | 'auth.forgotPassword'
  | 'auth.generalError'
  | 'auth.passwordMismatch'
  | 'footer.product'
  | 'footer.howItWorks'
  | 'footer.features'
  | 'footer.templates'
  | 'footer.faq'
  | 'footer.company'
  | 'footer.privacy'
  | 'footer.terms'
  | 'footer.contact'
  | 'footer.copyright'
  | 'skip.link'
  | 'aria.langSwitch'
  | 'aria.menu'
  | 'workspace.workspace'
  | 'workspace.create'
  | 'workspace.name'
  | 'workspace.sector'
  | 'workspace.description'
  | 'workspace.brandName'
  | 'workspace.brandColor'
  | 'workspace.brandVoice'
  | 'workspace.creating'
  | 'workspace.createError'

export const translations: Record<Locale, Record<TranslationKey, string>> = {
  tr: {
    'nav.howItWorks': 'Nasıl Çalışır',
    'nav.features': 'Özellikler',
    'nav.templates': 'Şablonlar',
    'nav.faq': 'SSS',
    'cta.getStarted': 'Ücretsiz Başla',
    'cta.learnMore': 'Daha Fazla',
    'lang.tr': 'TR',
    'lang.en': 'EN',
    'hero.headline': 'Fotoğrafınızdan profesyonel Instagram Reels\'i.',
    'hero.subhead':
      'İşletmenizin fotoğraflarını etkileyici videolara dönüştürün. Reklam metninizi hazırlayın, önizleyin ve yalnızca siz onayladığınızda paylaşın.',
    'hero.primaryCta': 'Ücretsiz Başla',
    'hero.secondaryCta': 'Nasıl Çalışır?',
    'hero.trustLine1': 'Sizin onayınız olmadan hiçbir şey paylaşılmaz.',
    'hero.trustLine2': 'Türkçe akıllı metinler.',
    'hero.trustLine3': '5 dakikadan az sürer.',
    'howItWorks.title': 'Nasıl çalışır?',
    'howItWorks.subtitle':
      'Üç basit adımda işletmenizin Instagram varlığını güçlendirin.',
    'howItWorks.step1.title': 'Fotoğrafınızı yükleyin',
    'howItWorks.step1.desc':
      'Ürününüz, yemeğiniz veya mekanınızın fotoğrafını yükleyin. PILUS geri kalanını halleder.',
    'howItWorks.step2.title': 'Video ve metin hazırlanır',
    'howItWorks.step2.desc':
      'Fotoğrafınız bir Reel\'e dönüştürülür ve işletmenize uygun reklam metni yazılır.',
    'howItWorks.step3.title': 'Önizleyin ve onaylayın',
    'howItWorks.step3.desc':
      'Sonucu inceleyin, düzenleyin ve yalnızca onayladığınızda Instagram\'da yayınlayın.',
    'features.title': 'Özellikler',
    'features.subtitle':
      'İşletmeniz için tasarlanmış, kullanımı kolay içerik oluşturma araçları.',
    'features.photoToReel.title': 'Fotoğraftan Reel',
    'features.photoToReel.desc':
      'Tek bir fotoğraftan hareketli, profesyonel bir Instagram Reels\'i oluşturun.',
    'features.aiCopy.title': 'Akıllı reklam metni',
    'features.aiCopy.desc':
      'İşletmenize özel başlık, açıklama ve çağrı-metni önerileri.',
    'features.businessFit.title': 'İşletmeye uygun içerik',
    'features.businessFit.desc':
      'Restoran, kafe, perakende ve güzellik işletmaları için özel şablonlar.',
    'features.instagram.title': 'Doğrudan Instagram\'a yayın',
    'features.instagram.desc':
      'Hesabınızı bağlayın, onaylayın ve Reelinizi Instagram\'da paylaşın.',
    'features.preview.title': 'Önizleme ve düzenleme',
    'features.preview.desc':
      'Videoyu ve metni yayınlamadan önce gözden geçirin ve düzenleyin.',
    'features.approval.title': 'Tam kullanıcı kontrolü',
    'features.approval.desc':
      'Hiçbir şey sizin açık onayınız olmadan yayınlanmaz.',
    'templates.title': 'Şablonlar',
    'templates.subtitle':
      'İşletmenize uygun önişlemeli içerik tasarımları.',
    'templates.category.food.title': 'Yemek ve menü',
    'templates.category.food.desc': 'Lezzetli yemeklerinizi ön plana çıkaran tasarımlar.',
    'templates.category.coffee.title': 'Kahve ve içecek',
    'templates.category.coffee.desc': 'Mekanınızın sıcaklığını yansıtan görseller.',
    'templates.category.campaign.title': 'Kampanya',
    'templates.category.campaign.desc': 'İndirim ve özel tekliflerinizi vurgulayan içerikler.',
    'templates.category.newProduct.title': 'Yeni ürün',
    'templates.category.newProduct.desc': 'Yeni ürünlerinizi tanıtan şablonlar.',
    'templates.category.place.title': 'Mekân tanıtımı',
    'templates.category.place.desc': 'Restoran veya kafe ortamınızı sergileyen videolar.',
    'trust.title': 'Güven ve kontrol',
    'trust.subtitle':
      'İçeriklerinizin tamamı sizin kontrolünüzde.',
    'trust.approvalGuarantee':
      'Sizin onayınız olmadan hiçbir içerik Instagram\'da yayınlanmaz.',
    'faq.title': 'Sıkça sorulan sorular',
    'faq.subtitle': 'PILUS hakkında merak ettiikleriniz.',
    'faq.q1': 'PILUS nasıl çalışır?',
    'faq.q2': 'Video nasıl oluşturulur?',
    'faq.q3': 'Instagram hesabımı bağlayabilir miyim?',
    'faq.q4': 'Paylaşmadan önce videoyu görebilir miyim?',
    'faq.q5': 'Ben onaylamadan paylaşım yapılır mı?',
    'faq.q6': 'Hangi işletmeler kullanabilir?',
    'faq.a1':
      'Fotoğrafınızı yükleyin, PILUS bir Reel ve reklam metni oluşturur, siz önizleyip onayladıktan sonra Instagram\'da yayınlanır.',
    'faq.a2':
      'Fotoğrafınız bir Reel formatındaビデ오\'ya dönüştürülür ve işletmenize uygun metinler eklenir.',
    'faq.a3': 'Evet, Instagram hesabınızı bağlayabilir ve onayladığınızda içerik yayınlanır.',
    'faq.a4': 'Evet, publish etmeden önce videoyu ve metni tamamen görebilir ve düzenleyebilirsiniz.',
    'faq.a5': 'Hayır, hiçbir içerik sizin açık onayınız olmadan paylaşılmaz.',
    'faq.a6':
      'Restoranlar, kafeler, perakende mağazaları ve güzellik işletmaları gibi küçük işletmeler içindir.',
    'auth.login': 'Giriş Yap',
    'auth.loginDescription': 'Hesabınıza giriş yapın.',
    'auth.signIn': 'Giriş Yap',
    'auth.signUp': 'Kayıt Olun',
    'auth.email': 'E-posta',
    'auth.password': 'Şifre',
    'auth.noAccount': 'Hesabınız yok mu?',
    'auth.forgotPassword': 'Şifrenizi mi unuttunuz?',
    'auth.generalError': 'Bir hata oluştu. Tekrar deneyin.',
    'auth.passwordMismatch': 'Şifreler eşleşmiyor.',
    'auth.confirmPassword': 'Şifre (Tekrar)',
    'auth.newPassword': 'Yeni Şifre',
    'footer.product': 'Ürün',
    'footer.howItWorks': 'Nasıl Çalışır',
    'footer.features': 'Özellikler',
    'footer.templates': 'Şablonlar',
    'footer.faq': 'SSS',
    'footer.company': 'Şirket',
    'footer.privacy': 'Gizlilik Politikası',
    'footer.terms': 'Kullanım Koşulları',
    'footer.contact': 'İletişim',
    'footer.copyright': '© 2026 Pilus. Tüm hakları saklıdır.',
    'skip.link': 'Ana içeriğe atla',
    'aria.langSwitch': 'Dili değiştir',
    'aria.menu': 'Ana menüyü aç',
    'workspace.workspace': 'İşletme Yönetimi',
    'workspace.create': 'Yeni İşletme Oluştur',
    'workspace.name': 'İşletme Adı',
    'workspace.sector': 'Sektör',
    'workspace.description': 'Açıklama',
    'workspace.brandName': 'Marka Adı',
    'workspace.brandColor': 'Ana Renk',
    'workspace.brandVoice': 'Marka Tonu',
    'workspace.creating': 'Oluşturuluyor',
    'workspace.createError': 'Bir hata oluştu. İşletme oluşturulamadı.',
  },
  en: {
    'nav.howItWorks': 'How It Works',
    'nav.features': 'Features',
    'nav.templates': 'Templates',
    'nav.faq': 'FAQ',
    'cta.getStarted': 'Get Started Free',
    'cta.learnMore': 'Learn More',
    'lang.tr': 'TR',
    'lang.en': 'EN',
    'hero.headline': 'Professional Instagram Reels from your photo.',
    'hero.subhead':
      'Turn your business photos into engaging videos. Prepare ad copy, preview, and publish only when you approve.',
    'hero.primaryCta': 'Get Started Free',
    'hero.secondaryCta': 'How It Works?',
    'hero.trustLine1': 'Nothing publishes without your approval.',
    'hero.trustLine2': 'Smart copy in Turkish.',
    'hero.trustLine3': 'Takes less than 5 minutes.',
    'howItWorks.title': 'How it works',
    'howItWorks.subtitle':
      'Strengthen your business\'s Instagram presence in three simple steps.',
    'howItWorks.step1.title': 'Upload your photo',
    'howItWorks.step1.desc':
      'Upload your product, food, or venue photo. PILUS handles the rest.',
    'howItWorks.step2.title': 'Video and copy are created',
    'howItWorks.step2.desc':
      'Your photo is turned into a Reel and ad copy is written for your business.',
    'howItWorks.step3.title': 'Preview and approve',
    'howItWorks.step3.desc':
      'Review the result, edit it, and publish to Instagram only when you approve.',
    'features.title': 'Features',
    'features.subtitle':
      'Easy-to-use content creation tools designed for your business.',
    'features.photoToReel.title': 'Photo to Reel',
    'features.photoToReel.desc':
      'Create a moving, professional Instagram Reel from a single photo.',
    'features.aiCopy.title': 'Smart ad copy',
    'features.aiCopy.desc':
      'Headline, description, and call-to-action suggestions tailored to your business.',
    'features.businessFit.title': 'Business-fit content',
    'features.businessFit.desc':
      'Templates designed for restaurants, cafés, retail, and beauty businesses.',
    'features.instagram.title': 'Publish directly to Instagram',
    'features.instagram.desc':
      'Connect your account, approve, and share your Reel on Instagram.',
    'features.preview.title': 'Preview and edit',
    'features.preview.desc':
      'Review and edit your video and copy before publishing.',
    'features.approval.title': 'Full user control',
    'features.approval.desc':
      'Nothing is published without your explicit approval.',
    'templates.title': 'Templates',
    'templates.subtitle': 'Pre-designed content templates for your business.',
    'templates.category.food.title': 'Food & Menu',
    'templates.category.food.desc': 'Designs that highlight your delicious dishes.',
    'templates.category.coffee.title': 'Coffee & Drinks',
    'templates.category.coffee.desc': 'Visuals that reflect the warmth of your venue.',
    'templates.category.campaign.title': 'Campaign',
    'templates.category.campaign.desc': 'Content that highlights your discounts and special offers.',
    'templates.category.newProduct.title': 'New Product',
    'templates.category.newProduct.desc': 'Templates that introduce your new products.',
    'templates.category.place.title': 'Venue Intro',
    'templates.category.place.desc': 'Videos that showcase your restaurant or café space.',
    'trust.title': 'Trust and control',
    'trust.subtitle': 'Your content is entirely under your control.',
    'trust.approvalGuarantee':
      'Nothing is published on Instagram without your explicit approval.',
    'faq.title': 'Frequently asked questions',
    'faq.subtitle': 'Everything you want to know about PILUS.',
    'faq.q1': 'How does PILUS work?',
    'faq.q2': 'How is the video created?',
    'faq.q3': 'Can I connect my Instagram account?',
    'faq.q4': 'Can I see the video before publishing?',
    'faq.q5': 'Is anything published without my approval?',
    'faq.q6': 'Which businesses can use it?',
    'faq.a1':
      'Upload your photo, PILUS creates a Reel and ad copy, you preview and approve, then it is published on Instagram.',
    'faq.a2':
      'Your photo is converted into a Reel video and text is added for your business.',
    'faq.a3':
      'Yes, you can connect your Instagram account and publish content when you approve.',
    'faq.a4':
      'Yes, you can fully view and edit your video and copy before publishing.',
    'faq.a5': 'No, nothing is published without your explicit approval.',
    'faq.a6':
      'Small businesses such as restaurants, cafés, retail stores, and beauty salons.',
    'auth.login': 'Log In',
    'auth.loginDescription': 'Log in to your account.',
    'auth.signIn': 'Sign In',
    'auth.signUp': 'Sign Up',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.noAccount': "Don't have an account?",
    'auth.forgotPassword': 'Forgot your password?',
    'auth.generalError': 'An error occurred. Try again.',
    'auth.passwordMismatch': 'Passwords do not match.',
    'auth.confirmPassword': 'Confirm Password',
    'auth.newPassword': 'New Password',
    'footer.product': 'Product',
    'footer.howItWorks': 'How It Works',
    'footer.features': 'Features',
    'footer.templates': 'Templates',
    'footer.faq': 'FAQ',
    'footer.company': 'Company',
    'footer.privacy': 'Privacy Policy',
    'footer.terms': 'Terms of Service',
    'footer.contact': 'Contact',
    'footer.copyright': '© 2026 Pilus. All rights reserved.',
    'skip.link': 'Skip to main content',
    'aria.langSwitch': 'Switch language',
    'aria.menu': 'Open main menu',
    'workspace.workspace': 'Workspace Management',
    'workspace.create': 'Create Business',
    'workspace.name': 'Business Name',
    'workspace.sector': 'Sector',
    'workspace.description': 'Description',
    'workspace.brandName': 'Brand Name',
    'workspace.brandColor': 'Brand Color',
    'workspace.brandVoice': 'Brand Voice',
    'workspace.creating': 'Creating…',
    'workspace.createError': 'An error occurred. Failed to create business.',
  },
}

export function t(locale: Locale, key: TranslationKey): string {
  return translations[locale]?.[key] ?? translations.tr[key] ?? key
}
