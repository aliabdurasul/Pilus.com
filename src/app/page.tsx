import { Header } from '@/components/layout/header'
import { Footer } from '@/components/sections/footer'
import { SkipLink } from '@/components/layout/section'
import { Hero } from '@/components/sections/hero'
import { FeaturesSection } from '@/components/sections/features'
import { GraphDemo } from '@/components/sections/graph-demo'
import { SmartSuggestions } from '@/components/sections/smart-suggestions'
import { UseCases } from '@/components/sections/use-cases'
import { HowItWorks } from '@/components/sections/how-it-works'
import { PrePrint } from '@/components/sections/pre-print'
import { FAQ } from '@/components/sections/faq'

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SkipLink />
      <Header />
      <main id="main" className="flex-1" aria-label="Main content">
        <Hero />
        <FeaturesSection />
        <GraphDemo />
        <SmartSuggestions />
        <UseCases />
        <HowItWorks />
        <PrePrint />
        <FAQ />
      </main>
      <Footer />
    </div>
  )
}
