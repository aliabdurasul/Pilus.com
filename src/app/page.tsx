import Link from 'next/link'
import { PublicHeader } from '@/components/layout/public-header'
import { Container } from '@/components/layout/container'
import { Section } from '@/components/layout/section'
import { Hero } from '@/components/marketing/hero'
import { HowItWorks } from '@/components/marketing/how-it-works'
import { Features } from '@/components/marketing/features'
import { Templates } from '@/components/marketing/templates'
import { Trust } from '@/components/marketing/trust'
import { Pricing } from '@/components/marketing/pricing'
import { FAQ } from '@/components/marketing/faq'
import { Footer } from '@/components/marketing/footer'

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-text-primary">
      <a href="#main" className="skip-link">
        Ana içeriğe atla
      </a>
      <PublicHeader />
      <main id="main" className="flex-1">
        <Hero />
        <Section background="secondary">
          <Container>
            <HowItWorks />
          </Container>
        </Section>
        <Section>
          <Container>
            <Features />
          </Container>
        </Section>
        <Section background="secondary">
          <Container>
            <Templates />
          </Container>
        </Section>
        <Section>
          <Container>
            <Trust />
          </Container>
        </Section>
        <Section background="secondary">
          <Container>
            <Pricing />
          </Container>
        </Section>
        <Section>
          <Container>
            <FAQ />
          </Container>
        </Section>
        <Footer />
      </main>
    </div>
  )
}
