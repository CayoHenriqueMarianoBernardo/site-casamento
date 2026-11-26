/** Reject a destructive test run against an app database, including a pooled alias. */
export function assertTestDatabase(testUrl: string | undefined, appUrls: (string | undefined)[] = []) {
  if (!testUrl) throw new Error("Configure TEST_DATABASE_URL com um banco exclusivo de teste.");
  const target = new URL(testUrl);
  if (!/(^|[_-])test([_-]|$)/i.test(target.pathname.slice(1))) throw new Error("O banco de testes deve ter test no nome, separado por _ ou -.");
  const identity = (value: string) => {
    const u = new URL(value);
    return `${u.hostname.replace("-pooler", "")}:${u.port || "5432"}${u.pathname}`;
  };
  if (appUrls.some(value => value && identity(value) === identity(testUrl))) throw new Error("TEST_DATABASE_URL não pode ser o banco da aplicação.");
}
