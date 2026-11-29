'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';

interface AuthFormProps {
  mode: 'login' | 'signup';
  nextPath?: string;
}

export function AuthForm({ mode, nextPath = '/painel' }: AuthFormProps) {
  const safeNextPath =
    nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/painel';
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const supabase = createClient();

      if (resetMode) {
        const redirectTo = `${window.location.origin}/auth/callback?next=/painel`;
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) {
          setFeedback({ type: 'err', msg: error.message });
        } else {
          setFeedback({
            type: 'ok',
            msg: 'Enviamos um link de recuperação de senha para o seu e-mail.',
          });
        }
        return;
      }

      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNextPath)}`,
          },
        });
        if (error) {
          setFeedback({ type: 'err', msg: error.message });
          return;
        }
        if (data.session) {
          router.push(safeNextPath);
          router.refresh();
          return;
        }
        setFeedback({
          type: 'ok',
          msg: 'Conta criada! Verifique seu e-mail para confirmar o acesso ao painel.',
        });
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setFeedback({ type: 'err', msg: 'E-mail ou senha inválidos.' });
        return;
      }
      router.push(safeNextPath);
      router.refresh();
    } catch {
      setFeedback({ type: 'err', msg: 'Erro inesperado ao autenticar.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === 'signup' && !resetMode && (
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            Nome completo ou Nome da Empresa *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ex.: Dra. Mariana Silva"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/60 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">E-mail *</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/60 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      {!resetMode && (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-ink-muted">Senha *</label>
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setResetMode(true);
                  setFeedback(null);
                }}
                className="text-xs font-medium text-brand-primary hover:underline cursor-pointer"
              >
                Esqueci minha senha
              </button>
            )}
          </div>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/60 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>
      )}

      {feedback && (
        <p
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-status-success/30 bg-status-success/10 text-status-success'
              : 'border-status-danger/30 bg-status-danger/10 text-status-danger'
          }`}
        >
          {feedback.msg}
        </p>
      )}

      <Button type="submit" variant="primary" size="md" className="w-full" disabled={loading}>
        {loading
          ? 'Processando...'
          : resetMode
            ? 'Enviar link de recuperação'
            : mode === 'signup'
              ? 'Criar conta de anunciante'
              : 'Entrar no Painel'}
      </Button>

      <div className="pt-2 text-center text-xs text-ink-muted">
        {resetMode ? (
          <button
            type="button"
            onClick={() => {
              setResetMode(false);
              setFeedback(null);
            }}
            className="font-semibold text-brand-primary hover:underline cursor-pointer"
          >
            Voltar para o login
          </button>
        ) : mode === 'login' ? (
          <>
            Ainda não tem conta?{' '}
            <Link href="/cadastrar" className="font-semibold text-brand-primary hover:underline">
              Cadastre-se para anunciar
            </Link>
          </>
        ) : (
          <>
            Já possui conta?{' '}
            <Link href="/entrar" className="font-semibold text-brand-primary hover:underline">
              Entrar agora
            </Link>
          </>
        )}
      </div>
    </form>
  );
}
