import { useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { loginUser, registerUser } from '../api/client'

function BrandEmblem() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-11 w-11 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" stroke="#D99B26" strokeWidth="2" strokeDasharray="3 3" />
      <circle cx="24" cy="24" r="16.5" fill="#B83A14" />
      <path
        d="M15 26.5C15 21.8 19 18 24 18C29 18 33 21.8 33 26.5H15Z"
        fill="#FAF5EE"
      />
      <path
        d="M13 28.5H35"
        stroke="#F5D38A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M20.5 14.5C20.5 13 22 12 22 10.5M27.5 14.5C27.5 13 29 12 29 10.5"
        stroke="#F5D38A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function LoginScreen({ onLoginSuccess }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setSubmitting(true)

    try {
      if (mode === 'login') {
        const data = await loginUser(email.trim(), password)
        onLoginSuccess(data.user)
      } else {
        const data = await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
        })
        setNotice(
          data.message ||
            'Account created. Please wait for an administrator to approve your access.'
        )
        setName('')
        setPassword('')
        setPasswordConfirmation('')
        setMode('login')
      }
    } catch (err) {
      const validationErrors = err.response?.data?.errors
      const firstValidationMessage = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null

      setError(
        firstValidationMessage ||
          err.response?.data?.message ||
          (mode === 'login'
            ? 'Unable to sign in. Check your credentials and try again.'
            : 'Unable to create account. Please check your details and try again.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6EFE4] text-[#24130D] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] rounded-3xl overflow-hidden border border-[#DFCEB8] bg-[#FFFDF9] shadow-[0_20px_50px_rgba(36,19,13,0.10)]">
        <aside className="bg-[#24130D] text-[#FAF5EE] p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3">
              <BrandEmblem />
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-[#E6B14A] uppercase">
                  Kitchen &amp; Order Desk
                </p>
                <p className="text-sm font-bold tracking-wide text-[#FAF5EE]">
                  Bilao &amp; Lechon POS
                </p>
              </div>
            </div>

            <h2 className="mt-8 text-2xl sm:text-3xl font-bold leading-snug tracking-tight text-[#FAF5EE]">
              Party trays, roasted lechon, and daily schedules in one ledger.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#D8C5B4]">
              Track reservations, downpayments, balances, and repeat Suki orders without losing a single dispatch slot.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-[#C8B29E]">
            <span>New staff accounts require admin approval</span>
            <span className="inline-block h-2 w-2 rounded-full bg-[#E6B14A]" />
          </div>
        </aside>

        <main className="p-7 sm:p-10 bg-[#FFFDF9]">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#24130D]">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>
              <p className="text-xs sm:text-sm text-[#6E564B] mt-1">
                {mode === 'login'
                  ? 'Access your order calendar, menu, and Suki records.'
                  : 'Request staff access; an admin will review your account.'}
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-[#F3E9DC] p-1 border border-[#E4D4BE] shrink-0">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#24130D] text-[#FAF5EE] shadow-xs'
                    : 'text-[#6E564B] hover:text-[#24130D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#24130D] text-[#FAF5EE] shadow-xs'
                    : 'text-[#6E564B] hover:text-[#24130D]'
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          {notice && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-300/80 px-3.5 py-3 text-sm text-amber-950">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#3C241B] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-[#8C7265] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="w-full rounded-xl border border-[#DFCEB8] bg-[#FAF5EE]/60 pl-10 pr-3.5 py-2.5 text-sm text-[#24130D] placeholder:text-[#9E877A] focus:border-[#B83A14] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B83A14]/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3C241B] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#8C7265] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border border-[#DFCEB8] bg-[#FAF5EE]/60 pl-10 pr-3.5 py-2.5 text-sm text-[#24130D] placeholder:text-[#9E877A] focus:border-[#B83A14] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B83A14]/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C241B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#8C7265] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                  className="w-full rounded-xl border border-[#DFCEB8] bg-[#FAF5EE]/60 pl-10 pr-10 py-2.5 text-sm text-[#24130D] placeholder:text-[#9E877A] focus:border-[#B83A14] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B83A14]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7265] hover:text-[#24130D]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#3C241B] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#8C7265] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-[#DFCEB8] bg-[#FAF5EE]/60 pl-10 pr-3.5 py-2.5 text-sm text-[#24130D] placeholder:text-[#9E877A] focus:border-[#B83A14] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B83A14]/15"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#B83A14] hover:bg-[#992E0E] disabled:opacity-60 text-[#FFFDF9] font-semibold text-sm py-3 shadow-sm transition cursor-pointer"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Submitting request...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Request Account Approval'}
            </button>
          </form>
        </main>
      </div>
    </div>
  )
}