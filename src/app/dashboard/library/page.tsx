import { redirect } from 'next/navigation'

// Library is out of the MVP navigation: generated content lives in the AI
// Workspace conversations, in Tasks while pending approval, and in the task
// result after publishing. The backend (generated_assets, /api/ai/assets,
// storage) stays untouched. The previous gallery implementation is preserved
// in git history (commit 58f7259).
export default function LibraryPage() {
  redirect('/dashboard/tasks')
}
