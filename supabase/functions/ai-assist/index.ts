// Supabase Edge Function: ai-assist
// Runs on Supabase's servers, so the AI key is never inside the website.
// Only logged-in administrators can use it.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const PROMPTS: Record<string, string> = {
  describe: 'Write a clear, elegant product description (90-140 words, plain text, no emojis) using ONLY the facts provided. Do not invent specifications, ratings, prices or claims. Return JSON: {"description": string}',
  rewrite: 'Rewrite the description professionally and concisely, keeping every fact the same and adding none. Return JSON: {"description": string}',
  seo: 'Write an SEO title (max 60 characters) and meta description (max 155 characters) using only the facts provided. Return JSON: {"seo_title": string, "seo_description": string}',
  tags: 'Suggest 5 to 8 short lowercase product tags. Return JSON: {"tags": string[]}',
  category: 'Pick the single best category from the provided list; if none fits, suggest a short new category name. Return JSON: {"category": string}',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!apiKey) return json({ error: 'not_configured' })

  // Verify the caller is a logged-in admin.
  const authHeader = req.headers.get('Authorization') ?? ''
  const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData } = await supa.auth.getUser()
  if (!userData.user) return json({ error: 'unauthorized' }, 401)
  const { data: profile } = await supa.from('profiles').select('role').eq('id', userData.user.id).maybeSingle()
  if (profile?.role !== 'admin') return json({ error: 'forbidden' }, 403)

  let body: { task?: string; name?: string; brand?: string; description?: string; categories?: string[] }
  try { body = await req.json() } catch { return json({ error: 'bad_request' }, 400) }
  const instruction = PROMPTS[body.task ?? '']
  if (!instruction) return json({ error: 'bad_task' }, 400)

  const facts = [
    `Product name: ${String(body.name ?? '').slice(0, 200)}`,
    body.brand ? `Brand: ${String(body.brand).slice(0, 100)}` : '',
    body.description ? `Current description: ${String(body.description).slice(0, 2000)}` : '',
    body.task === 'category' ? `Categories: ${(body.categories ?? []).slice(0, 100).join(', ')}` : '',
  ].filter(Boolean).join('\n')

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('AI_MODEL') ?? 'claude-sonnet-4-5',
      max_tokens: 600,
      system: 'You are a product copywriter for PAVANI MNP, a premium affiliate site. Respond with valid JSON only, no extra text.',
      messages: [{ role: 'user', content: `${instruction}\n\n${facts}` }],
    }),
  })
  if (!resp.ok) return json({ error: 'ai_failed' }, 502)
  const out = await resp.json()
  const text: string = out?.content?.[0]?.text ?? ''
  try {
    const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    return json(parsed)
  } catch {
    return json({ error: 'ai_bad_output' }, 502)
  }
})
