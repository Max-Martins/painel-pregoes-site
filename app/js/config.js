/* Configuração da nuvem (Supabase).
   Deixe em branco para o app funcionar só no aparelho, como na v1.2.x.
   No GitHub Actions a chave vem do secret SUPABASE_ANON_KEY (o secret SUPABASE_URL, se existir, substitui a URL abaixo).
   Use SOMENTE a chave "anon / publishable" — nunca a "service_role / secret". */
window.PP_CONFIG = {
  supabaseUrl: 'https://ybxcfviqowqwqmrvqgey.supabase.co',   // projeto painel-pregoes (sa-east-1); não é segredo
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlieGNmdmlxb3dxd3FtcnZxZ2V5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5Njc2NTIsImV4cCI6MjExMTU0MzY1Mn0.2tHA4FtRsUgMtb4SeAkiGCPa8DsA-qRxaj1m2vwkBjM',
  // Texto mostrado no login e na tela de assinatura vencida (ex.: 'WhatsApp (19) 9xxxx-xxxx'). Vazio = não mostra.
  contato: '',
  // true só depois de configurar SMTP próprio no Supabase (convite e "esqueci a senha" por código).
  recuperacaoPorEmail: false,
  // Páginas públicas exigidas pela Play Store (pasta site/ do repositório, publicada no GitHub Pages)
  privacidadeUrl: 'https://max-martins.github.io/painel-pregoes-site/privacidade.html',
  excluirContaUrl: 'https://max-martins.github.io/painel-pregoes-site/excluir-conta.html'
};
