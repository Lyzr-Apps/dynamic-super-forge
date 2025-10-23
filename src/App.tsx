import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { Copy, Download, Mail } from 'lucide-react'
import { Toaster, toast } from 'sonner'
import parseLLMJson from '@/utils/jsonParser'
import { callAIAgent } from '@/utils/aiAgent'

// Types
interface Poem {
  poem: string
  style: string
  theme: string
  line_count?: string | number
  metadata?: {
    style_description: string
    generation_notes: string
  }
}

interface GenerationResponse {
  result: Poem
  confidence?: number
  metadata?: {
    processing_time: string
    sources_used: string[]
  }
}

// Agent Service
async function callPoemAgent(
  message: string,
  agentId: string
): Promise<GenerationResponse | null> {
  try {
    const result = await callAIAgent(message, agentId)
    if (result?.response) {
      const parsed = parseLLMJson(result.response, null)
      return parsed as GenerationResponse
    }
    return null
  } catch (error) {
    console.error('Agent error:', error)
    return null
  }
}

// Email Handler Component
function EmailModal({
  isOpen,
  onClose,
  onSend,
  loading,
}: {
  isOpen: boolean
  onClose: () => void
  onSend: (email: string) => void
  loading: boolean
}) {
  const [email, setEmail] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Please enter a valid email address')
      return
    }
    onSend(email)
    setEmail('')
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send Poem via Email</DialogTitle>
          <DialogDescription>
            Enter the recipient's email address to send this poem
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="recipient@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              autoFocus
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Sending...
                </>
              ) : (
                'Send'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Main App
function App() {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('haiku')
  const [poem, setPoem] = useState<Poem | null>(null)
  const [loading, setLoading] = useState(false)
  const [emailModalOpen, setEmailModalOpen] = useState(false)
  const [emailLoading, setEmailLoading] = useState(false)

  const AGENT_ID_POET = '68fa7e26a39d463331e020ae'
  const AGENT_ID_EMAIL = '68fa7e614f148178b1db3bd7'

  // Generate poem
  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    if (!prompt.trim()) {
      toast.error('Please enter a prompt')
      return
    }

    setLoading(true)
    try {
      const message = `Create a ${style} poem with the following prompt: "${prompt}". Return a JSON object with: poem (the full poem text), style (${style}), theme (extracted theme), line_count (number of lines), and metadata (object with style_description and generation_notes).`

      const result = await callPoemAgent(message, AGENT_ID_POET)

      if (result?.result) {
        setPoem(result.result)
        toast.success('Poem generated successfully!')
      } else {
        toast.error('Failed to generate poem. Please try again.')
      }
    } catch (error) {
      console.error('Generation error:', error)
      toast.error('An error occurred while generating the poem')
    } finally {
      setLoading(false)
    }
  }

  // Copy poem
  function handleCopy() {
    if (!poem) return
    navigator.clipboard.writeText(poem.poem)
    toast.success('Poem copied to clipboard!')
  }

  // Download poem
  function handleDownload() {
    if (!poem) return
    const element = document.createElement('a')
    const file = new Blob([poem.poem], { type: 'text/plain' })
    element.href = URL.createObjectURL(file)
    element.download = `poem-${Date.now()}.txt`
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
    toast.success('Poem downloaded!')
  }

  // Send email
  async function handleSendEmail(email: string) {
    if (!poem) return

    setEmailLoading(true)
    try {
      const message = `Send this poem via email to ${email}. Poem: "${poem.poem}". Style: ${poem.style}. Theme: ${poem.theme}. Return JSON with: success (boolean), message (string), email (recipient email), timestamp (ISO string).`

      const result = await callPoemAgent(message, AGENT_ID_EMAIL)

      if (result) {
        toast.success(`Email sent to ${email}!`)
        setEmailModalOpen(false)
      } else {
        toast.error('Failed to send email. Please try again.')
      }
    } catch (error) {
      console.error('Email error:', error)
      toast.error('An error occurred while sending the email')
    } finally {
      setEmailLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <Toaster position="top-center" />

      <Card className="w-full max-w-2xl shadow-lg">
        <div className="p-8 space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold text-slate-900">Poem Generator</h1>
            <p className="text-slate-600">Create beautiful poems in your favorite style</p>
          </div>

          {/* Input Section */}
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Your Prompt
              </label>
              <Input
                placeholder="Enter your poem inspiration..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={loading}
                className="text-base"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Poetic Style
              </label>
              <Select value={style} onValueChange={setStyle} disabled={loading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="haiku">Haiku</SelectItem>
                  <SelectItem value="sonnet">Sonnet</SelectItem>
                  <SelectItem value="free_verse">Free Verse</SelectItem>
                  <SelectItem value="limerick">Limerick</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 text-base font-semibold"
            >
              {loading ? (
                <>
                  <Spinner className="mr-2 h-5 w-5" />
                  Generating...
                </>
              ) : (
                'Generate Poem'
              )}
            </Button>
          </form>

          {/* Poem Display */}
          {poem && (
            <div className="space-y-4 border-t pt-8">
              <div className="space-y-2">
                <h2 className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                  {poem.style} · {poem.theme}
                </h2>
                <div className="bg-slate-50 rounded-lg p-6 min-h-32">
                  <p className="text-slate-800 whitespace-pre-wrap leading-relaxed font-serif text-lg">
                    {poem.poem}
                  </p>
                </div>
              </div>

              {poem.metadata && (
                <div className="text-xs text-slate-500 space-y-1">
                  <p>
                    <span className="font-medium">Style:</span>{' '}
                    {poem.metadata.style_description}
                  </p>
                  <p>
                    <span className="font-medium">Notes:</span>{' '}
                    {poem.metadata.generation_notes}
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  className="flex items-center justify-center gap-2"
                >
                  <Copy className="h-4 w-4" />
                  <span className="hidden sm:inline">Copy</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="flex items-center justify-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEmailModalOpen(true)}
                  className="flex items-center justify-center gap-2"
                >
                  <Mail className="h-4 w-4" />
                  <span className="hidden sm:inline">Email</span>
                </Button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!poem && !loading && (
            <div className="text-center py-12 text-slate-400">
              <p>Your generated poem will appear here</p>
            </div>
          )}
        </div>
      </Card>

      {/* Email Modal */}
      <EmailModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        onSend={handleSendEmail}
        loading={emailLoading}
      />
    </div>
  )
}

export default App