export type Locale = 'en' | 'tr'

export type TranslationKey =
  | 'nav.features'
  | 'nav.useCases'
  | 'nav.prePrint'
  | 'nav.howItWorks'
  | 'nav.faq'
  | 'cta.launchApp'
  | 'cta.getStarted'
  | 'cta.readPrePrint'
  | 'cta.viewDemo'
  | 'lang.switch'
  | 'lang.en'
  | 'lang.tr'
  | 'hero.headline'
  | 'hero.subhead'
  | 'hero.trustBadge'
  | 'features.title'
  | 'features.subtitle'
  | 'features.gene.title'
  | 'features.gene.desc'
  | 'features.organisms.title'
  | 'features.organisms.desc'
  | 'features.graph.title'
  | 'features.graph.desc'
  | 'features.analytics.title'
  | 'features.analytics.desc'
  | 'features.suggestions.title'
  | 'features.suggestions.desc'
  | 'features.productivity.title'
  | 'features.productivity.desc'
  | 'useCases.title'
  | 'useCases.subtitle'
  | 'useCases.litReview.title'
  | 'useCases.litReview.desc'
  | 'useCases.litReview.segment'
  | 'useCases.phd.title'
  | 'useCases.phd.desc'
  | 'useCases.phd.segment'
  | 'useCases.lab.title'
  | 'useCases.lab.desc'
  | 'useCases.lab.segment'
  | 'useCases.grants.title'
  | 'useCases.grants.desc'
  | 'useCases.grants.segment'
  | 'graphDemo.title'
  | 'graphDemo.subtitle'
  | 'graphDemo.viewDemo'
  | 'smartSuggestions.title'
  | 'smartSuggestions.subtitle'
  | 'suggestion.transitive.title'
  | 'suggestion.transitive.desc'
  | 'suggestion.transitive.confidence'
  | 'suggestion.organism.title'
  | 'suggestion.organism.desc'
  | 'suggestion.organism.confidence'
  | 'suggestion.coauthor.title'
  | 'suggestion.coauthor.desc'
  | 'suggestion.coauthor.confidence'
  | 'prePrint.title'
  | 'prePrint.subtitle'
  | 'prePrint.readLink'
  | 'prePrint.badge'
  | 'howItWorks.title'
  | 'howItWorks.subtitle'
  | 'howItWorks.step1.title'
  | 'howItWorks.step1.desc'
  | 'howItWorks.step2.title'
  | 'howItWorks.step2.desc'
  | 'howItWorks.step3.title'
  | 'howItWorks.step3.desc'
  | 'faq.title'
  | 'faq.subtitle'
  | 'footer.product'
  | 'footer.company'
  | 'footer.legal'
  | 'footer.social'
  | 'footer.copyright'
  | 'skip.link'
  | 'aria.main'
  | 'aria.langSwitch'
  | 'aria.menu'
  | 'aria.closeMenu'
  | 'faq.q1'
  | 'faq.q2'
  | 'faq.q3'
  | 'faq.q4'
  | 'faq.a1'
  | 'faq.a2'
  | 'faq.a3'
  | 'faq.a4'

export const translations: Record<Locale, Record<TranslationKey, string>> = {
  en: {
    'nav.features': 'Features',
    'nav.useCases': 'Use Cases',
    'nav.prePrint': 'Pre-print',
    'nav.howItWorks': 'How It Works',
    'nav.faq': 'FAQ',
    'cta.launchApp': 'Launch App',
    'cta.getStarted': 'Get Started Free',
    'cta.readPrePrint': 'Read the pre-print',
    'cta.viewDemo': 'View Interactive Demo',
    'lang.switch': 'Language',
    'lang.en': 'EN',
    'lang.tr': 'TR',
    'hero.headline': 'Conferences, articles, and discussions generate ideas.',
    'hero.subhead':
      'Pilus connects them before you forget — a note-taking and knowledge graph platform for biological sciences.',
    'hero.trustBadge': 'Pre-print available · 15 relation types · 2.5M+ organisms',
    'features.title': 'Everything your research needs',
    'features.subtitle':
      'Capture, connect, and analyze scientific entities as a structured record of how your understanding is built.',
    'features.gene.title': 'Gene Management',
    'features.gene.desc':
      'Auto-import from NCBI Gene with UniProt protein enrichment. Auto-organism cards with found_in links and duplicate detection.',
    'features.organisms.title': 'Organisms',
    'features.organisms.desc':
      'NCBI Taxonomy with ~2.5M species. Auto-create organism cards from gene imports.',
    'features.graph.title': 'Knowledge Graph',
    'features.graph.desc':
      'Interactive 2D force-directed and 3D visualizations. 15 causal relation types with tap-to-focus and fly-to navigation.',
    'features.analytics.title': 'Graph Analytics',
    'features.analytics.desc':
      '8 algorithms: Louvain clustering, bridge/hub detection, degree centrality, BFS shortest path, connected components, and global statistics.',
    'features.suggestions.title': 'Smart Suggestions',
    'features.suggestions.desc':
      'AI-powered connection inference with 7 rules — transitive links, shared organism/affiliation/journal/year, and co-author discovery — each with weighted relevance scores.',
    'features.productivity.title': 'Productivity',
    'features.productivity.desc':
      'Inline creation from the link picker, favorites with type filtering, and duplicate detection via NCBI ID, DOI, or PMID.',
    'useCases.title': 'Built for research workflows',
    'useCases.subtitle':
      'From literature reviews to grant writing, PILUS adapts to how scientists actually work.',
    'useCases.litReview.title': 'Literature Review',
    'useCases.litReview.desc':
      'Organize hundreds of papers and see how they connect. Import DOIs and PMIDs, auto-link genes and organisms, find research clusters.',
    'useCases.litReview.segment': 'PhD · Postdoc',
    'useCases.phd.title': 'PhD Research',
    'useCases.phd.desc':
      'Keep thesis research organized and interconnected. Chapter-level graph views, advisor sharing, and export for thesis submission.',
    'useCases.phd.segment': 'PhD Student',
    'useCases.lab.title': 'Lab Management',
    'useCases.lab.desc':
      'Track projects, collaborators, and publications. Team workspaces with shared graphs and onboarding templates.',
    'useCases.lab.segment': 'PI · Lab Head',
    'useCases.grants.title': 'Grant Writing',
    'useCases.grants.desc':
      'Quick access to references and research connections. One-click citation export, preliminary data graphs, and collaborator maps.',
    'useCases.grants.segment': 'PI · Senior',
    'graphDemo.title': 'See your research as a graph',
    'graphDemo.subtitle':
      'Visualize connections between genes, papers, organisms, and processes in 2D and 3D.',
    'graphDemo.viewDemo': 'View Interactive Demo',
    'smartSuggestions.title': 'Discover connections you hadn\'t seen',
    'smartSuggestions.subtitle':
      'Pilus analyzes your graph and suggests new links with weighted relevance scores and human-readable explanations.',
    'suggestion.transitive.title': 'Researcher → Article → Gene',
    'suggestion.transitive.desc': 'Transitive inference: a researcher authored an article that studies a gene.',
    'suggestion.transitive.confidence': '87% relevant',
    'suggestion.organism.title': 'Shared Organism',
    'suggestion.organism.desc': 'Gene P and Gene Q both map to Homo sapiens.',
    'suggestion.organism.confidence': '92% relevant',
    'suggestion.coauthor.title': 'Co-author Discovery',
    'suggestion.coauthor.desc': 'Dr. Smith and Dr. Lee co-authored Article Z.',
    'suggestion.coauthor.confidence': '78% relevant',
    'prePrint.title': 'Built on a peer-reviewed methodological framework',
    'prePrint.subtitle':
      'PILUS records how scientific understanding is built through user-created links between real entities — not a black box, but a traceable record of learning.',
    'prePrint.readLink': 'Read the pre-print',
    'prePrint.badge': 'Methodology published · Not a black box',
    'howItWorks.title': 'How PILUS works',
    'howItWorks.subtitle':
      'Capture entities, create links, and visualize your research understanding in three steps.',
    'howItWorks.step1.title': 'Capture entities',
    'howItWorks.step1.desc':
      'Import genes from NCBI, organisms from Taxonomy, and papers by DOI or PMID. Each becomes a node in your knowledge graph.',
    'howItWorks.step2.title': 'Create links',
    'howItWorks.step2.desc':
      'Deliberately link a paper to a gene, a researcher to a process, or a conference to a topic. Links are traces of your epistemic decisions.',
    'howItWorks.step3.title': 'Visualize and analyze',
    'howItWorks.step3.desc':
      'Explore your graph in 2D or 3D. Run community detection, centrality, and shortest-path algorithms to find patterns.',
    'faq.title': 'Frequently asked questions',
    'faq.subtitle': 'Everything you need to know before getting started.',
    'footer.product': 'Product',
    'footer.company': 'Company',
    'footer.legal': 'Legal',
    'footer.social': 'Social',
    'footer.copyright': '© 2026 Pilus. All rights reserved.',
    'skip.link': 'Skip to main content',
    'aria.main': 'Main content',
    'aria.langSwitch': 'Switch language',
    'aria.menu': 'Open main menu',
    'aria.closeMenu': 'Close menu',
    'faq.q1': 'What is PILUS?',
    'faq.q2': 'Who is PILUS for?',
    'faq.q3': 'Is PILUS free?',
    'faq.q4': 'Do I need to install anything?',
    'faq.a1': 'PILUS is a note-taking and knowledge graph platform for biological sciences. It helps researchers capture genes, papers, organisms, and processes as connected nodes in a personal knowledge graph.',
    'faq.a2': 'PILUS is built for PhD students, postdocs, principal investigators, lab heads, and bioinformaticians who need to connect scientific entities across papers, conferences, and experiments.',
    'faq.a3': 'You can start using PILUS for free at pilus.app. Some advanced features may require a paid plan.',
    'faq.a4': 'No installation needed. PILUS runs in your browser — just visit pilus.app and sign in.',
  },
  tr: {
    'nav.features': 'Özellikler',
    'nav.useCases': 'Kullanım Senaryoları',
    'nav.prePrint': 'Ön Baskı',
    'nav.howItWorks': 'Nasıl Çalışır',
    'nav.faq': 'SSS',
    'cta.launchApp': 'Uygulamayı Başlat',
    'cta.getStarted': 'Hemen Ücretsiz Başla',
    'cta.readPrePrint': 'Ön baskıyı oku',
    'cta.viewDemo': 'Etkileşimli Demo\'yu Görüntüle',
    'lang.switch': 'Dil',
    'lang.en': 'EN',
    'lang.tr': 'TR',
    'hero.headline': 'Konferanslar, makaleler ve tartışmalar fikir üretir.',
    'hero.subhead':
      'Pilus, unutmadan önce onları bağlar — biyolojik bilimler için not alma ve bilgi grafiği platformu.',
    'hero.trustBadge': 'Ön baskı mevcut · 15 ilişki türü · 2,5M+ organizma',
    'features.title': 'Araştırmanız için her şey',
    'features.subtitle':
      'Bilimsel varlıkları yakalayın, bağlayın ve analiz edin — anlayışınızın nasıl oluştuğunun yapılandırılmış kaydı.',
    'features.gene.title': 'Gen Yönetimi',
    'features.gene.desc':
      'NCBI Gene\'den otomatik içe aktarma ve UniProt protein zenginleştirmesi. found_in bağlantılı otomatik organizma kartları ve tekrar tespiti.',
    'features.organisms.title': 'Organizmalar',
    'features.organisms.desc':
      '~2,5M tür içeren NCBI Taksonomi. Gen içe aktarmalarından otomatik organizma kartları.',
    'features.graph.title': 'Bilgi Grafiği',
    'features.graph.desc':
      'Etkileşimli 2D yönlendirilmiş-güç ve 3D görselleştirmeler. 15 nedenililik ilişkisi türü, odaklanma ve uçlanış navigasyonu.',
    'features.analytics.title': 'Grafik Analitiği',
    'features.analytics.desc':
      '8 algoritma: Louvain kümeleme, köprü/ağ hub tespiti, derece merkeziyeti, BFS en kısa yol, bağlı bileşenler ve küresel istatistikler.',
    'features.suggestions.title': 'Akıllı Öneriler',
    'features.suggestions.desc':
      '7 kural ile AI destekli bağlantı çıkarımı — geçişli bağlantılar, paylaşılan organizma/afilyasyon/dergi/yıl ve ortak yazar keşfi — her biri ağırlıklı relevance skoru ile.',
    'features.productivity.title': 'Verimlilik',
    'features.productivity.desc':
      'Bağlantı seçici üzerinden satır içi oluşturma, tür filtrelemesiyle favoriler ve NCBI ID, DOI veya PMID ile tekrar tespiti.',
    'useCases.title': 'Araştırma akışları için yapılandırıldı',
    'useCases.subtitle':
      'Literatür taramalarından teklif yazımına kadar, PILUS bilimcilerin gerçekten nasıl çalıştığına uyum sağlar.',
    'useCases.litReview.title': 'Literatür Taraması',
    'useCases.litReview.desc':
      'Yüzlerce makaleyi organize edin ve nasıl bağlandığını görün. DOI ve PMID içe aktarın, gen ve organizmaları otomatik bağlayın, araştırma kümeleri bulun.',
    'useCases.litReview.segment': 'PhD · Postdoc',
    'useCases.phd.title': 'PhD Araştırması',
    'useCases.phd.desc':
      'Tez araştırmanızı organize edin ve birbirine bağlayın. Bölüm bazlı grafik görünümleri, danışman paylaşımı ve tez sunumu için dışa aktarma.',
    'useCases.phd.segment': 'PhD Öğrencisi',
    'useCases.lab.title': 'Lab Yönetimi',
    'useCases.lab.desc':
      'Projeleri, iş ortaklarını ve yayınları takip edin. Paylaşılmış grafikler ve yeni gelenler için şablonlarla ekip çalışma alanları.',
    'useCases.lab.segment': 'PI · Lab Şefi',
    'useCases.grants.title': 'Teklif Yazımı',
    'useCases.grants.desc':
      'Referans ve araştırma bağlantılarına hızlı erişim. Tek tıklamalı atıf dışa aktarımı, ön verilerin grafiği ve iş ortakları haritası.',
    'useCases.grants.segment': 'PI · Uzman',
    'graphDemo.title': 'Araştırmanızı bir grafik olarak görün',
    'graphDemo.subtitle':
      'Genler, makaleler, organizmalar ve süreçler arasındaki bağlantıları 2D ve 3D\'de görselleştirin.',
    'graphDemo.viewDemo': 'Etkileşimli Demo\'yu Görüntüle',
    'smartSuggestions.title': 'Görmediğiniz bağlantıları keşfedin',
    'smartSuggestions.subtitle':
      'Pilus, grafiğinizi analiz eder ve ağırlıklı relevance skorları ve insan tarafından okunabilir açıklamalarla yeni bağlantılar önerir.',
    'suggestion.transitive.title': 'Araştırmacı → Makale → Gen',
    'suggestion.transitive.desc': 'Geçişli çıkarım: bir araştırmacı, bir geni inceleyen bir makaleyi yazdı.',
    'suggestion.transitive.confidence': '%87 alakalı',
    'suggestion.organism.title': 'Paylaşılan Organizma',
    'suggestion.organism.desc': 'Gen P ve Gen Q\'nun ikisi de Homo sapiens\'e eşleşir.',
    'suggestion.organism.confidence': '%92 alakalı',
    'suggestion.coauthor.title': 'Ortak Yazar Keşfi',
    'suggestion.coauthor.desc': 'Dr. Smith ve Dr. Lee, Makale Z\'de ortak yazarlık yaptı.',
    'suggestion.coauthor.confidence': '%78 alakalı',
    'prePrint.title': 'Hakemli metodolojik çerçeve üzerine inşa edildi',
    'prePrint.subtitle':
      'PILUS, gerçek varlıklar arasında kullanıcı tarafından oluşturulan bağlantılarla bilimsel anlayışın nasıl oluştuğunu kaydeder — siyah bir kutu değil, öğrenmenin izlenebilir kaydı.',
    'prePrint.readLink': 'Ön baskıyı oku',
    'prePrint.badge': 'Metodoloji yayımlandı · Siyah kutu değil',
    'howItWorks.title': 'PILUS nasıl çalışır',
    'howItWorks.subtitle':
      'Varlıkları yakalayın, bağlantılar oluşturun ve araştırma anlayışınızı üç adımda görselleştirin.',
    'howItWorks.step1.title': 'Varlıkları yakalayın',
    'howItWorks.step1.desc':
      'NCBI\'den genleri, Taksonomi\'den organizmaları ve DOI veya PMID\'den makaleleri içe aktarın. Her biri bilgi grafiğinizdeki bir düğüm haline gelir.',
    'howItWorks.step2.title': 'Bağlantılar oluşturun',
    'howItWorks.step2.desc':
      'Bir makaleyi bir gena, bir araştırmacıyı bir süreci, veya bir konferansı bir konu başlığına amaçlı olarak bağlayın. Bağlantılar epistemik kararlarınızın izleridir.',
    'howItWorks.step3.title': 'Görselleştir ve analiz et',
    'howItWorks.step3.desc':
      'Grafiğinizi 2D veya 3D\'de keşfedin. Desenleri bulmak için topluluk tespiti, merkeziyet ve en kısa yol algoritmaları çalıştırın.',
    'faq.title': 'Sıkça sorulan sorular',
    'faq.subtitle': 'Başlamadan önce bilmeniz gereken her şey.',
    'footer.product': 'Ürün',
    'footer.company': 'Şirket',
    'footer.legal': 'Yasal',
    'footer.social': 'Sosyal',
    'footer.copyright': '© 2026 Pilus. Tüm hakları saklıdır.',
    'skip.link': 'Ana içeriğe atla',
    'aria.main': 'Ana içerik',
    'aria.langSwitch': 'Dili değiştir',
    'aria.menu': 'Ana menüyü aç',
    'aria.closeMenu': 'Menüyü kapat',
    'faq.q1': 'PILUS nedir?',
    'faq.q2': 'PILUS kimler içindir?',
    'faq.q3': 'PILUS ücretsiz mi?',
    'faq.q4': 'Bir şey yüklemem gerekir mi?',
    'faq.a1': 'PILUS, biyolojik bilimler için not alma ve bilgi grafiği platformudur. Araştırmacılara genleri, makaleleri, organizmaları ve süreçleri kişisel bir bilgi grafiğindeki birbirine bağlı düğümler olarak kaydetmelerini sağlar.',
    'faq.a2': 'PILUS, PhD \u00f6\u011frencileri, postdoc\u2019lar, PI\u2019ler, lab \u015fefleri ve biyoenformatik\u00e7iler i\u00e7in makaleler, konferanslar ve deneyler aras\u0131nda bilimsel varl\u0131klar\u0131 ba\u011flaması gerekenler i\u00e7indir.',
    'faq.a3': 'pilus.app\u2019\u00fczerinden PILUS\u2019\u00fc \u00fccretsiz olarak kullanmaya ba\u015flayabilirsiniz. \u0130leri \u00f6zellikler i\u00e7in \u00fccretli plan gerekebilir.',
    'faq.a4': 'Yükleme gerektirmez. PILUS tarayıcınızda çalışır — sadece pilus.app adresine gidip giriş yapın.',
  },
}

export function t(locale: Locale, key: TranslationKey): string {
  return translations[locale]?.[key] ?? translations.en[key] ?? key
}
