import { redirect } from 'next/navigation'

// Business — merged screen (profile + products + AI-learned info) ships in a
// later phase. Until then the navigation entry safely lands on the existing
// workspace screens; no loop: /dashboard/workspace exists and renders.
export default function BusinessPage() {
  redirect('/dashboard/workspace')
}
