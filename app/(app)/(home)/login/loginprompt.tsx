export function LogInPrompt() {
  return (
    <p className="mt-7 text-sm text-ink/55">
      Bạn chưa có tài khoản sao ?
      <a href="/signup" className="text-signal font-semibold no-underline ml-1 hover:underline">
        Hãy đăng kí ngay nào !
      </a>
    </p>
  );
}