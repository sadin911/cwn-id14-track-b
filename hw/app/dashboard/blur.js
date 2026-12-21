// ฉีดในหน้า Vast.ai ก่อนจับทุกภาพ: เบลออีเมล · ยอดเงินคงเหลือ (credit/balance) · API key / token ยาว ๆ
// ค่าเช่าต่อชั่วโมง ($/hr) ต้องยังมองเห็น จึงเบลอเฉพาะ $ ที่อยู่ในแถบบน/เมนูบัญชี หรือมีคำว่า credit/balance อยู่ใกล้ ๆ
(() => {
  const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/, KEY = /\b[A-Za-z0-9_-]{32,}\b/, MONEY = /\$\s?\d/, NEAR = /credit balance|balance|ยอดคงเหลือ|deposit|credit:/i;
  const blur = (el) => { if (el && el.style) { el.style.filter = 'blur(7px)'; el.dataset.hwBlur = '1'; } };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent || '', el = n.parentElement; if (!el || !t.trim()) continue;
    if (EMAIL.test(t) || KEY.test(t)) { blur(el); continue; }
    if (MONEY.test(t)) {
      const inTop = el.getBoundingClientRect().top < 90 || el.closest('header, nav, [class*="account" i], [class*="balance" i], [class*="credit" i]');
      let near = false, a = el;   // มองขึ้นไปถึงการ์ดที่ครอบ (ข้อความสั้น) เช่น การ์ด Credit Balance
      for (let i = 0; i < 5 && a && !near; i++, a = a.parentElement) { const tx = a.textContent || ''; if (tx.length < 400 && NEAR.test(tx)) near = true; }
      if (inTop || near) blur(el);
    }
  }
  document.querySelectorAll('input[type="email"], input[type="password"], input[name*="key" i], [class*="avatar" i]').forEach(blur);
  return document.querySelectorAll('[data-hw-blur]').length;
})();
